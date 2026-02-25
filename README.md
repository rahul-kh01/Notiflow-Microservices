# NotiFlow - Event-Driven Notification System

## Project Overview

NotiFlow is a distributed, event-driven notification system designed for real-time message delivery at scale. The system decouples event generation from notification processing and delivery, enabling horizontal scaling and fault tolerance across service boundaries.

**Why Event-Driven Architecture:**
- **Decoupling**: Event producers don't need knowledge of consumers
- **Scalability**: Independent scaling of ingestion, processing, and delivery
- **Reliability**: Persistent event log enables replay and recovery
- **Real-time**: WebSocket delivery with fallback to polling
- **Fan-out**: Single events can trigger notifications for multiple users

**High-Level Goals:**
- Sub-second notification delivery for online users
- Guaranteed delivery for offline users via persistent storage
- Admin broadcast capabilities for system-wide announcements
- Horizontal scaling without service coordination
- Idempotent processing to handle duplicate events

## High-Level Architecture
![Design UI](assets/design.png)

**Service Roles:**
- **API Gateway**: Authentication, user notifications read path, admin control plane
- **Event Producer**: Kafka event publishing, schema validation
- **Notification Processor**: Event consumption, fan-out logic, persistence
- **WebSocket Gateway**: Real-time delivery, connection management
- **Cron Producer**: Scheduled system events, background jobs
- **Frontend**: User interface, admin dashboard, WebSocket client

## End-to-End System Flows

### User-Generated Notification Flow
1. User submits event via Frontend → API Gateway
2. API Gateway validates JWT, extracts userId, forwards to Event Producer
3. Event Producer validates schema, publishes to Kafka topic `notification.events`
4. Notification Processor consumes event, creates notification record in MongoDB
5. Notification Processor publishes user-specific message to Redis channel
6. WebSocket Gateway receives Redis message, delivers to connected user
7. Frontend receives WebSocket message, updates notification list

### Admin Broadcast Flow (Control-Plane)
1. Admin submits system event via Admin Dashboard → API Gateway `/admin/events`
2. API Gateway validates ADMIN role, forwards to Event Producer (no userId)
3. Event Producer publishes admin event to Kafka
4. Notification Processor detects admin event type, queries all userIds from MongoDB
5. Notification Processor creates individual notification per user (fan-out)
6. Notification Processor publishes Redis message per user
7. WebSocket Gateway delivers to all connected users simultaneously

### Cron/Scheduled Event Flow
1. Cron Producer triggers on schedule (e.g., daily digest)
2. Cron Producer generates event, sends to Event Producer with service token
3. Event Producer publishes scheduled event to Kafka
4. Notification Processor processes as admin-type event (fan-out to all users)
5. Standard delivery flow continues via Redis → WebSocket Gateway

### Real-Time Delivery Flow
1. Notification Processor publishes to Redis channel `user:{userId}:notifications`
2. WebSocket Gateway subscribes to all active user channels
3. WebSocket Gateway receives message, identifies target connection
4. WebSocket Gateway sends JSON message to user's WebSocket connection
5. Frontend receives message, prepends to notification list (no API call needed)

### Offline User Notification Retrieval Flow
1. User logs in, Frontend calls API Gateway `/notifications`
2. API Gateway validates JWT, queries MongoDB for user's notifications
3. API Gateway returns paginated notification list
4. Frontend displays notifications, establishes WebSocket connection for future updates

## Service Breakdown

| Service | Responsibility | Input | Output |
|---------|---------------|-------|--------|
| **API Gateway** | Authentication, read path, admin control | HTTP requests, JWT tokens | HTTP responses, Event Producer calls |
| **Event Producer** | Event validation, Kafka publishing | HTTP events, service tokens | Kafka messages |
| **Notification Processor** | Event consumption, fan-out, persistence | Kafka events | MongoDB records, Redis messages |
| **WebSocket Gateway** | Real-time delivery, connection lifecycle | Redis messages, WebSocket connections | WebSocket messages |
| **Cron Producer** | Scheduled events, background jobs | Timer triggers | Event Producer calls |
| **Frontend** | User interface, admin dashboard | User interactions, WebSocket messages | HTTP requests, UI updates |

## Key Design Decisions

### Why Kafka
- **Persistent event log**: Enables replay for recovery and debugging
- **Partitioning**: Natural scaling boundary for event processing
- **Durability**: Events survive service restarts and failures
- **Ordering**: Per-partition ordering for user-specific events

### Why Redis Pub/Sub
- **Low latency**: Sub-millisecond message delivery for real-time notifications
- **Fan-out**: Single publish reaches multiple WebSocket connections
- **Ephemeral**: No persistence needed for real-time delivery channel
- **Pattern matching**: Efficient subscription to user-specific channels

### Why Fan-out in Notification Processor
- **Single source of truth**: All notification creation logic centralized
- **Idempotency**: Event-level deduplication prevents duplicate fan-outs
- **Scalability**: Fan-out processing can be scaled independently
- **Consistency**: Atomic fan-out ensures all users receive admin messages

### Why API Gateway Owns Read Path
- **Authentication**: Centralized JWT validation and user context
- **Caching**: Future caching layer can be added without service changes
- **Rate limiting**: Prevents notification query abuse
- **Aggregation**: Can combine multiple data sources in future

### Why Admin Events Are Control-Plane Only
- **Security**: Admin actions bypass user-level validation
- **Audit**: Clear separation between user and system events
- **Scaling**: Admin events don't compete with user event throughput
- **Flexibility**: Admin event types can evolve without user impact

## Reliability & Scalability

### Idempotency Strategy
- **Event-level**: Notification Processor uses Redis to track processed eventIds
- **User-level**: Duplicate user events are handled by application logic
- **Admin-level**: Admin events use unique eventIds to prevent duplicate fan-outs

### Retry Handling
- **Kafka**: Consumer group rebalancing handles failed processors
- **Redis**: WebSocket Gateway reconnects automatically on Redis failure
- **HTTP**: API Gateway implements exponential backoff for downstream calls
- **Database**: Connection pooling and retry logic in all services

### Backpressure Awareness
- **Kafka**: Consumer lag monitoring indicates processing bottlenecks
- **WebSocket**: Connection limits prevent memory exhaustion
- **MongoDB**: Write concern and connection limits prevent overload
- **API Gateway**: Rate limiting protects downstream services

### Consumer Scaling Model
- **Notification Processor**: Multiple instances share Kafka partitions
- **WebSocket Gateway**: Multiple instances handle different user connections
- **Event Producer**: Stateless, scales horizontally behind load balancer

### Stateless vs Stateful Components
- **Stateless**: API Gateway, Event Producer, Notification Processor
- **Stateful**: WebSocket Gateway (connection state), Frontend (UI state)
- **Persistent**: MongoDB (notifications), Kafka (events), Redis (real-time)

## Running the Entire System

### A. Local Development (Node-based)

**Prerequisites:**
```bash
# Infrastructure
docker run -d --name kafka -p 9092:9092 confluentinc/cp-kafka:latest
docker run -d --name redis -p 6379:6379 redis:alpine
docker run -d --name mongodb -p 27017:27017 mongo:latest
```

**Service Startup Order:**
```bash
# 1. Event Producer (Kafka publisher)
cd services/event-producer && npm run dev

# 2. Notification Processor (Kafka consumer)
cd services/notification-processor && npm run dev

# 3. WebSocket Gateway (Redis subscriber)
cd services/websocket-gateway && npm run dev

# 4. API Gateway (HTTP server)
cd services/api-gateway && npm run dev

# 5. Cron Producer (background jobs)
cd services/cron-producer && npm run dev

# 6. Frontend (Next.js)
cd frontend/notiflow-frontend && npm run dev
```

### B. Docker Compose

```bash
# Start all services
docker-compose up -d

# Scale specific services
docker-compose up -d --scale notification-processor=3
docker-compose up -d --scale websocket-gateway=2
```

### C. Kubernetes

**Deployment Model:**
- **StatefulSets**: Kafka, MongoDB, Redis
- **Deployments**: All application services
- **Services**: Internal service discovery
- **Ingress**: External traffic routing

**Scaling:**
```bash
# Scale event processing
kubectl scale deployment notification-processor --replicas=5

# Scale WebSocket connections
kubectl scale deployment websocket-gateway --replicas=3

# Scale API Gateway
kubectl scale deployment api-gateway --replicas=4
```

## Repository Structure

```
notiflow/
├── services/                    # Backend microservices
│   ├── api-gateway/            # Authentication & read path
│   ├── event-producer/         # Kafka event publishing
│   ├── notification-processor/ # Event consumption & fan-out
│   ├── websocket-gateway/      # Real-time delivery
│   ├── cron-producer/          # Scheduled events
│   └── shared/                 # Common utilities & types
├── frontend/                   # Next.js application
│   └── notiflow-frontend/      # User & admin interfaces
├── infra/                      # Infrastructure as code
│   ├── docker-compose.yml      # Local development
│   ├── kubernetes/             # K8s manifests
│   └── terraform/              # Cloud resources
└── docs/                       # Additional documentation
```

## Operational Notes

### Logging Approach
- **Structured JSON**: All services use consistent log format
- **Correlation IDs**: Events tracked across service boundaries
- **Log Levels**: DEBUG for development, INFO for production
- **Centralized**: Logs aggregated via ELK stack or similar

### Health Checks
- **HTTP endpoints**: `/health` on all HTTP services
- **Kafka connectivity**: Producer/consumer health indicators
- **Database connections**: MongoDB and Redis connectivity checks
- **WebSocket status**: Active connection count metrics

### Graceful Shutdown
- **SIGTERM handling**: All services implement graceful shutdown
- **Connection draining**: WebSocket connections closed cleanly
- **Kafka commits**: Consumer offsets committed before shutdown
- **Request completion**: In-flight requests completed before exit

## Future Improvements

### Phase 3: Reliability Enhancements
- **Dead Letter Queues**: Failed event processing recovery
- **Circuit Breakers**: Downstream service failure protection
- **Distributed Tracing**: Request flow visibility across services
- **Metrics Collection**: Prometheus/Grafana monitoring stack

### Phase 4: Advanced Features
- **Notification Templates**: Rich content formatting
- **Delivery Preferences**: User-configurable notification settings
- **Analytics**: Notification engagement tracking
- **Multi-tenancy**: Organization-level isolation

### Phase 5: Scale Optimizations
- **Event Sourcing**: Complete audit trail of system state
- **CQRS**: Separate read/write models for notifications
- **Kafka Streams**: Real-time event processing pipelines
- **Auto-scaling**: Kubernetes HPA based on queue depth
# Notification Processor Service

## Overview

The Notification Processor is the core event processing engine that consumes events from Kafka, executes fan-out logic for admin events, persists notifications to MongoDB, and publishes real-time messages to Redis. It serves as the bridge between the event stream and the notification delivery infrastructure.

**Responsibilities:**
- Kafka event consumption with offset management
- Admin event fan-out to all system users
- Individual notification record creation in MongoDB
- Real-time message publishing to Redis channels
- Event-level idempotency to prevent duplicate processing
- Sequential processing to prevent database overload

**Explicit Non-Responsibilities:**
- HTTP request handling or user authentication
- WebSocket connection management
- Event schema validation (trusts Event Producer)
- User management or role-based access control

## Position in the System

**Who calls this service:**
- Kafka (via consumer group subscription)
- No direct HTTP callers (background service)

**Input types:**
- Kafka messages from `notification.events` topic
- User events (with userId) and admin events (without userId)
- Event payloads validated by Event Producer

**Output destinations:**
- MongoDB `notifications` collection (persistent storage)
- Redis channels `user:{userId}:notifications` (real-time delivery)
- Consumer offset commits back to Kafka

## Data Flow (Step-by-Step)

### User Event Processing Flow
1. Consume message from Kafka `notification.events` topic
2. Parse JSON payload and extract event metadata
3. Check Redis for event idempotency (key: `event:{eventId}`)
4. Create notification record in MongoDB with userId
5. Publish notification to Redis channel `user:{userId}:notifications`
6. Mark event as processed in Redis (idempotency)
7. Commit Kafka consumer offset

### Admin Event Fan-out Flow
1. Consume admin event (no userId in payload)
2. Check event-level idempotency to prevent duplicate fan-outs
3. Query MongoDB users collection to fetch all userIds
4. Generate notification intent for each user sequentially
5. Create individual notification records in MongoDB per user
6. Publish Redis message to each user's channel
7. Mark admin event as processed (prevents re-fan-out)
8. Commit Kafka offset only after complete fan-out

### Idempotency Management Flow
1. Generate Redis key `event:{eventId}` for each processed event
2. Check key existence before processing (GET operation)
3. Set key with TTL after successful processing (SET with EX)
4. Skip processing if key already exists
5. Handle Redis failures gracefully (process but log warning)

## Interfaces

### Kafka Topics Consumed

**Topic:** `notification.events`
- **Consumer Group**: `notification-processor-group`
- **Partition Assignment**: Automatic via Kafka consumer group protocol
- **Offset Strategy**: Latest (for new deployments)
- **Commit Strategy**: Manual after successful processing

### MongoDB Collections

**Collection:** `notifications`
```javascript
{
  _id: ObjectId,
  userId: String,
  type: String,
  payload: Object,
  status: String, // 'unread' | 'read'
  createdAt: Date
}
```

**Collection:** `users` (read-only for fan-out)
```javascript
{
  _id: ObjectId,
  email: String,
  // other user fields
}
```

### Redis Channels Published

**Pattern:** `user:{userId}:notifications`
**Message Format:**
```javascript
{
  id: String,
  userId: String,
  type: String,
  payload: Object,
  createdAt: String
}
```

## Internal Execution Flow

### Key Components
- **Kafka Consumer**: Message consumption with group coordination
- **Event Handler**: Message parsing and routing logic
- **Admin Handler**: Fan-out logic for system-wide events
- **Notification Service**: MongoDB persistence operations
- **Redis Publisher**: Real-time message delivery
- **Idempotency Service**: Duplicate event prevention

### High-Level Logic Path
1. **Message Reception**: Kafka consumer receives batch of messages
2. **Message Processing**: Sequential processing within batch
3. **Event Classification**: Determine user vs admin event type
4. **Idempotency Check**: Verify event hasn't been processed
5. **Business Logic**: Execute user notification or admin fan-out
6. **Persistence**: Store notification(s) in MongoDB
7. **Real-time Delivery**: Publish to Redis channels
8. **Offset Management**: Commit Kafka offsets after success

### Error Handling Strategy
- **Transient failures**: Retry with exponential backoff
- **Permanent failures**: Log error and skip message (manual intervention)
- **Partial fan-out failures**: Continue processing remaining users
- **Database failures**: Fail entire batch (Kafka will retry)

## Flow Diagram

```
Kafka Consumer
     │
     ▼
┌─────────────┐
│   Message   │
│   Parsing   │
└─────────────┘
     │
     ▼
┌─────────────┐    ┌─────────────┐
│Idempotency  │───►│    Redis    │
│    Check    │    │   (Cache)   │
└─────────────┘    └─────────────┘
     │
     ▼
┌─────────────┐    ┌─────────────┐
│Event Type   │───►│Admin Fan-out│
│Classification│    │   Logic     │
└─────────────┘    └─────────────┘
     │                     │
     ▼                     ▼
┌─────────────┐    ┌─────────────┐
│  MongoDB    │◄───│  MongoDB    │
│Notification │    │User Query   │
│  Creation   │    │             │
└─────────────┘    └─────────────┘
     │
     ▼
┌─────────────┐    ┌─────────────┐
│   Redis     │───►│  WebSocket  │
│  Publish    │    │   Gateway   │
└─────────────┘    └─────────────┘
     │
     ▼
┌─────────────┐
│   Kafka     │
│Offset Commit│
└─────────────┘
```

## Configuration

### Environment Variables

| Variable | Purpose | Example |
|----------|---------|---------|
| `KAFKA_BROKERS` | Kafka cluster endpoints | `localhost:9092` |
| `KAFKA_CLIENT_ID` | Consumer client identifier | `notification-processor` |
| `KAFKA_GROUP_ID` | Consumer group name | `notification-processor-group` |
| `KAFKA_TOPIC` | Source topic name | `notification.events` |
| `MONGODB_URI` | Database connection string | `mongodb://localhost:27017/notifications` |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `REDIS_CHANNEL_PREFIX` | Channel naming pattern | `user` |
| `IDEMPOTENCY_TTL_SECONDS` | Event deduplication window | `86400` |
| `BATCH_SIZE` | Kafka consumer batch size | `100` |

## How to Run

### A. Local Development
```bash
cd services/notification-processor
npm install
cp .env.example .env
# Edit .env with service configuration
npm run dev
```

**Prerequisites:**
```bash
# Start dependencies
docker run -d --name kafka -p 9092:9092 confluentinc/cp-kafka:latest
docker run -d --name mongodb -p 27017:27017 mongo:latest
docker run -d --name redis -p 6379:6379 redis:alpine
```

### B. Docker
```bash
docker build -t notiflow/notification-processor .
docker run \
  -e KAFKA_BROKERS=host.docker.internal:9092 \
  -e MONGODB_URI=mongodb://host.docker.internal:27017/notifications \
  -e REDIS_URL=redis://host.docker.internal:6379 \
  notiflow/notification-processor
```

### C. Kubernetes
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: notification-processor
spec:
  replicas: 3
  selector:
    matchLabels:
      app: notification-processor
  template:
    spec:
      containers:
      - name: notification-processor
        image: notiflow/notification-processor:latest
        env:
        - name: KAFKA_BROKERS
          value: "kafka-service:9092"
        - name: MONGODB_URI
          valueFrom:
            secretKeyRef:
              name: mongodb-secret
              key: uri
```

## Failure & Edge Case Handling

### Handled Failures
- **Kafka broker failures**: Consumer automatically reconnects and rebalances
- **MongoDB connection loss**: Implements connection retry with exponential backoff
- **Redis unavailability**: Logs warning but continues processing (notifications persist)
- **Partial fan-out failures**: Continues processing remaining users, logs failures
- **Invalid message format**: Logs error and skips message (commits offset)
- **Duplicate events**: Idempotency check prevents reprocessing

### Intentionally Not Handled
- **User deletion during fan-out**: Creates notifications for deleted users
- **Kafka topic deletion**: Service will crash (requires manual intervention)
- **MongoDB storage exhaustion**: No disk space monitoring or cleanup
- **Redis memory exhaustion**: No memory usage monitoring

### Edge Cases
- **Large admin fan-outs**: Processes users sequentially to prevent database overload
- **Consumer group rebalancing**: Kafka handles partition reassignment automatically
- **Clock skew**: Uses event timestamp from producer, not processing time
- **Schema evolution**: Processes events with unknown fields (forward compatibility)

## Summary

The Notification Processor serves as the critical event processing hub that transforms Kafka events into persistent notifications and real-time delivery messages. Its design prioritizes reliability through idempotency guarantees and fault tolerance, while its fan-out capability enables efficient system-wide message distribution. The service's stateless architecture allows for horizontal scaling, while its sequential processing approach prevents database overload during high-volume admin broadcasts. By maintaining clear separation between event consumption, persistence, and real-time delivery, it provides a robust foundation for the notification system's core functionality.
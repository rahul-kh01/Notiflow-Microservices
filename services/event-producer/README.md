# Event Producer Service

## Overview

The Event Producer serves as the Kafka publishing gateway, responsible for event validation, schema enforcement, and reliable message delivery to the event stream. It acts as the single entry point for all events entering the notification system, ensuring data consistency and proper partitioning.

**Responsibilities:**
- Event payload validation against defined schemas
- Kafka message publishing with proper partitioning
- Event ID generation and timestamp normalization
- Schema versioning and backward compatibility
- Publishing success/failure response handling

**Explicit Non-Responsibilities:**
- Event processing or business logic execution
- User authentication (delegates to API Gateway)
- Event consumption or fan-out logic
- Notification persistence or delivery

## Position in the System

**Who calls this service:**
- API Gateway (for user and admin events)
- Cron Producer (for scheduled system events)
- External services via HTTP API (with proper authentication)

**Input types:**
- HTTP POST requests with event payloads
- Service-to-service authentication tokens
- User events (with userId) and admin events (without userId)

**Output destinations:**
- Kafka topic `notification.events`
- HTTP responses to calling services
- Error logs for failed publishing attempts

## Data Flow (Step-by-Step)

### Event Publishing Flow
1. Receive HTTP POST `/events` with event payload
2. Validate request schema using Zod validation
3. Generate unique eventId if not provided
4. Normalize timestamp to ISO string format
5. Determine Kafka partition key (userId or eventId)
6. Publish message to Kafka topic `notification.events`
7. Wait for Kafka acknowledgment (acks=all)
8. Return HTTP 202 Accepted or 503 Service Unavailable

### Schema Validation Flow
1. Parse incoming JSON payload
2. Apply Zod schema validation rules
3. Check userId requirement based on event type
4. Validate required fields (eventId, type, payload, timestamp)
5. Reject invalid payloads with detailed error messages

## Interfaces

### HTTP APIs

**Event Publishing:**
```
POST /events
Content-Type: application/json

{
  "eventId": "uuid-v4",
  "userId": "user-id-for-personal-events",
  "type": "SYSTEM_ALERT | FEATURE_ANNOUNCEMENT | user_event",
  "payload": { "message": "event content" },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

**Health Check:**
```
GET /health
```

### Kafka Topics Produced

**Topic:** `notification.events`
- **Partition Key**: userId (for user events) or eventId (for admin events)
- **Message Format**: JSON string of validated event
- **Retention**: 7 days (configurable)
- **Replication Factor**: 3 (production)

## Internal Execution Flow

### Key Components
- **Event Controller**: HTTP request handling and response generation
- **Event Validation**: Zod schema validation and type checking
- **Kafka Producer**: Message publishing with retry logic
- **Partition Strategy**: Key-based partitioning for event ordering

### High-Level Logic Path
1. **Request Reception**: Express server receives POST request
2. **Schema Validation**: Zod validates payload structure and types
3. **Business Validation**: Check userId requirements for event types
4. **Message Preparation**: Format Kafka message with key and value
5. **Kafka Publishing**: Send message with acknowledgment waiting
6. **Response Generation**: Return success/failure status to caller

### Retry & Error Handling
- **Kafka retries**: Producer configured with 3 retry attempts
- **Backoff strategy**: Exponential backoff between retry attempts
- **Circuit breaker**: Fail fast after consecutive Kafka failures
- **Graceful degradation**: Return 503 when Kafka is unavailable

## Flow Diagram

```
HTTP POST /events
     │
     ▼
┌─────────────┐
│   Schema    │
│ Validation  │
└─────────────┘
     │
     ▼
┌─────────────┐
│  Business   │
│ Validation  │
└─────────────┘
     │
     ▼
┌─────────────┐    ┌─────────────┐
│   Kafka     │───►│   Kafka     │
│  Producer   │    │   Broker    │
└─────────────┘    └─────────────┘
     │                     │
     ▼                     ▼
┌─────────────┐    ┌─────────────┐
│   Success   │    │notification.│
│  Response   │    │   events    │
│ (202/503)   │    │   topic     │
└─────────────┘    └─────────────┘
```

## Configuration

### Environment Variables

| Variable | Purpose | Example |
|----------|---------|---------|
| `PORT` | HTTP server port | `3001` |
| `KAFKA_BROKERS` | Kafka cluster endpoints | `localhost:9092` |
| `KAFKA_CLIENT_ID` | Producer client identifier | `event-producer` |
| `KAFKA_TOPIC` | Target topic name | `notification.events` |
| `KAFKA_ACKS` | Acknowledgment level | `all` |
| `KAFKA_RETRIES` | Retry attempts | `3` |
| `KAFKA_RETRY_DELAY_MS` | Retry delay | `1000` |

## How to Run

### A. Local Development
```bash
cd services/event-producer
npm install
cp .env.example .env
# Edit .env with Kafka configuration
npm run dev
```

**Prerequisites:**
```bash
# Start Kafka locally
docker run -d --name kafka -p 9092:9092 \
  -e KAFKA_ZOOKEEPER_CONNECT=zookeeper:2181 \
  -e KAFKA_ADVERTISED_LISTENERS=PLAINTEXT://localhost:9092 \
  confluentinc/cp-kafka:latest
```

### B. Docker
```bash
docker build -t notiflow/event-producer .
docker run -p 3001:3001 \
  -e KAFKA_BROKERS=host.docker.internal:9092 \
  notiflow/event-producer
```

### C. Kubernetes
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: event-producer
spec:
  replicas: 2
  selector:
    matchLabels:
      app: event-producer
  template:
    spec:
      containers:
      - name: event-producer
        image: notiflow/event-producer:latest
        ports:
        - containerPort: 3001
        env:
        - name: KAFKA_BROKERS
          value: "kafka-service:9092"
```

## Failure & Edge Case Handling

### Handled Failures
- **Kafka broker unavailability**: Returns 503 Service Unavailable
- **Invalid event schemas**: Returns 400 Bad Request with validation details
- **Kafka publishing timeouts**: Implements retry with exponential backoff
- **Network partitions**: Producer reconnects automatically
- **Malformed JSON**: Returns 400 with parsing error details

### Intentionally Not Handled
- **Downstream processing failures**: Events published successfully regardless
- **Duplicate event detection**: Relies on consumers for idempotency
- **Event ordering across partitions**: Only guarantees per-partition ordering
- **Long-term Kafka outages**: No local queuing or persistence

### Edge Cases
- **Admin events without userId**: Validated and allowed for system events
- **Large payloads**: Limited by Kafka max message size (1MB default)
- **High throughput bursts**: Relies on Kafka producer batching
- **Schema evolution**: New fields allowed, breaking changes rejected

## Summary

The Event Producer serves as the reliable gateway between HTTP-based event sources and the Kafka event stream. It ensures data quality through strict schema validation while maintaining high availability through proper error handling and retry mechanisms. The service's stateless design enables horizontal scaling, while its focused responsibility (publish-only) keeps the codebase simple and maintainable. By handling only the publishing concern, it allows downstream services to focus on event processing without worrying about message format consistency or delivery guarantees.
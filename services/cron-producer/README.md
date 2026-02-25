# Cron Producer Service

## Overview

The Cron Producer is a background service that generates scheduled system events based on configurable time intervals. It serves as the trigger mechanism for recurring notifications, system maintenance alerts, and periodic digest messages, operating independently of user interactions.

**Responsibilities:**
- Scheduled job execution based on cron expressions
- System event generation for recurring notifications
- Service-to-service authentication with Event Producer
- Job state management and failure recovery
- Configurable event payloads and scheduling

**Explicit Non-Responsibilities:**
- Event processing or fan-out logic
- User authentication or session management
- Event persistence (delegates to Event Producer)
- Real-time event triggering (only scheduled events)

## Position in the System

**Who calls this service:**
- System scheduler (cron daemon or Kubernetes CronJob)
- No external HTTP callers (background service)

**Input types:**
- Timer-based triggers from system scheduler
- Environment configuration for job parameters
- Internal job state and execution history

**Output destinations:**
- Event Producer service via HTTP API
- System logs for job execution tracking
- Health check endpoints for monitoring

## Data Flow (Step-by-Step)

### Scheduled Job Execution Flow
1. Cron scheduler triggers job execution based on configured interval
2. Generate unique eventId for the scheduled event
3. Create event payload with system message content
4. Authenticate with Event Producer using service token
5. Send HTTP POST request to Event Producer `/events` endpoint
6. Handle response and log execution success/failure
7. Update internal job state and schedule next execution

### Event Generation Flow
1. Determine event type based on job configuration (e.g., DAILY_NOTIFICATION_DIGEST)
2. Generate event payload with relevant system information
3. Create timestamp in ISO format for event ordering
4. Format event according to Event Producer schema requirements
5. Include service authentication token in request headers

### Error Handling Flow
1. Detect Event Producer service unavailability
2. Implement exponential backoff retry strategy
3. Log failure details for operational monitoring
4. Continue with next scheduled execution (no persistent retry)
5. Alert on consecutive failures (configurable threshold)

## Interfaces

### HTTP Client Calls

**Event Producer Integration:**
```
POST {EVENT_PRODUCER_URL}/events
Authorization: Bearer {SERVICE_AUTH_TOKEN}
Content-Type: application/json

{
  "eventId": "digest-2024-01-01-daily",
  "type": "DAILY_NOTIFICATION_DIGEST",
  "payload": {
    "message": "Daily system digest",
    "date": "2024-01-01"
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

**Health Check Endpoint:**
```
GET /health
```

### Scheduled Jobs

**Daily Digest Job:**
- **Schedule**: `0 0 * * *` (daily at midnight)
- **Event Type**: `DAILY_NOTIFICATION_DIGEST`
- **Target**: All system users (admin event)

**System Maintenance Alerts:**
- **Schedule**: Configurable via environment
- **Event Type**: `MAINTENANCE_NOTICE`
- **Target**: All system users

## Internal Execution Flow

### Key Components
- **Job Scheduler**: Cron expression parsing and execution timing
- **Event Generator**: System event creation and formatting
- **HTTP Client**: Event Producer service communication
- **Retry Handler**: Failure recovery and backoff logic
- **State Manager**: Job execution tracking and history

### High-Level Logic Path
1. **Scheduler Initialization**: Parse cron expressions and set up timers
2. **Job Trigger**: Execute job based on schedule or manual trigger
3. **Event Creation**: Generate event payload with system context
4. **Service Call**: Send event to Event Producer with authentication
5. **Response Handling**: Process success/failure and update state
6. **Logging**: Record execution details for monitoring
7. **Next Schedule**: Calculate and set next execution time

### Authentication Strategy
- **Service Token**: Pre-shared secret for service-to-service auth
- **Token Validation**: Event Producer validates service token
- **No User Context**: Service operates without user authentication
- **Audit Trail**: All service calls logged with token identifier

## Flow Diagram

```
Cron Scheduler
     │
     ▼
┌─────────────┐
│    Job      │
│  Trigger    │
└─────────────┘
     │
     ▼
┌─────────────┐
│   Event     │
│ Generation  │
└─────────────┘
     │
     ▼
┌─────────────┐    ┌─────────────┐
│   HTTP      │───►│   Event     │
│   Client    │    │  Producer   │
└─────────────┘    └─────────────┘
     │                     │
     ▼                     ▼
┌─────────────┐    ┌─────────────┐
│   Retry     │    │    Kafka    │
│  Handler    │    │   Topic     │
└─────────────┘    └─────────────┘
     │
     ▼
┌─────────────┐
│   State     │
│  Update     │
└─────────────┘
```

## Configuration

### Environment Variables

| Variable | Purpose | Example |
|----------|---------|---------|
| `EVENT_PRODUCER_URL` | Target service endpoint | `http://localhost:3001` |
| `SERVICE_AUTH_TOKEN` | Authentication token | `cron-service-token-123` |
| `CRON_EXPRESSION` | Job schedule | `0 0 * * *` |
| `JOB_TIMEOUT_MS` | HTTP request timeout | `30000` |
| `RETRY_ATTEMPTS` | Max retry count | `3` |
| `RETRY_DELAY_MS` | Initial retry delay | `1000` |
| `NODE_ENV` | Environment mode | `production` |

### Job Configuration

**Daily Digest Job:**
```javascript
{
  name: "daily-digest",
  schedule: "0 0 * * *",
  eventType: "DAILY_NOTIFICATION_DIGEST",
  payload: {
    message: "Your daily notification digest is ready"
  }
}
```

## How to Run

### A. Local Development
```bash
cd services/cron-producer
npm install
cp .env.example .env
# Edit .env with service configuration
npm run dev
```

**Prerequisites:**
```bash
# Ensure Event Producer is running
cd ../event-producer && npm run dev
```

### B. Docker
```bash
docker build -t notiflow/cron-producer .
docker run \
  -e EVENT_PRODUCER_URL=http://host.docker.internal:3001 \
  -e SERVICE_AUTH_TOKEN=cron-service-token-123 \
  notiflow/cron-producer
```

### C. Kubernetes CronJob
```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: daily-digest-job
spec:
  schedule: "0 0 * * *"
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: cron-producer
            image: notiflow/cron-producer:latest
            env:
            - name: EVENT_PRODUCER_URL
              value: "http://event-producer-service:3001"
            - name: SERVICE_AUTH_TOKEN
              valueFrom:
                secretKeyRef:
                  name: service-tokens
                  key: cron-token
          restartPolicy: OnFailure
```

## Failure & Edge Case Handling

### Handled Failures
- **Event Producer unavailability**: Retry with exponential backoff
- **Network timeouts**: Configurable timeout with retry logic
- **Authentication failures**: Log error and alert operations team
- **Invalid cron expressions**: Fail fast during service startup
- **Service token expiration**: Alert and require manual token refresh

### Intentionally Not Handled
- **Event processing failures**: No visibility into downstream processing
- **Duplicate event prevention**: Relies on Event Producer idempotency
- **Job persistence**: No state persistence across service restarts
- **Complex scheduling**: Only supports basic cron expressions

### Edge Cases
- **Clock changes**: System clock adjustments may affect scheduling
- **Service restart during execution**: Job may be lost (no persistence)
- **Multiple instances**: No coordination (could create duplicate events)
- **Long-running jobs**: No job cancellation or timeout handling
- **Timezone handling**: All schedules in UTC (no timezone support)

### Operational Considerations
- **Monitoring**: Health checks and execution logging required
- **Alerting**: Failed job executions should trigger alerts
- **Scaling**: Only one instance should run to prevent duplicates
- **Maintenance**: Service updates require careful timing

## Summary

The Cron Producer serves as the system's scheduled event trigger, enabling automated generation of recurring notifications and system maintenance alerts. Its simple design focuses on reliable job execution and service integration, while delegating complex event processing to downstream services. The service's stateless architecture (except for scheduling state) makes it suitable for containerized environments, though care must be taken to prevent multiple instances from creating duplicate events. By maintaining clear separation between scheduling and event processing, it provides a flexible foundation for system-driven notifications while keeping operational complexity minimal.
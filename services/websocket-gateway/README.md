# WebSocket Gateway Service

## Overview

The WebSocket Gateway manages persistent connections with clients and delivers real-time notifications by subscribing to Redis channels. It serves as the final delivery mechanism in the notification pipeline, maintaining connection state and handling client lifecycle events.

**Responsibilities:**
- WebSocket connection establishment and lifecycle management
- JWT token validation for connection authentication
- Redis channel subscription for user-specific notifications
- Real-time message delivery to connected clients
- Connection state tracking and cleanup
- Graceful handling of connection failures and reconnections

**Explicit Non-Responsibilities:**
- Notification persistence or querying
- Event processing or business logic
- User authentication (validates existing JWT tokens only)
- Message queuing for offline users

## Position in the System

**Who calls this service:**
- Frontend clients (Next.js) via WebSocket connections
- No direct service-to-service calls

**Input types:**
- WebSocket connection requests with JWT tokens
- Redis messages from `user:{userId}:notifications` channels
- Client heartbeat/ping messages

**Output destinations:**
- WebSocket messages to connected clients
- Connection state logs and metrics
- Redis channel subscriptions (dynamic)

## Data Flow (Step-by-Step)

### Connection Establishment Flow
1. Client initiates WebSocket connection with JWT token in query params
2. Validate JWT token and extract userId and role
3. Verify user role is 'USER' (admin connections not supported)
4. Store connection in memory map with userId as key
5. Subscribe to Redis channel `user:{userId}:notifications`
6. Send connection confirmation message to client
7. Start heartbeat monitoring for connection health

### Message Delivery Flow
1. Receive message from Redis channel `user:{userId}:notifications`
2. Parse JSON message payload from Notification Processor
3. Lookup active WebSocket connection for target userId
4. Format message for client consumption
5. Send message via WebSocket connection
6. Handle delivery failures (connection closed, network issues)
7. Log delivery success/failure for monitoring

### Connection Cleanup Flow
1. Detect WebSocket connection close event
2. Remove connection from active connections map
3. Unsubscribe from user's Redis channel
4. Clean up any pending message queues
5. Log connection termination for audit

## Interfaces

### WebSocket Protocol

**Connection URL:**
```
ws://localhost:8080/?token=JWT_TOKEN
```

**Message Format (Client → Server):**
```javascript
{
  "type": "ping",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

**Message Format (Server → Client):**
```javascript
{
  "type": "notification",
  "data": {
    "id": "notification-id",
    "userId": "user-id",
    "type": "SYSTEM_ALERT",
    "payload": { "message": "content" },
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Redis Channels Subscribed

**Pattern:** `user:{userId}:notifications`
- **Subscription**: Dynamic based on active connections
- **Message Source**: Notification Processor
- **Cleanup**: Automatic unsubscription on disconnect

## Internal Execution Flow

### Key Components
- **WebSocket Server**: Connection handling and message routing
- **JWT Validator**: Token verification and user extraction
- **Connection Manager**: Active connection state tracking
- **Redis Subscriber**: Channel subscription and message handling
- **Message Router**: Delivery logic and error handling

### High-Level Logic Path
1. **Connection Request**: WebSocket upgrade request received
2. **Authentication**: JWT token validation and user context extraction
3. **Connection Storage**: Add connection to active connections map
4. **Channel Subscription**: Subscribe to user's Redis notification channel
5. **Message Loop**: Listen for Redis messages and WebSocket events
6. **Message Delivery**: Route Redis messages to appropriate connections
7. **Cleanup**: Handle disconnections and resource cleanup

### Connection State Management
- **In-memory storage**: Map of userId to WebSocket connection
- **Heartbeat monitoring**: Periodic ping/pong to detect stale connections
- **Automatic cleanup**: Remove dead connections and unsubscribe channels
- **Reconnection handling**: Allow multiple connections per user (last wins)

## Flow Diagram

```
WebSocket Connection
     │
     ▼
┌─────────────┐
│     JWT     │
│ Validation  │
└─────────────┘
     │
     ▼
┌─────────────┐    ┌─────────────┐
│ Connection  │───►│   Memory    │
│   Storage   │    │    Map      │
└─────────────┘    └─────────────┘
     │
     ▼
┌─────────────┐    ┌─────────────┐
│   Redis     │◄───│Notification │
│ Subscribe   │    │ Processor   │
└─────────────┘    └─────────────┘
     │
     ▼
┌─────────────┐    ┌─────────────┐
│   Message   │───►│  WebSocket  │
│  Delivery   │    │   Client    │
└─────────────┘    └─────────────┘
     │
     ▼
┌─────────────┐
│ Connection  │
│  Cleanup    │
└─────────────┘
```

## Configuration

### Environment Variables

| Variable | Purpose | Example |
|----------|---------|---------|
| `WS_PORT` | WebSocket server port | `8080` |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `JWT_SECRET` | Token verification key | `your-secret-key` |
| `HEARTBEAT_INTERVAL_MS` | Ping interval | `30000` |
| `CONNECTION_TIMEOUT_MS` | Connection timeout | `60000` |
| `MAX_CONNECTIONS_PER_USER` | Connection limit | `5` |
| `REDIS_CHANNEL_PREFIX` | Channel naming pattern | `user` |

## How to Run

### A. Local Development
```bash
cd services/websocket-gateway
npm install
cp .env.example .env
# Edit .env with configuration
npm run dev
```

**Prerequisites:**
```bash
# Start Redis
docker run -d --name redis -p 6379:6379 redis:alpine
```

### B. Docker
```bash
docker build -t notiflow/websocket-gateway .
docker run -p 8080:8080 \
  -e REDIS_URL=redis://host.docker.internal:6379 \
  -e JWT_SECRET=your-secret-key \
  notiflow/websocket-gateway
```

### C. Kubernetes
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: websocket-gateway
spec:
  replicas: 2
  selector:
    matchLabels:
      app: websocket-gateway
  template:
    spec:
      containers:
      - name: websocket-gateway
        image: notiflow/websocket-gateway:latest
        ports:
        - containerPort: 8080
        env:
        - name: REDIS_URL
          value: "redis-service:6379"
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: jwt-secret
              key: secret
```

## Failure & Edge Case Handling

### Handled Failures
- **Invalid JWT tokens**: Reject connection with 401 Unauthorized
- **Redis connection loss**: Attempt reconnection with exponential backoff
- **Client disconnections**: Clean up resources and unsubscribe channels
- **Message delivery failures**: Log error and continue (no retry)
- **Redis subscription failures**: Reconnect and resubscribe to active channels
- **Memory exhaustion**: Implement connection limits per user

### Intentionally Not Handled
- **Message persistence**: No queuing for offline users
- **Message ordering**: Relies on Redis pub/sub ordering guarantees
- **Cross-instance coordination**: No shared state between gateway instances
- **Load balancing**: Clients must reconnect if instance fails

### Edge Cases
- **Multiple connections per user**: Last connection wins, previous closed
- **Token expiration during connection**: Connection remains active until disconnect
- **Redis channel flooding**: No rate limiting on message delivery
- **Large message payloads**: Limited by WebSocket frame size limits
- **Network partitions**: Connections timeout and require client reconnection

### Scaling Considerations
- **Stateful service**: Each instance maintains its own connection state
- **Redis fan-out**: All instances receive all messages (inefficient at scale)
- **Connection affinity**: Users must reconnect to same instance after failure
- **Memory usage**: Scales linearly with concurrent connections

## Summary

The WebSocket Gateway provides the real-time delivery endpoint for the notification system, maintaining persistent connections with clients and routing messages from Redis channels to appropriate users. Its stateful design requires careful consideration for scaling, but provides low-latency message delivery essential for real-time user experience. The service's focused responsibility (connection management and message routing) keeps the implementation simple while handling the complexities of WebSocket lifecycle management and Redis integration. By validating JWT tokens and managing user-specific channel subscriptions, it ensures secure and efficient real-time notification delivery.
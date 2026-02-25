# API Gateway Service

## Overview

The API Gateway serves as the primary HTTP interface for the notification system, handling authentication, user notification retrieval, and admin control plane operations. It acts as a security boundary and request router, ensuring only authenticated requests reach downstream services.

**Responsibilities:**
- JWT token validation and user context extraction
- User notification read path (paginated queries)
- Admin control plane for system-wide events
- Request validation and rate limiting
- Downstream service orchestration

**Explicit Non-Responsibilities:**
- Event processing or fan-out logic
- Real-time notification delivery
- Notification persistence (delegates to Notification Processor)
- WebSocket connection management

## Position in the System

**Who calls this service:**
- Frontend (Next.js) for user authentication and notification retrieval
- Admin Dashboard for system event creation
- External clients via HTTP API

**Input types:**
- HTTP requests with JWT tokens
- User signup/login credentials
- Admin event creation requests
- Notification query requests

**Output destinations:**
- HTTP responses to clients
- Event Producer service (for event forwarding)
- MongoDB (for user management and notification queries)

## Data Flow (Step-by-Step)

### User Authentication Flow
1. Receive POST `/auth/login` with email/password
2. Query MongoDB users collection for credential validation
3. Generate JWT token with userId and role claims
4. Return token to client for subsequent requests

### User Notification Retrieval Flow
1. Receive GET `/notifications` with JWT token
2. Validate JWT and extract userId from claims
3. Query MongoDB notifications collection with userId filter
4. Apply pagination (page, limit) and sorting (newest first)
5. Return paginated notification list to client

### Admin Event Creation Flow
1. Receive POST `/admin/events` with ADMIN JWT token
2. Validate admin role and event payload schema
3. Generate unique eventId and timestamp
4. Forward event to Event Producer service via HTTP
5. Return 202 Accepted to admin client

## Interfaces

### HTTP APIs

**Authentication Endpoints:**
```
POST /auth/signup
POST /auth/login
```

**User Endpoints:**
```
GET /notifications?page=1&limit=20
```

**Admin Endpoints:**
```
POST /admin/events
```

**Health Check:**
```
GET /health
```

### Downstream Service Calls
- **Event Producer**: HTTP POST for event forwarding
- **MongoDB**: Direct database queries for users and notifications

## Internal Execution Flow

### Key Components
- **Auth Middleware**: JWT validation and user context injection
- **Rate Limiter**: Request throttling per user/IP
- **Event Controller**: Admin event validation and forwarding
- **Notification Controller**: User notification queries
- **Auth Controller**: User authentication and token generation

### High-Level Logic Path
1. **Request Ingress**: HTTP request received by Express server
2. **Middleware Chain**: Rate limiting → CORS → Body parsing → Auth validation
3. **Route Handling**: Controller method execution based on endpoint
4. **Business Logic**: Database queries, validation, downstream calls
5. **Response Generation**: Structured JSON response with error handling

### Idempotency & Validation
- **Event forwarding**: Generates unique eventIds to prevent duplicates
- **Input validation**: Joi schemas for all request payloads
- **Database transactions**: Atomic operations for user creation

## Flow Diagram

```
HTTP Request
     │
     ▼
┌─────────────┐
│Rate Limiter │
└─────────────┘
     │
     ▼
┌─────────────┐
│Auth Middleware│
└─────────────┘
     │
     ▼
┌─────────────┐    ┌─────────────┐
│  Controller │───►│  MongoDB    │
│   (Route)   │    │   Query     │
└─────────────┘    └─────────────┘
     │                     │
     ▼                     ▼
┌─────────────┐    ┌─────────────┐
│Event Producer│    │  Response   │
│   Forward   │    │ Generation  │
└─────────────┘    └─────────────┘
     │                     │
     ▼                     ▼
┌─────────────┐    ┌─────────────┐
│   Kafka     │    │HTTP Response│
│  Message    │    │ to Client   │
└─────────────┘    └─────────────┘
```

## Configuration

### Environment Variables

| Variable | Purpose | Example |
|----------|---------|---------|
| `PORT` | HTTP server port | `3002` |
| `JWT_SECRET` | Token signing key | `your-secret-key` |
| `JWT_EXPIRES_IN` | Token expiration | `24h` |
| `MONGODB_URI` | Database connection | `mongodb://localhost:27017/notiflow` |
| `REDIS_URL` | Rate limiting store | `redis://localhost:6379` |
| `EVENT_PRODUCER_SERVICE_URL` | Downstream service | `http://localhost:3001` |
| `ADMIN_EMAIL` | Admin credentials | `admin@notiflow.com` |
| `ADMIN_PASSWORD` | Admin credentials | `admin123` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window | `60000` |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | `100` |

## How to Run

### A. Local Development
```bash
cd services/api-gateway
npm install
cp .env.example .env
# Edit .env with your configuration
npm run dev
```

### B. Docker
```bash
docker build -t notiflow/api-gateway .
docker run -p 3002:3002 \
  -e MONGODB_URI=mongodb://host.docker.internal:27017/notiflow \
  -e REDIS_URL=redis://host.docker.internal:6379 \
  notiflow/api-gateway
```

### C. Kubernetes
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-gateway
spec:
  replicas: 3
  selector:
    matchLabels:
      app: api-gateway
  template:
    spec:
      containers:
      - name: api-gateway
        image: notiflow/api-gateway:latest
        ports:
        - containerPort: 3002
        env:
        - name: MONGODB_URI
          valueFrom:
            secretKeyRef:
              name: mongodb-secret
              key: uri
```

## Failure & Edge Case Handling

### Handled Failures
- **Invalid JWT tokens**: Returns 401 Unauthorized
- **MongoDB connection loss**: Implements connection retry with exponential backoff
- **Event Producer unavailability**: Returns 503 Service Unavailable for admin events
- **Rate limit exceeded**: Returns 429 Too Many Requests
- **Malformed request payloads**: Returns 400 Bad Request with validation errors

### Intentionally Not Handled
- **Event Producer processing failures**: Admin events return 202 Accepted regardless
- **Notification delivery failures**: Read path doesn't guarantee real-time consistency
- **Long-running database queries**: No query timeout (relies on MongoDB driver)
- **Memory exhaustion**: No request size limits beyond Express defaults

## Summary

The API Gateway serves as the authenticated entry point for the notification system, providing secure access to user notifications and admin control plane operations. It maintains clear service boundaries by handling only HTTP concerns (authentication, validation, routing) while delegating event processing to specialized services. The service prioritizes security and reliability through JWT validation, rate limiting, and structured error handling, ensuring that downstream services receive only validated, authenticated requests.
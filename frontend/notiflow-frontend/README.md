# Frontend Application (Next.js)

## Overview

The Frontend is a Next.js application providing user interfaces for notification management and admin control plane operations. It implements a GitHub-style system UI with role-based access control, real-time WebSocket updates, and responsive design patterns optimized for enterprise use.

**Responsibilities:**
- User authentication and session management
- Notification list display with pagination and real-time updates
- Admin dashboard for system-wide event creation
- WebSocket connection management for live notifications
- JWT token storage and automatic refresh handling
- Responsive UI components with accessibility compliance

**Explicit Non-Responsibilities:**
- Backend business logic or data processing
- Event generation or processing (delegates to API Gateway)
- User management beyond authentication UI
- Notification persistence or querying logic

## Position in the System

**Who calls this service:**
- End users via web browsers
- Admin users via admin dashboard interface

**Input types:**
- User interactions (clicks, form submissions, navigation)
- WebSocket messages from WebSocket Gateway
- HTTP responses from API Gateway
- Browser events (page load, resize, etc.)

**Output destinations:**
- HTTP requests to API Gateway
- WebSocket connections to WebSocket Gateway
- Browser DOM updates and UI state changes
- Local storage for token persistence

## Data Flow (Step-by-Step)

### User Authentication Flow
1. User submits login form with email/password
2. Send POST request to API Gateway `/auth/login`
3. Receive JWT token and user role from response
4. Store token in localStorage with key `notiflow_token`
5. Decode token to extract user role and userId
6. Redirect to appropriate dashboard based on role (USER → `/inbox`, ADMIN → `/admin`)
7. Establish WebSocket connection for real-time updates (USER only)

### Notification Fetch and Display Flow
1. Component mounts, check localStorage for valid JWT token
2. Send GET request to API Gateway `/notifications` with pagination params
3. Receive paginated notification list from API response
4. Render notification items with proper styling and timestamps
5. Display loading states and error handling for failed requests
6. Implement infinite scroll or pagination for large notification lists

### Real-time WebSocket Update Flow
1. Establish WebSocket connection to WebSocket Gateway with JWT token
2. Listen for incoming notification messages on connection
3. Parse received notification data and validate structure
4. Prepend new notification to existing list (no API call needed)
5. Update UI state and trigger re-render of notification components
6. Handle connection failures with automatic reconnection logic

### Admin Dashboard Interaction Flow
1. Verify ADMIN role from JWT token before rendering admin UI
2. Display event type selection dropdown with predefined options
3. Capture admin input for event type and message content
4. Send POST request to API Gateway `/admin/events` with event payload
5. Display success/error feedback based on API response
6. Clear form and reset state after successful event creation

## Interfaces

### HTTP API Integration

**Authentication Endpoints:**
```javascript
// Login
POST /auth/login
{
  email: string,
  password: string
}

// Signup
POST /auth/signup
{
  email: string,
  password: string
}
```

**User Endpoints:**
```javascript
// Get notifications
GET /notifications?page=1&limit=20
Authorization: Bearer {JWT_TOKEN}
```

**Admin Endpoints:**
```javascript
// Create system event
POST /admin/events
Authorization: Bearer {ADMIN_JWT_TOKEN}
{
  type: "SYSTEM_ALERT" | "FEATURE_ANNOUNCEMENT" | "MAINTENANCE_NOTICE" | "SERVICE_OUTAGE",
  message: string
}
```

### WebSocket Integration

**Connection:**
```javascript
const ws = new WebSocket(`${WS_URL}?token=${JWT_TOKEN}`);
```

**Message Handling:**
```javascript
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.type === 'notification') {
    // Update notification list
    setNotifications(prev => [message.data, ...prev]);
  }
};
```

## Internal Execution Flow

### Key Components
- **Authentication Hook**: JWT token management and validation
- **Notification Hook**: API integration and state management
- **WebSocket Client**: Real-time connection and message handling
- **Route Guards**: Role-based access control for pages
- **UI Components**: Reusable notification and form components

### Authentication State Management
1. **Token Storage**: localStorage with key `notiflow_token`
2. **Token Validation**: Decode JWT and check expiration
3. **Role Extraction**: Parse user role from token claims
4. **Auto-redirect**: Route users based on role and auth state
5. **Logout Handling**: Clear token and redirect to login

### Real-time Update Integration
1. **Connection Establishment**: WebSocket connection on user login
2. **Message Processing**: Parse and validate incoming notifications
3. **State Updates**: Merge real-time data with existing state
4. **UI Synchronization**: Re-render components with new data
5. **Error Handling**: Reconnection logic for failed connections

### UI Philosophy (GitHub-style System UI)
- **Minimal Design**: Clean, flat interface without unnecessary animations
- **Enterprise Focus**: Professional appearance over consumer aesthetics
- **Consistent Spacing**: GitHub-inspired typography and layout patterns
- **Functional Priority**: Usability over visual effects
- **Accessibility**: Proper ARIA labels and keyboard navigation

## Flow Diagram

```
User Interaction
     │
     ▼
┌─────────────┐
│   React     │
│ Component   │
└─────────────┘
     │
     ▼
┌─────────────┐    ┌─────────────┐
│    HTTP     │───►│     API     │
│   Request   │    │   Gateway   │
└─────────────┘    └─────────────┘
     │                     │
     ▼                     ▼
┌─────────────┐    ┌─────────────┐
│   State     │    │   HTTP      │
│  Update     │◄───│  Response   │
└─────────────┘    └─────────────┘
     │
     ▼
┌─────────────┐    ┌─────────────┐
│  WebSocket  │◄───│  WebSocket  │
│   Client    │    │   Gateway   │
└─────────────┘    └─────────────┘
     │
     ▼
┌─────────────┐
│     UI      │
│  Re-render  │
└─────────────┘
```

## Configuration

### Environment Variables

| Variable | Purpose | Example |
|----------|---------|---------|
| `NEXT_PUBLIC_API_URL` | API Gateway endpoint | `http://localhost:3002` |
| `NEXT_PUBLIC_WS_URL` | WebSocket Gateway endpoint | `ws://localhost:8080` |
| `NODE_ENV` | Build environment | `development` |

### Build vs Runtime Behavior

**Build Time:**
- Next.js static optimization and code splitting
- Environment variable injection for public variables
- TypeScript compilation and type checking
- Tailwind CSS processing and purging

**Runtime:**
- Client-side routing and navigation
- API calls with JWT authentication
- WebSocket connection management
- Local storage token persistence

## How to Run

### A. Local Development
```bash
cd frontend/notiflow-frontend
npm install
cp .env.example .env.local
# Edit .env.local with API endpoints
npm run dev
```

**Prerequisites:**
```bash
# Ensure backend services are running
# API Gateway on port 3002
# WebSocket Gateway on port 8080
```

### B. Docker
```bash
docker build -t notiflow/frontend .
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_API_URL=http://host.docker.internal:3002 \
  -e NEXT_PUBLIC_WS_URL=ws://host.docker.internal:8080 \
  notiflow/frontend
```

### C. Kubernetes
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend
spec:
  replicas: 2
  selector:
    matchLabels:
      app: frontend
  template:
    spec:
      containers:
      - name: frontend
        image: notiflow/frontend:latest
        ports:
        - containerPort: 3000
        env:
        - name: NEXT_PUBLIC_API_URL
          value: "http://api-gateway-service:3002"
        - name: NEXT_PUBLIC_WS_URL
          value: "ws://websocket-gateway-service:8080"
```

## Failure & Edge Case Handling

### Handled Failures
- **API Gateway unavailability**: Display error messages and retry buttons
- **WebSocket connection failures**: Automatic reconnection with exponential backoff
- **Invalid JWT tokens**: Redirect to login page and clear stored tokens
- **Network timeouts**: Show loading states and timeout error messages
- **Form validation errors**: Display field-specific error messages
- **Browser compatibility**: Graceful degradation for older browsers

### Intentionally Not Handled
- **Offline functionality**: No service worker or offline caching
- **Real-time message ordering**: Relies on WebSocket Gateway ordering
- **Cross-tab synchronization**: No shared state between browser tabs
- **Memory leaks**: No cleanup for long-running WebSocket connections

### Edge Cases
- **Token expiration during session**: User must re-login (no refresh token)
- **Role changes**: Requires logout/login to update UI permissions
- **Large notification lists**: Performance may degrade without virtualization
- **WebSocket message flooding**: No rate limiting on client side
- **Browser storage limits**: localStorage may fail in private browsing

### Accessibility Considerations
- **Keyboard navigation**: All interactive elements accessible via keyboard
- **Screen reader support**: Proper ARIA labels and semantic HTML
- **Color contrast**: Meets WCAG 2.1 AA standards
- **Focus management**: Logical tab order and focus indicators
- **Responsive design**: Works on mobile devices and various screen sizes

## Summary

The Frontend application provides a clean, professional interface for the notification system, emphasizing usability and reliability over visual complexity. Its GitHub-inspired design philosophy ensures the UI feels like an internal tool rather than a consumer application, while its integration with backend services through HTTP APIs and WebSocket connections enables both traditional request-response patterns and real-time updates. The application's role-based routing and authentication handling provide secure access to user and admin functionality, while its responsive design ensures accessibility across different devices and user needs.
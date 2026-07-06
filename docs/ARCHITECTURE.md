# Architecture Overview

## System Architecture

TeamFlow follows a modern three-tier architecture:

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client (React)                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │   Pages     │  │ Components  │  │    State Management     │  │
│  │             │  │             │  │                         │  │
│  │ - Dashboard │  │ - Shared    │  │ - Zustand (Auth, UI)    │  │
│  │ - Projects  │  │ - Layout    │  │ - React Query (Server)  │  │
│  │ - Tasks     │  │ - Tasks     │  │                         │  │
│  │ - Calendar  │  │ - AI        │  │                         │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└───────────────────────────┬─────────────────────────────────────┘
                            │ HTTP/REST
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                   API Server (Express.js)                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │   Routes    │  │ Controllers │  │      Middleware         │  │
│  │             │  │             │  │                         │  │
│  │ - auth      │  │ - auth      │  │ - Authentication (JWT)  │  │
│  │ - projects  │  │ - project   │  │ - Authorization        │  │
│  │ - tasks     │  │ - task      │  │ - Validation           │  │
│  │ - ai        │  │ - ai        │  │ - Error Handling        │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└───────────────────────────┬─────────────────────────────────────┘
                            │ MongoDB Driver
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Database (MongoDB)                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │   Models    │  │  Indexes    │  │      References         │  │
│  │             │  │             │  │                         │  │
│  │ - User      │  │ - owner     │  │ - Project → User        │  │
│  │ - Project   │  │ - members   │  │ - Task → Project, User  │  │
│  │ - Task      │  │ - status    │  │ - Comment → Task, User │  │
│  │ - Comment   │  │ - project   │  │ - Activity → ...       │  │
│  │ - Activity  │  │ - dueDate   │  │                         │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Frontend Architecture

### Component Structure

```
src/
├── components/
│   ├── layout/          # Layout components
│   │   ├── MainLayout   # Main app wrapper with sidebar
│   │   ├── Sidebar      # Navigation sidebar
│   │   └── Header       # Top header with notifications
│   ├── shared/          # Reusable UI components
│   │   ├── Modal        # Modal dialog
│   │   └── TaskBadge    # Status/Priority badges
│   ├── tasks/           # Task-specific components
│   │   ├── TaskCard     # Task list item
│   │   └── KanbanBoard  # Drag-and-drop board
│   └── ai/              # AI Assistant components
│       └── AIChat       # Chat interface
├── pages/               # Route page components
├── stores/              # Zustand stores
├── lib/                 # Utilities and API
└── types/               # TypeScript definitions
```

### State Management

- **Zustand**: Global client state (auth, UI)
- **React Query**: Server state caching (not used, direct API calls)
- **Local State**: Component-level state with useState

### Data Flow

1. User interacts with component
2. Component calls API via `lib/api.ts`
3. API returns data
4. Component updates local state
5. UI re-renders

## Backend Architecture

### Layer Structure

```
src/
├── server.ts            # Entry point
├── config/              # Configuration
│   └── database.ts      # MongoDB connection
├── models/              # Mongoose schemas
├── routes/              # Express routes
├── controllers/         # Request handlers
├── middleware/          # Express middleware
│   ├── auth.middleware.ts    # JWT verification
│   ├── validation.middleware.ts # Request validation
│   └── error.middleware.ts   # Error handling
└── scripts/             # Utility scripts
    └── seed.ts          # Database seeding
```

### Request Flow

```
Request → Route → Validation → Auth Middleware → Controller → Model → Response
                                                    ↓
                                              Error Handler
```

## Security Architecture

### Authentication

- JWT-based stateless authentication
- Access tokens with 7-day expiration
- Tokens stored in localStorage
- Bearer token in Authorization header

### Authorization

- Role-based access control (RBAC)
- Roles: admin, manager, developer, qa
- Resource ownership checks
- Project membership verification

### Data Validation

- Express-validator for request validation
- Zod schemas on frontend
- Mongoose schema validation

## AI Assistant Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────────┐
│    User     │────▶│   Express   │────▶│  Context Builder│
│  Message    │     │   Route     │     │                 │
└─────────────┘     └─────────────┘     └────────┬────────┘
                                                │
                        ┌───────────────────────┘
                        ▼
┌─────────────┐     ┌─────────────────────────────────────────┐
│   OpenAI    │◀────│          Conversation Context           │
│    API      │     │  - System prompt with user data         │
└──────┬──────┘     │  - Project/task summaries              │
       │            │  - Recent activity                      │
       │            │  - Conversation history                 │
       │            └─────────────────────────────────────────┘
       ▼
┌─────────────────────────────────────────────────────────────┐
│                     AI Response                             │
│  - Markdown formatted                                       │
│  - Contextually relevant to user's projects                │
│  - Respects role permissions                                │
└─────────────────────────────────────────────────────────────┘
```

## Scalability Considerations

### Current Limitations

- Single server instance
- No caching layer
- File uploads stored locally
- No real-time updates (no WebSockets)

### Scaling Strategies

1. **Horizontal Scaling**
   - Add load balancer
   - Multiple API instances
   - Session store (Redis)

2. **Database Scaling**
   - MongoDB replica sets
   - Read replicas for queries
   - Sharding for large datasets

3. **Caching**
   - Redis for session cache
   - Redis for API response caching
   - CDN for static assets

4. **Real-time**
   - Socket.IO for WebSockets
   - Redis pub/sub for multi-instance

## Deployment Architecture

```
┌─────────────────┐
│     Vercel      │
│   (Frontend)    │
└────────┬────────┘
         │
         │ HTTPS
         ▼
┌─────────────────┐     ┌─────────────────┐
│ Render/Railway  │     │  MongoDB Atlas  │
│   (Backend)     │◀───▶│    (Database)   │
└─────────────────┘     └─────────────────┘
         │
         ▼
┌─────────────────┐
│   Cloudinary    │
│   (Storage)     │
└─────────────────┘
```

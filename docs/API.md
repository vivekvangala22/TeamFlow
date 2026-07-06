# API Documentation

## Base URL

```
Development: http://localhost:5000/api/v1
Production: https://your-api-url.com/api/v1
```

## Authentication

All endpoints except `/auth/register` and `/auth/login` require a JWT token in the Authorization header:

```
Authorization: Bearer <token>
```

## Response Format

All responses follow this structure:

```json
{
  "success": true|false,
  "data": {...}|[...],
  "message": "Optional message",
  "count": 10  // For list responses
}
```

Error responses:

```json
{
  "success": false,
  "message": "Error description",
  "errors": ["Validation error 1", "Validation error 2"]
}
```

---

## Authentication Endpoints

### Register

`POST /auth/register`

Creates a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe",
  "role": "developer"  // Optional: admin, manager, developer, qa
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "...",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "developer"
    },
    "token": "jwt_token_here"
  }
}
```

### Login

`POST /auth/login`

Authenticates a user.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "...",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "developer"
    },
    "token": "jwt_token_here"
  }
}
```

### Get Current User

`GET /auth/me`

Returns the authenticated user's profile.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "developer",
    "avatar": null
  }
}
```

---

## Project Endpoints

### Get All Projects

`GET /projects`

Returns projects where the user is owner or member.

**Query Parameters:**
- `status` (optional): Filter by status (active, archived, completed)

**Response:**
```json
{
  "success": true,
  "count": 5,
  "data": [
    {
      "_id": "...",
      "name": "Project Name",
      "description": "Project description",
      "owner": { "id": "...", "name": "...", "email": "..." },
      "members": [...],
      "status": "active",
      "startDate": "2024-01-01T00:00:00.000Z",
      "endDate": null
    }
  ]
}
```

### Get Project by ID

`GET /projects/:id`

Returns a single project with populated references.

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "name": "Project Name",
    "description": "Description",
    "owner": { ... },
    "members": [...],
    "status": "active"
  }
}
```

### Create Project

`POST /projects`

Creates a new project.

**Request Body:**
```json
{
  "name": "New Project",
  "description": "Project description",
  "members": ["user_id_1", "user_id_2"],  // Optional
  "endDate": "2024-12-31"  // Optional
}
```

**Response:**
```json
{
  "success": true,
  "data": { ... }
}
```

### Update Project

`PUT /projects/:id`

Updates project details. Only owner can update.

**Request Body:**
```json
{
  "name": "Updated Name",
  "description": "Updated description",
  "status": "active",
  "members": [...]
}
```

### Delete Project

`DELETE /projects/:id`

Deletes a project. Only admin or owner can delete.

### Archive Project

`PATCH /projects/:id/archive`

Archives a project. Only owner can archive.

### Add Member

`POST /projects/:id/members`

Adds a member to the project.

**Request Body:**
```json
{
  "userId": "user_id_here"
}
```

### Remove Member

`DELETE /projects/:id/members/:userId`

Removes a member from the project.

---

## Task Endpoints

### Get All Tasks

`GET /tasks`

Returns tasks based on filters and user access.

**Query Parameters:**
- `projectId`: Filter by project
- `status`: Filter by status (todo, in_progress, review, done)
- `priority`: Filter by priority (low, medium, high, urgent)
- `assignee`: Filter by assignee ID
- `search`: Search in title/description

**Response:**
```json
{
  "success": true,
  "count": 20,
  "data": [
    {
      "_id": "...",
      "title": "Task Title",
      "description": "Description",
      "project": { "_id": "...", "name": "..." },
      "assignee": { "_id": "...", "name": "...", "email": "..." },
      "reporter": { "_id": "...", "name": "..." },
      "status": "in_progress",
      "priority": "high",
      "dueDate": "2024-02-15T00:00:00.000Z",
      "labels": ["bug", "urgent"],
      "dependencies": [...],
      "attachments": [...]
    }
  ]
}
```

### Get Task by ID

`GET /tasks/:id`

Returns a single task with all populated references.

### Create Task

`POST /tasks`

Creates a new task.

**Request Body:**
```json
{
  "title": "Task Title",
  "description": "Description",
  "project": "project_id",
  "assignee": "user_id",  // Optional
  "priority": "medium",   // Optional, default: medium
  "dueDate": "2024-02-20", // Optional
  "labels": ["feature"],  // Optional
  "dependencies": ["task_id_1"]  // Optional
}
```

### Update Task

`PUT /tasks/:id`

Updates task details. Project members can update.

**Request Body:**
```json
{
  "title": "Updated Title",
  "status": "done",
  "priority": "high",
  "dueDate": null,
  "labels": ["completed"],
  "assignee": null
}
```

### Delete Task

`DELETE /tasks/:id`

Deletes a task. Owner, reporter, or project owner can delete.

### Upload Attachment

`POST /tasks/:id/attachments`

Uploads a file to a task.

**Request:** `multipart/form-data`
- `file`: The file to upload

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "name": "filename.pdf",
    "url": "http://...",
    "type": "application/pdf",
    "size": 102400,
    "uploadedBy": { ... },
    "uploadedAt": "..."
  }
}
```

### Delete Attachment

`DELETE /tasks/:id/attachments/:attachmentId`

Removes an attachment from a task.

---

## Dashboard Endpoints

### Get Dashboard Stats

`GET /dashboard/stats`

Returns aggregated statistics.

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "totalProjects": 5,
      "totalTasks": 50,
      "completedTasks": 20,
      "pendingTasks": 30,
      "overdueTasks": 5
    },
    "statusDistribution": [
      { "_id": "todo", "count": 15 },
      { "_id": "in_progress", "count": 10 },
      { "_id": "review", "count": 5 },
      { "_id": "done", "count": 20 }
    ],
    "priorityDistribution": [
      { "_id": "low", "count": 10 },
      { "_id": "medium", "count": 25 },
      { "_id": "high", "count": 10 },
      { "_id": "urgent", "count": 5 }
    ],
    "completionTrend": [...]
  }
}
```

### Get Recent Activity

`GET /dashboard/activity`

Returns recent activity log entries.

### Get Upcoming Deadlines

`GET /dashboard/deadlines`

Returns tasks due within 7 days.

### Get Overdue Tasks

`GET /dashboard/overdue`

Returns all overdue tasks.

### Get Available Users

`GET /dashboard/users`

Returns all active users (for assigning tasks).

---

## Notification Endpoints

### Get Notifications

`GET /notifications`

Returns user's notifications.

**Query Parameters:**
- `unreadOnly`: Set to 'true' for unread only

### Get Unread Count

`GET /notifications/unread-count`

**Response:**
```json
{
  "success": true,
  "data": { "count": 5 }
}
```

### Mark as Read

`PATCH /notifications/:id/read`

Marks a notification as read.

### Mark All as Read

`PATCH /notifications/read-all`

Marks all notifications as read.

### Delete Notification

`DELETE /notifications/:id`

---

## Comment Endpoints

### Get Comments by Task

`GET /comments/task/:taskId`

Returns all comments for a task.

### Create Comment

`POST /comments/task/:taskId`

**Request Body:**
```json
{
  "content": "Comment text",
  "parentComment": "parent_id",  // Optional for replies
  "mentions": ["user_id_1"]  // Optional
}
```

### Update Comment

`PUT /comments/:id`

Update comment content. Only author can update.

### Delete Comment

`DELETE /comments/:id`

Only author can delete.

---

## AI Endpoints

### Chat

`POST /ai/chat`

Send a message to the AI assistant.

**Request Body:**
```json
{
  "message": "Show my overdue tasks",
  "projectId": "optional_project_id",
  "sessionId": "optional_session_id"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "AI response in markdown format...",
    "sessionId": "session_id_here"
  }
}
```

### Get Suggestions

`GET /ai/suggestions`

Returns suggested questions.

**Response:**
```json
{
  "success": true,
  "data": [
    "Show my overdue tasks",
    "Summarize my projects",
    "What are my blockers?"
  ]
}
```

### Clear History

`DELETE /ai/history/:sessionId`

Clears conversation history for a session.

---

## Error Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request - Validation error |
| 401 | Unauthorized - Invalid/missing token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found |
| 500 | Internal Server Error |

## Rate Limiting

Currently not implemented. Consider adding rate limiting in production:
- 100 requests per minute per user
- 10 AI requests per minute per user

# Database Schema

## Entity Relationship Diagram

```
┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│    User     │       │   Project   │       │    Task     │
├─────────────┤       ├─────────────┤       ├─────────────┤
│ _id         │◀──┐   │ _id         │◀──┐   │ _id         │
│ email       │   │   │ name        │   │   │ title       │
│ password    │   │   │ description │   │   │ description │
│ name        │   │   │ owner       │───┼───│ project     │───┐
│ role        │   │   │ members  [] │───┘   │ assignee    │───┼─┐
│ avatar      │   │   │ status      │       │ reporter    │───┼─┼─┐
│ isActive    │   │   │ startDate   │       │ status      │   │ │ │
│ createdAt   │   │   │ endDate     │       │ priority    │   │ │ │
│ updatedAt   │   │   │ createdAt   │       │ dueDate     │   │ │ │
└─────────────┘   │   │ updatedAt   │       │ labels   [] │   │ │ │
                  │   └─────────────┘       │ depend []   │◀──┼─┘ │
                  │                         │ attach []   │   │   │
                  │                         │ order       │   │   │
                  │                         │ createdAt   │   │   │
                  │                         │ updatedAt   │   │   │
                  │                         └─────────────┘   │   │
                  │                                           │   │
                  │   ┌─────────────┐       ┌─────────────┐  │   │
                  │   │   Comment   │       │ Notification│  │   │
                  │   ├─────────────┤       ├─────────────┤  │   │
                  │   │ _id         │       │ _id         │  │   │
                  │   │ content     │       │ user        │───┼───┤
                  │   │ task        │───┐   │ type        │   │   │
                  │   │ author      │───┼───│ title       │   │   │
                  │   │ parent      │   │   │ message     │   │   │
                  │   │ mentions [] │───┘   │ read        │   │   │
                  │   │ createdAt   │       │ task        │───┼───┘
                  │   │ updatedAt   │       │ project     │───┘
                  │   └─────────────┘       │ createdBy   │───┐
                  │                         │ createdAt   │   │
                  │                         └─────────────┘   │
                  │                                           │
                  │         ┌─────────────┐                   │
                  │         │   Activity  │                   │
                  │         ├─────────────┤                   │
                  │         │ _id         │                   │
                  │         │ project     │                   │
                  │         │ task        │                   │
                  │         │ user        │───────────────────┘
                  │         │ action      │
                  │         │ description │
                  │         │ metadata    │
                  │         │ createdAt   │
                  │         └─────────────┘
                  │
                  └─────────────────────── Referenced by multiple models
```

## Collections

### Users

```javascript
{
  _id: ObjectId,
  email: String,           // Unique, required
  password: String,        // Hashed, required, min 6 chars
  name: String,            // Required, max 50 chars
  role: String,            // Enum: ['admin', 'manager', 'developer', 'qa']
  avatar: String,          // URL to avatar image
  isActive: Boolean,       // Default: true
  createdAt: Date,
  updatedAt: Date
}

// Indexes
{ email: 1 }               // Unique
{ role: 1 }                // For filtering by role
```

### Projects

```javascript
{
  _id: ObjectId,
  name: String,            // Required, max 100 chars
  description: String,     // Required, max 1000 chars
  owner: ObjectId,         // Ref: User, required
  members: [ObjectId],     // Ref: User
  status: String,          // Enum: ['active', 'archived', 'completed']
  startDate: Date,
  endDate: Date,
  createdAt: Date,
  updatedAt: Date
}

// Indexes
{ owner: 1 }
{ members: 1 }
{ status: 1 }
```

### Tasks

```javascript
{
  _id: ObjectId,
  title: String,           // Required, max 200 chars
  description: String,     // Max 5000 chars
  project: ObjectId,       // Ref: Project, required
  assignee: ObjectId,      // Ref: User
  reporter: ObjectId,      // Ref: User, required
  status: String,          // Enum: ['todo', 'in_progress', 'review', 'done']
  priority: String,        // Enum: ['low', 'medium', 'high', 'urgent']
  dueDate: Date,
  labels: [String],
  dependencies: [ObjectId], // Ref: Task
  attachments: [{
    name: String,
    url: String,
    type: String,
    size: Number,
    uploadedBy: ObjectId,   // Ref: User
    uploadedAt: Date
  }],
  order: Number,
  createdAt: Date,
  updatedAt: Date
}

// Indexes
{ project: 1, status: 1 }
{ assignee: 1 }
{ dueDate: 1 }
```

### Comments

```javascript
{
  _id: ObjectId,
  content: String,         // Required, max 2000 chars
  task: ObjectId,          // Ref: Task, required
  author: ObjectId,        // Ref: User, required
  parentComment: ObjectId, // Ref: Comment (for threads)
  mentions: [ObjectId],    // Ref: User
  createdAt: Date,
  updatedAt: Date
}

// Indexes
{ task: 1 }
{ parentComment: 1 }
```

### Notifications

```javascript
{
  _id: ObjectId,
  user: ObjectId,          // Ref: User, required
  type: String,            // Enum: ['task_assigned', 'task_completed', 
                           //       'task_comment', 'due_date_reminder', 
                           //       'project_update']
  title: String,           // Max 100 chars
  message: String,         // Max 500 chars
  read: Boolean,           // Default: false
  task: ObjectId,          // Ref: Task
  project: ObjectId,       // Ref: Project
  createdBy: ObjectId,     // Ref: User, required
  createdAt: Date
}

// Indexes
{ user: 1, read: 1 }
{ createdAt: 1 }
```

### Activities

```javascript
{
  _id: ObjectId,
  project: ObjectId,       // Ref: Project, required
  task: ObjectId,          // Ref: Task
  user: ObjectId,          // Ref: User, required
  action: String,          // Enum: ['project_created', 'project_updated', 
                           //       'task_created', 'task_status_changed', ...]
  description: String,     // Max 500 chars
  metadata: Mixed,         // Additional context
  createdAt: Date
}

// Indexes
{ project: 1, createdAt: -1 }
{ task: 1 }
{ user: 1 }
```

### RCA Reports

```javascript
{
  _id: ObjectId,
  project: ObjectId,       // Ref: Project, required
  task: ObjectId,          // Ref: Task
  title: String,           // Required, max 200 chars
  description: String,     // Required, max 2000 chars
  rootCause: String,       // Required, max 2000 chars
  impact: String,          // Required, max 1000 chars
  resolution: String,      // Required, max 2000 chars
  preventionMeasures: [String],
  createdBy: ObjectId,     // Ref: User, required
  createdAt: Date,
  updatedAt: Date
}

// Indexes
{ project: 1 }
{ task: 1 }
```

## Data Integrity

### Referential Integrity

MongoDB doesn't enforce referential integrity by default. Application-level checks:

1. **User references**: Validate user exists before creating project/task
2. **Project membership**: Check user is member before task operations
3. **Task dependencies**: Verify tasks exist and check circular dependencies
4. **Comment threading**: Validate parent comment belongs to same task

### Cascade Behavior

- **Delete Project**: Tasks, activities, comments should be archived or deleted
- **Delete User**: Transfer ownership or mark as inactive
- **Delete Task**: Delete associated comments, notifications

## Indexing Strategy

### Primary Indexes

All collections have automatic index on `_id`.

### Query Optimization

1. **Projects by user**: `{ owner: 1 }` and `{ members: 1 }`
2. **Tasks by project/status**: `{ project: 1, status: 1 }`
3. **Overdue tasks**: `{ dueDate: 1 }`
4. **User notifications**: `{ user: 1, read: 1 }`
5. **Activity feed**: `{ project: 1, createdAt: -1 }`

### Text Search

For future implementation:
```javascript
// Tasks text index
{
  title: "text",
  description: "text",
  labels: "text"
}
```

## Migration Strategy

1. Use numbered migration scripts
2. Backup before schema changes
3. Handle existing data with defaults
4. Use `updateMany` for bulk updates
5. Never break backward compatibility

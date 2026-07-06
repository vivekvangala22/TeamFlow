# TeamFlow

A production-quality full-stack project management application built with modern web technologies.

## Overview

TeamFlow is a comprehensive project management platform designed for software development teams. It provides intuitive task management, real-time collaboration, and AI-powered assistance to help teams stay organized and productive.

## Features

### Core Features

- **Authentication & Authorization**
  - User registration and login with JWT authentication
  - Role-based access control (Admin, Manager, Developer, QA)
  - Protected routes and secure API endpoints

- **Project Management**
  - Create, update, and archive projects
  - Add/remove team members
  - Project status tracking (Active, Archived, Completed)

- **Task Management**
  - Full CRUD operations for tasks
  - Task properties: title, description, status, priority, due date, labels, dependencies, attachments
  - Multiple views: Kanban board, List view, Calendar view
  - Drag-and-drop task organization

- **Collaboration**
  - Threaded comments on tasks
  - @mentions support
  - File attachments

- **Dashboard & Analytics**
  - Overview of project and task statistics
  - Status and priority distribution charts
  - Completion trend analysis
  - Overdue task tracking
  - Recent activity feed

- **Notifications**
  - Task assignment notifications
  - Due date reminders
  - Comment notifications
  - Task completion alerts

- **AI Assistant**
  - Natural language queries about projects and tasks
  - Contextual responses based on user's data
  - Suggested questions for quick insights
  - Markdown-formatted responses

## Tech Stack

### Frontend
- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **React Query** - Data fetching
- **React Hook Form** - Form handling
- **Zod** - Validation
- **Zustand** - State management
- **Recharts** - Charts
- **React Beautiful DnD** - Drag and drop
- **React Markdown** - Markdown rendering
- **Lucide React** - Icons

### Backend
- **Node.js** - Runtime
- **Express.js** - Web framework
- **TypeScript** - Type safety
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Multer** - File uploads
- **Cloudinary** - Cloud storage
- **OpenAI API** - AI integration

## Project Structure

```
teamflow/
├── frontend/           # React frontend application
│   ├── src/
│   │   ├── components/ # Reusable UI components
│   │   ├── pages/       # Page components
│   │   ├── stores/      # Zustand state stores
│   │   ├── lib/         # Utilities and API client
│   │   ├── types/       # TypeScript type definitions
│   │   └── App.tsx      # Root component
│   ├── package.json
│   └── vite.config.ts
├── backend/            # Express backend application
│   ├── src/
│   │   ├── controllers/ # Request handlers
│   │   ├── models/      # Mongoose models
│   │   ├── routes/      # API routes
│   │   ├── middleware/  # Express middleware
│   │   └── server.ts    # Server entry point
│   ├── package.json
│   └── tsconfig.json
└── docs/               # Documentation
    ├── ARCHITECTURE.md
    ├── API.md
    └── DATABASE.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/teamflow.git
cd teamflow
```

2. Install backend dependencies:
```bash
cd backend
npm install
```

3. Install frontend dependencies:
```bash
cd ../frontend
npm install
```

4. Set up environment variables:

Backend (`backend/.env`):
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/teamflow
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
OPENAI_API_KEY=your-openai-key
```

Frontend (`frontend/.env`):
```
VITE_API_URL=/api/v1
```

### Running the Application

1. Start MongoDB (if using local):
```bash
mongod
```

2. Start the backend server:
```bash
cd backend
npm run dev
```

3. Seed the database (optional):
```bash
npm run seed
```

4. Start the frontend development server:
```bash
cd ../frontend
npm run dev
```

5. Open your browser and navigate to `http://localhost:5173`

### Demo Credentials

After seeding the database, you can log in with:

- **Admin**: admin@teamflow.com / Admin@123
- **Manager**: manager@teamflow.com / Manager@123
- **Developer**: developer@teamflow.com / Developer@123
- **QA**: qa@teamflow.com / Qa@123

## API Documentation

The API follows REST conventions with `/api/v1` prefix.

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/auth/register | Register new user |
| POST | /api/v1/auth/login | Login user |
| GET | /api/v1/auth/me | Get current user |
| PUT | /api/v1/auth/profile | Update profile |
| PUT | /api/v1/auth/password | Change password |

### Projects

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/projects | Get all projects |
| GET | /api/v1/projects/:id | Get single project |
| POST | /api/v1/projects | Create project |
| PUT | /api/v1/projects/:id | Update project |
| DELETE | /api/v1/projects/:id | Delete project |
| PATCH | /api/v1/projects/:id/archive | Archive project |
| POST | /api/v1/projects/:id/members | Add member |
| DELETE | /api/v1/projects/:id/members/:userId | Remove member |

### Tasks

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/tasks | Get all tasks |
| GET | /api/v1/tasks/:id | Get single task |
| POST | /api/v1/tasks | Create task |
| PUT | /api/v1/tasks/:id | Update task |
| DELETE | /api/v1/tasks/:id | Delete task |
| POST | /api/v1/tasks/:id/attachments | Upload attachment |
| DELETE | /api/v1/tasks/:id/attachments/:attachmentId | Delete attachment |

### Dashboard

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/dashboard/stats | Get dashboard stats |
| GET | /api/v1/dashboard/activity | Get recent activity |
| GET | /api/v1/dashboard/deadlines | Get upcoming deadlines |
| GET | /api/v1/dashboard/overdue | Get overdue tasks |

### AI Assistant

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/ai/chat | Send message to AI |
| GET | /api/v1/ai/suggestions | Get suggested questions |

## Database Models

### User
- email (unique)
- password (hashed)
- name
- role (admin, manager, developer, qa)
- avatar

### Project
- name
- description
- owner (User reference)
- members (User references)
- status (active, archived, completed)
- startDate, endDate

### Task
- title, description
- project (Project reference)
- assignee, reporter (User references)
- status (todo, in_progress, review, done)
- priority (low, medium, high, urgent)
- dueDate
- labels
- dependencies (Task references)
- attachments
- order

### Comment
- content
- task (Task reference)
- author (User reference)
- parentComment (self-reference for threads)
- mentions (User references)

### Notification
- user (User reference)
- type (task_assigned, task_completed, etc.)
- title, message
- read
- task, project (optional references)

### Activity
- project, task (references)
- user (User reference)
- action (task_created, etc.)
- description
- metadata

## Deployment

### Frontend (Vercel)

1. Connect your GitHub repository to Vercel
2. Set the root directory to `frontend`
3. Configure build settings:
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Add environment variables
5. Deploy

### Backend (Render/Railway)

1. Connect your GitHub repository
2. Set the root directory to `backend`
3. Configure build settings:
   - Build Command: `npm run build`
   - Start Command: `npm start`
4. Add environment variables
5. Deploy

### MongoDB Atlas

1. Create a MongoDB Atlas cluster
2. Create a database user
3. Whitelist your application IPs
4. Get the connection string
5. Update `MONGODB_URI` in backend environment variables

## Known Limitations

1. **File Storage**: Currently uses local storage; Cloudinary integration requires setup
2. **Real-time Updates**: No WebSocket implementation (polling required)
3. **AI Assistant**: Limited context window; may need refinement for complex queries
4. **Email Notifications**: Not implemented (would require SMTP service)
5. **Two-factor Authentication**: Not implemented

## Future Improvements

1. **Real-time Collaboration**
   - WebSocket integration for live updates
   - Real-time presence indicators
   - Collaborative editing

2. **Advanced Features**
   - Gantt chart view
   - Time tracking
   - Sprint planning
   - Burndown charts
   - Custom workflows

3. **Integrations**
   - Slack notifications
   - GitHub/GitLab integration
   - Calendar sync (Google, Outlook)

4. **Mobile Application**
   - React Native mobile app
   - Offline support
   - Push notifications

5. **Enterprise Features**
   - Two-factor authentication
   - SSO integration
   - Audit logs
   - Advanced permissions
   - Multi-tenancy

## License

MIT License - feel free to use this for learning or production.

## Author

Built as a Software Engineering assignment demonstrating full-stack development capabilities.

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User, Project, Task, Comment, Notification, Activity, RCAReport } from '../models';

dotenv.config();

const seedDatabase = async (): Promise<void> => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/teamflow');
    console.log('Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Task.deleteMany({}),
      Comment.deleteMany({}),
      Notification.deleteMany({}),
      Activity.deleteMany({}),
      RCAReport.deleteMany({})
    ]);
    console.log('Cleared existing data');

    // Create demo users
    const users = await User.create([
      { email: 'admin@teamflow.com', password: 'Admin@123', name: 'Admin User', role: 'admin' },
      { email: 'manager@teamflow.com', password: 'Manager@123', name: 'Sarah Manager', role: 'manager' },
      { email: 'developer@teamflow.com', password: 'Developer@123', name: 'John Developer', role: 'developer' },
      { email: 'qa@teamflow.com', password: 'Qa@123', name: 'Emily QA', role: 'qa' }
    ]);
    console.log('Created demo users');

    const [admin, manager, developer, qa] = users;

    // Create projects
    const projects = await Project.create([
      {
        name: 'Website Redesign',
        description: 'Complete redesign of the company website with modern UI/UX principles. Includes responsive design, accessibility improvements, and performance optimization.',
        owner: admin._id,
        members: [admin._id, manager._id, developer._id, qa._id],
        status: 'active',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-06-30')
      },
      {
        name: 'Mobile App Development',
        description: 'Native mobile application for iOS and Android platforms. Features include user authentication, push notifications, and offline support.',
        owner: manager._id,
        members: [manager._id, developer._id, qa._id],
        status: 'active',
        startDate: new Date('2024-02-01'),
        endDate: new Date('2024-08-31')
      },
      {
        name: 'API Integration',
        description: 'Third-party API integrations for payment processing, email services, and analytics. Includes webhook implementation and error handling.',
        owner: manager._id,
        members: [manager._id, developer._id],
        status: 'completed',
        startDate: new Date('2023-09-01'),
        endDate: new Date('2024-01-31')
      }
    ]);
    console.log('Created demo projects');

    const [websiteProject, mobileProject, apiProject] = projects;

    // Create tasks
    const tasks = await Task.create([
      // Website Redesign tasks
      {
        title: 'Design homepage mockup',
        description: 'Create wireframes and high-fidelity mockups for the new homepage design',
        project: websiteProject._id,
        assignee: developer._id,
        reporter: manager._id,
        status: 'done',
        priority: 'high',
        dueDate: new Date('2024-01-15'),
        labels: ['design', 'ui'],
        order: 0
      },
      {
        title: 'Implement responsive navigation',
        description: 'Build mobile-friendly navigation component with hamburger menu',
        project: websiteProject._id,
        assignee: developer._id,
        reporter: manager._id,
        status: 'in_progress',
        priority: 'high',
        dueDate: new Date('2024-02-01'),
        labels: ['frontend', 'mobile'],
        order: 1
      },
      {
        title: 'Create footer component',
        description: 'Design and implement the global footer with social links and sitemap',
        project: websiteProject._id,
        assignee: developer._id,
        reporter: manager._id,
        status: 'todo',
        priority: 'medium',
        dueDate: new Date('2024-02-15'),
        labels: ['frontend'],
        order: 2
      },
      {
        title: 'Accessibility audit',
        description: 'Run comprehensive accessibility audit using WCAG 2.1 guidelines',
        project: websiteProject._id,
        assignee: qa._id,
        reporter: manager._id,
        status: 'review',
        priority: 'urgent',
        dueDate: new Date('2024-01-25'),
        labels: ['accessibility', 'qa'],
        order: 3
      },
      {
        title: 'Performance optimization',
        description: 'Optimize images, implement lazy loading, and reduce bundle size',
        project: websiteProject._id,
        assignee: developer._id,
        reporter: admin._id,
        status: 'todo',
        priority: 'high',
        dueDate: new Date('2024-03-01'),
        labels: ['performance'],
        order: 4
      },

      // Mobile App tasks
      {
        title: 'Set up React Native project',
        description: 'Initialize React Native project with TypeScript and configure development environment',
        project: mobileProject._id,
        assignee: developer._id,
        reporter: manager._id,
        status: 'done',
        priority: 'high',
        dueDate: new Date('2024-02-10'),
        labels: ['setup', 'mobile'],
        order: 0
      },
      {
        title: 'Implement authentication flow',
        description: 'Build login, register, and forgot password screens with form validation',
        project: mobileProject._id,
        assignee: developer._id,
        reporter: manager._id,
        status: 'in_progress',
        priority: 'urgent',
        dueDate: new Date('2024-02-28'),
        labels: ['auth', 'security'],
        order: 1
      },
      {
        title: 'Push notification integration',
        description: 'Integrate Firebase Cloud Messaging for push notifications',
        project: mobileProject._id,
        assignee: developer._id,
        reporter: manager._id,
        status: 'todo',
        priority: 'medium',
        dueDate: new Date('2024-03-15'),
        labels: ['mobile', 'integrations'],
        dependencies: [],
        order: 2
      },
      {
        title: 'Offline mode implementation',
        description: 'Implement offline data storage and sync when connection is restored',
        project: mobileProject._id,
        assignee: developer._id,
        reporter: admin._id,
        status: 'todo',
        priority: 'high',
        dueDate: new Date('2024-04-01'),
        labels: ['mobile', 'offline'],
        order: 3
      },
      {
        title: 'Mobile app testing',
        description: 'Cross-platform testing on different devices and OS versions',
        project: mobileProject._id,
        assignee: qa._id,
        reporter: manager._id,
        status: 'todo',
        priority: 'medium',
        dueDate: new Date('2024-05-01'),
        labels: ['qa', 'testing'],
        order: 4
      },

      // API Integration tasks (completed)
      {
        title: 'Stripe payment integration',
        description: 'Integrate Stripe for payment processing',
        project: apiProject._id,
        assignee: developer._id,
        reporter: manager._id,
        status: 'done',
        priority: 'urgent',
        dueDate: new Date('2023-11-01'),
        labels: ['payment', 'api'],
        order: 0
      },
      {
        title: 'SendGrid email service',
        description: 'Set up SendGrid for transactional emails',
        project: apiProject._id,
        assignee: developer._id,
        reporter: manager._id,
        status: 'done',
        priority: 'high',
        dueDate: new Date('2023-11-15'),
        labels: ['email', 'api'],
        order: 1
      },
      {
        title: 'Analytics dashboard',
        description: 'Create analytics dashboard with charts',
        project: apiProject._id,
        assignee: developer._id,
        reporter: admin._id,
        status: 'done',
        priority: 'medium',
        dueDate: new Date('2024-01-15'),
        labels: ['analytics', 'dashboard'],
        order: 2
      },

      // Additional tasks
      {
        title: 'User documentation',
        description: 'Write comprehensive user documentation for all features',
        project: websiteProject._id,
        assignee: manager._id,
        reporter: admin._id,
        status: 'todo',
        priority: 'low',
        dueDate: new Date('2024-04-15'),
        labels: ['documentation'],
        order: 5
      },
      {
        title: 'Security review',
        description: 'Conduct security audit and penetration testing',
        project: websiteProject._id,
        assignee: qa._id,
        reporter: admin._id,
        status: 'todo',
        priority: 'urgent',
        dueDate: new Date('2024-02-20'),
        labels: ['security', 'audit'],
        order: 6
      },
      {
        title: 'Database backup automation',
        description: 'Set up automated database backups with encryption',
        project: apiProject._id,
        assignee: developer._id,
        reporter: admin._id,
        status: 'done',
        priority: 'high',
        dueDate: new Date('2023-12-01'),
        labels: ['database', 'devops'],
        order: 3
      },
      {
        title: 'Bug fix: Login timeout',
        description: 'Fix session timeout issue on login page',
        project: websiteProject._id,
        assignee: developer._id,
        reporter: qa._id,
        status: 'review',
        priority: 'high',
        dueDate: new Date('2024-01-30'),
        labels: ['bug', 'auth'],
        order: 7
      },
      {
        title: 'Optimize API response time',
        description: 'Reduce API response time from 500ms to under 200ms',
        project: apiProject._id,
        assignee: developer._id,
        reporter: manager._id,
        status: 'done',
        priority: 'high',
        dueDate: new Date('2024-01-20'),
        labels: ['performance', 'api'],
        order: 4
      },
      {
        title: 'Implement dark mode',
        description: 'Add dark mode toggle to user preferences',
        project: websiteProject._id,
        assignee: developer._id,
        reporter: manager._id,
        status: 'todo',
        priority: 'low',
        dueDate: new Date('2024-05-01'),
        labels: ['ui', 'feature'],
        order: 8
      },
      {
        title: 'Mobile app crash reporting',
        description: 'Integrate crash reporting for mobile applications',
        project: mobileProject._id,
        assignee: developer._id,
        reporter: qa._id,
        status: 'todo',
        priority: 'medium',
        dueDate: new Date('2024-03-20'),
        labels: ['mobile', 'monitoring'],
        order: 5
      },
      {
        title: 'Unit test coverage',
        description: 'Achieve 80% unit test coverage for core modules',
        project: mobileProject._id,
        assignee: qa._id,
        reporter: manager._id,
        status: 'in_progress',
        priority: 'medium',
        dueDate: new Date('2024-04-15'),
        labels: ['testing', 'quality'],
        order: 6
      },
      {
        title: 'API documentation',
        description: 'Complete OpenAPI specification for all endpoints',
        project: apiProject._id,
        assignee: developer._id,
        reporter: manager._id,
        status: 'done',
        priority: 'medium',
        dueDate: new Date('2024-01-25'),
        labels: ['documentation', 'api'],
        order: 5
      },
      {
        title: 'Social login integration',
        description: 'Add Google and Apple sign-in options',
        project: mobileProject._id,
        assignee: developer._id,
        reporter: manager._id,
        status: 'todo',
        priority: 'medium',
        dueDate: new Date('2024-04-01'),
        labels: ['auth', 'social'],
        order: 7
      },

      // Overdue tasks
      {
        title: 'Fix memory leak issue',
        description: 'Investigate and fix memory leak in image processing module',
        project: websiteProject._id,
        assignee: developer._id,
        reporter: qa._id,
        status: 'in_progress',
        priority: 'urgent',
        dueDate: new Date('2024-01-10'),
        labels: ['bug', 'performance'],
        order: 9
      },
      {
        title: 'Update dependencies',
        description: 'Update all npm packages to latest stable versions',
        project: websiteProject._id,
        assignee: developer._id,
        reporter: admin._id,
        status: 'todo',
        priority: 'medium',
        dueDate: new Date('2024-01-05'),
        labels: ['maintenance'],
        order: 10
      }
    ]);
    console.log('Created demo tasks');

    // Create comments
    const comments = await Comment.create([
      {
        content: 'The homepage design looks great! Can we add more whitespace in the hero section?',
        task: tasks[0]._id,
        author: manager._id,
        mentions: [developer._id]
      },
      {
        content: 'Sure, I will update the design with more breathing room.',
        task: tasks[0]._id,
        author: developer._id,
        parentComment: null
      },
      {
        content: 'For the navigation, should we use a slide-out menu or a dropdown for mobile?',
        task: tasks[1]._id,
        author: developer._id,
        mentions: [manager._id]
      },
      {
        content: 'Let\'s go with the slide-out menu, it provides better accessibility.',
        task: tasks[1]._id,
        author: manager._id
      },
      {
        content: 'Initial accessibility audit complete. Found 12 issues that need to be addressed.',
        task: tasks[3]._id,
        author: qa._id,
        mentions: [developer._id, manager._id]
      },
      {
        content: 'Authentication flow has been updated with the new validation logic.',
        task: tasks[6]._id,
        author: developer._id
      },
      {
        content: 'The payment integration is now live and processing transactions successfully.',
        task: tasks[10]._id,
        author: developer._id,
        mentions: [manager._id]
      }
    ]);
    console.log('Created demo comments');

    // Create activities
    await Activity.create([
      { project: websiteProject._id, user: admin._id, action: 'project_created', description: 'Project "Website Redesign" created' },
      { project: mobileProject._id, user: manager._id, action: 'project_created', description: 'Project "Mobile App Development" created' },
      { project: apiProject._id, user: manager._id, action: 'project_created', description: 'Project "API Integration" created' },
      { project: websiteProject._id, task: tasks[0]._id, user: manager._id, action: 'task_created', description: 'Task "Design homepage mockup" created' },
      { project: websiteProject._id, task: tasks[0]._id, user: developer._id, action: 'task_completed', description: 'Task "Design homepage mockup" completed' },
      { project: websiteProject._id, task: tasks[1]._id, user: manager._id, action: 'task_created', description: 'Task "Implement responsive navigation" created' },
      { project: websiteProject._id, task: tasks[1]._id, user: developer._id, action: 'task_status_changed', description: 'Task moved to In Progress' },
      { project: mobileProject._id, task: tasks[5]._id, user: manager._id, action: 'task_created', description: 'Task "Set up React Native project" created' },
      { project: mobileProject._id, task: tasks[5]._id, user: developer._id, action: 'task_completed', description: 'Task "Set up React Native project" completed' },
      { project: apiProject._id, task: tasks[10]._id, user: manager._id, action: 'task_created', description: 'Task "Stripe payment integration" created' },
      { project: apiProject._id, task: tasks[10]._id, user: developer._id, action: 'task_completed', description: 'Task "Stripe payment integration" completed' },
      { project: websiteProject._id, user: admin._id, action: 'member_added', description: 'Member "Sarah Manager" added to project' },
      { project: websiteProject._id, user: admin._id, action: 'member_added', description: 'Member "John Developer" added to project' },
      { project: websiteProject._id, user: admin._id, action: 'member_added', description: 'Member "Emily QA" added to project' },
      { project: websiteProject._id, task: tasks[0]._id, user: manager._id, action: 'comment_created', description: 'Comment added to task "Design homepage mockup"' },
      { project: websiteProject._id, task: tasks[3]._id, user: qa._id, action: 'task_status_changed', description: 'Task moved to Review' },
      { project: mobileProject._id, task: tasks[6]._id, user: manager._id, action: 'task_created', description: 'Task "Implement authentication flow" created' },
      { project: mobileProject._id, task: tasks[6]._id, user: developer._id, action: 'task_status_changed', description: 'Task moved to In Progress' },
      { project: websiteProject._id, task: tasks[17]._id, user: qa._id, action: 'task_created', description: 'Task "Bug fix: Login timeout" created' },
      { project: websiteProject._id, task: tasks[17]._id, user: developer._id, action: 'task_status_changed', description: 'Task moved to Review' },
      { project: websiteProject._id, user: manager._id, action: 'project_updated', description: 'Project details updated' }
    ]);
    console.log('Created demo activities');

    // Create notifications
    await Notification.create([
      {
        user: developer._id,
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: 'You have been assigned to "Implement responsive navigation"',
        task: tasks[1]._id,
        project: websiteProject._id,
        createdBy: manager._id
      },
      {
        user: developer._id,
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: 'You have been assigned to "Authentication flow"',
        task: tasks[6]._id,
        project: mobileProject._id,
        createdBy: manager._id
      },
      {
        user: qa._id,
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: 'You have been assigned to "Accessibility audit"',
        task: tasks[3]._id,
        project: websiteProject._id,
        createdBy: manager._id
      },
      {
        user: manager._id,
        type: 'task_completed',
        title: 'Task Completed',
        message: 'Task "Design homepage mockup" has been completed',
        task: tasks[0]._id,
        project: websiteProject._id,
        createdBy: developer._id
      },
      {
        user: manager._id,
        type: 'due_date_reminder',
        title: 'Due Date Reminder',
        message: 'Task "Accessibility audit" is due in 3 days',
        task: tasks[3]._id,
        project: websiteProject._id,
        createdBy: admin._id
      },
      {
        user: developer._id,
        type: 'task_comment',
        title: 'New Comment',
        message: 'New comment on task "Design homepage mockup"',
        task: tasks[0]._id,
        project: websiteProject._id,
        createdBy: manager._id
      },
      {
        user: manager._id,
        type: 'task_completed',
        title: 'Task Completed',
        message: 'Task "Stripe payment integration" has been completed',
        task: tasks[10]._id,
        project: apiProject._id,
        createdBy: developer._id
      }
    ]);
    console.log('Created demo notifications');

    // Create RCA Reports
    await RCAReport.create([
      {
        project: websiteProject._id,
        task: tasks[17]._id,
        title: 'Login Session Timeout Investigation',
        description: 'Users were experiencing unexpected session timeouts during login process, causing frustration and support tickets.',
        rootCause: 'Session token was being stored without proper timezone handling, causing expiration checks to fail in certain regions.',
        impact: 'Approximately 15% of users in APAC regions experienced login failures, resulting in 50+ support tickets and negative user feedback.',
        resolution: 'Implemented UTC-based token expiration and added timezone-aware session management. Deployed fix with rollback plan.',
        preventionMeasures: [
          'Add integration tests for timezone edge cases',
          'Implement session monitoring dashboard',
          'Create automated alerts for unusual logout patterns',
          'Document timezone best practices for the team'
        ],
        createdBy: developer._id
      },
      {
        project: websiteProject._id,
        task: tasks[20]._id,
        title: 'Memory Leak in Image Processing',
        description: 'Server memory consumption was steadily increasing during bulk image uploads, eventually causing crashes.',
        rootCause: 'Image processing library was not properly releasing resources after thumbnail generation, causing memory accumulation.',
        impact: 'Server crashes during high-traffic periods, resulting in 30 minutes downtime and user data loss for in-progress uploads.',
        resolution: 'Implemented proper resource cleanup after image processing and added memory monitoring with automatic garbage collection.',
        preventionMeasures: [
          'Add memory profiling to CI/CD pipeline',
          'Implement resource cleanup patterns in coding guidelines',
          'Add memory monitoring alerts',
          'Regular code review for resource management'
        ],
        createdBy: developer._id
      }
    ]);
    console.log('Created RCA reports');

    console.log('\n=== Seed Complete ===');
    console.log('Users:');
    console.log('  - admin@teamflow.com / Admin@123 (Admin)');
    console.log('  - manager@teamflow.com / Manager@123 (Manager)');
    console.log('  - developer@teamflow.com / Developer@123 (Developer)');
    console.log('  - qa@teamflow.com / Qa@123 (QA)');
    console.log('\nProjects: 3');
    console.log('Tasks: 22');
    console.log('Comments: 7');
    console.log('Notifications: 7');
    console.log('Activities: 22');
    console.log('RCA Reports: 2');

    await mongoose.disconnect();
    console.log('\nDatabase seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedDatabase();

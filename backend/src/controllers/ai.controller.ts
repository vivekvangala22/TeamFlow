import { Request, Response } from 'express';
import { Task, Project, Activity, Comment, RCAReport } from '../models';
import { AuthRequest } from '../middleware/auth.middleware';
import OpenAI from 'openai';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ConversationHistory {
  [userId: string]: ChatMessage[];
}

const conversations: ConversationHistory = {};
const MAX_HISTORY = 10;

const getSystemContext = async (userId: string, projectId?: string): Promise<string> => {
  let context = `You are TeamFlow AI Assistant, an intelligent assistant for the TeamFlow project management platform.
You help users understand their projects, tasks, and provide insights.
Always be helpful, concise, and professional.
When showing data, format it clearly with bullet points or tables when appropriate.
Base your answers only on the provided context data.
If you don't have information about something, say so honestly.`;

  // Get user's projects
  const projects = await Project.find({
    $or: [{ owner: userId }, { members: userId }]
  }).populate('owner', 'name');

  if (projectId) {
    // Filter to specific project
    const project = projects.find(p => p._id.toString() === projectId);
    if (project) {
      const tasks = await Task.find({ project: project._id })
        .populate('assignee', 'name')
        .populate('reporter', 'name');

      const activities = await Activity.find({ project: project._id })
        .populate('user', 'name')
        .sort({ createdAt: -1 })
        .limit(20);

      const rcaReports = await RCAReport.find({ project: project._id });

      context += `\n\nCurrent Project Context:
Project: ${project.name}
Description: ${project.description}
Status: ${project.status}
Members: ${project.members?.length || 0}
Tasks: ${tasks.length}

Tasks in this project:
${tasks.map(t => `- ${t.title} (Status: ${t.status}, Priority: ${t.priority}, Assignee: ${(t.assignee as any)?.name || 'Unassigned'})`).join('\n')}

Recent Activities:
${activities.map(a => `- ${(a.user as any)?.name}: ${a.description}`).join('\n')}

RCA Reports: ${rcaReports.length} reports available.`;
    }
  } else {
    // General context across all projects
    const totalTasks = await Task.countDocuments({
      project: { $in: projects.map(p => p._id) }
    });

    const completedTasks = await Task.countDocuments({
      project: { $in: projects.map(p => p._id) },
      status: 'done'
    });

    const overdueTasks = await Task.find({
      project: { $in: projects.map(p => p._id) },
      status: { $ne: 'done' },
      dueDate: { $lt: new Date() }
    }).populate('project', 'name').populate('assignee', 'name');

    const recentActivities = await Activity.find({
      project: { $in: projects.map(p => p._id) }
    })
      .populate('user', 'name')
      .populate('project', 'name')
      .sort({ createdAt: -1 })
      .limit(10);

    context += `\n\nUser's Context:
Total Projects: ${projects.length}
Total Tasks: ${totalTasks}
Completed Tasks: ${completedTasks}
Pending Tasks: ${totalTasks - completedTasks}

Projects:
${projects.map(p => `- ${p.name} (${p.status})`).join('\n')}

Overdue Tasks:
${overdueTasks.map(t => `- ${t.title} in ${(t.project as any)?.name} (Due: ${t.dueDate?.toLocaleDateString()})`).join('\n') || 'None'}

Recent Activities:
${recentActivities.map(a => `- ${(a.user as any)?.name}: ${a.description} in ${(a.project as any)?.name}`).join('\n')}`;
  }

  return context;
};

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'sk-placeholder'
});

export const chat = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { message, projectId, sessionId } = req.body;

    if (!message) {
      res.status(400).json({ success: false, message: 'Message is required' });
      return;
    }

    const sessionKey = sessionId || req.userId!;
    const systemContext = await getSystemContext(req.userId!, projectId);

    if (!conversations[sessionKey]) {
      conversations[sessionKey] = [];
    }

    const history = conversations[sessionKey];

    // Add user message to history
    history.push({ role: 'user', content: message });

    // Keep only recent history
    if (history.length > MAX_HISTORY) {
      history.splice(0, history.length - MAX_HISTORY);
    }

    const messages: ChatMessage[] = [
      { role: 'system', content: systemContext },
      ...history
    ];

    // Check if API key is configured
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'sk-placeholder') {
      // Return a mock response for development
      const mockResponse = await generateMockResponse(message, projectId, req.userId!);
      history.push({ role: 'assistant', content: mockResponse });

      res.json({
        success: true,
        data: {
          message: mockResponse,
          sessionId: sessionKey
        }
      });
      return;
    }

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages,
      max_tokens: 1000,
      temperature: 0.7
    });

    const assistantMessage = completion.choices[0]?.message?.content || 'I apologize, I could not process your request.';

    // Add assistant message to history
    history.push({ role: 'assistant', content: assistantMessage });

    res.json({
      success: true,
      data: {
        message: assistantMessage,
        sessionId: sessionKey
      }
    });
  } catch (error) {
    console.error('AI Chat Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process your request'
    });
  }
};

const generateMockResponse = async (message: string, projectId: string | undefined, userId: string): Promise<string> => {
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes('overdue')) {
    const tasks = await Task.find({
      assignee: userId,
      status: { $ne: 'done' },
      dueDate: { $lt: new Date() }
    }).populate('project', 'name');

    if (tasks.length === 0) return 'You have no overdue tasks. Great job staying on top of things!';
    return `You have ${tasks.length} overdue task(s):\n${tasks.map(t => `- **${t.title}** in ${(t.project as any)?.name} (Due: ${t.dueDate?.toLocaleDateString()})`).join('\n')}`;
  }

  if (lowerMessage.includes('block') || lowerMessage.includes('stuck')) {
    const projects = await Project.find({
      $or: [{ owner: userId }, { members: userId }]
    });
    const tasks = await Task.find({
      project: { $in: projects.map(p => p._id) },
      dependencies: { $ne: [] }
    }).populate('dependencies');

    return 'Tasks with dependencies may be blocked. Check the task dependencies in your project board to identify and resolve blockers.';
  }

  if (lowerMessage.includes('today') || lowerMessage.includes('changed')) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const projects = await Project.find({
      $or: [{ owner: userId }, { members: userId }]
    });
    const activities = await Activity.find({
      project: { $in: projects.map(p => p._id) },
      createdAt: { $gte: today }
    }).populate('user', 'name').populate('task', 'title');

    if (activities.length === 0) return 'No activity recorded today yet.';
    return `Today's activity:\n${activities.slice(0, 5).map(a => `- ${(a.user as any)?.name}: ${a.description}`).join('\n')}`;
  }

  if (lowerMessage.includes('summarize') && projectId) {
    const project = await Project.findById(projectId);
    const tasks = await Task.find({ project: projectId });
    const completed = tasks.filter(t => t.status === 'done').length;

    return `**${project?.name}** Summary:\n- Total Tasks: ${tasks.length}\n- Completed: ${completed}\n- In Progress: ${tasks.filter(t => t.status === 'in_progress').length}\n- Todo: ${tasks.filter(t => t.status === 'todo').length}\n- Review: ${tasks.filter(t => t.status === 'review').length}`;
  }

  if (lowerMessage.includes('pending') || lowerMessage.includes('work')) {
    const projects = await Project.find({
      $or: [{ owner: userId }, { members: userId }]
    });
    const tasks = await Task.find({
      project: { $in: projects.map(p => p._id) },
      status: { $ne: 'done' }
    }).populate('project', 'name').sort({ dueDate: 1 }).limit(10);

    return `You have ${tasks.length} pending task(s):\n${tasks.map(t => `- **${t.title}** (${(t.project as any)?.name}) - Priority: ${t.priority}`).join('\n')}`;
  }

  return 'I can help you with:\n- Viewing overdue tasks\n- Summarizing projects\n- Checking blockers\n- Seeing recent activity\n- Reviewing pending work\n\nWhat would you like to know?';
};

export const getSuggestions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const suggestions = [
      "Show my overdue tasks",
      "Summarize my projects",
      "What are my blockers?",
      "What changed today?",
      "Summarize pending work",
      "Show high priority tasks",
      "What tasks are due this week?",
      "Who has the most tasks assigned?"
    ];

    res.json({
      success: true,
      data: suggestions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get suggestions'
    });
  }
};

export const clearHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const sessionKey = sessionId || req.userId!;

    delete conversations[sessionKey];

    res.json({
      success: true,
      message: 'Conversation history cleared'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to clear history'
    });
  }
};

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ChatRequest {
  message: string;
  context?: {
    projects?: any[];
    tasks?: any[];
    user?: any;
  };
  history?: { role: string; content: string }[];
}

// System prompt for the AI assistant
const SYSTEM_PROMPT = `You are TeamFlow AI, a helpful assistant for project management. You help users understand their projects, tasks, deadlines, and team progress.

Key capabilities:
- Summarize project status and progress
- Identify overdue tasks and deadlines
- Explain task priorities and assignments
- Provide insights on team workload
- Suggest improvements for project management

Be concise, helpful, and focused on productivity. Use markdown formatting for clarity.

When discussing:
- Projects: mention name, status, and key metrics
- Tasks: mention title, status, priority, due date, and assignee
- Deadlines: highlight urgency and suggest actions
- Team: be respectful and focus on work-related aspects`;

async function callOpenAI(messages: { role: string; content: string }[]): Promise<string> {
  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    throw new Error('OpenAI API key not configured');
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: Deno.env.get('OPENAI_MODEL') || 'gpt-4o-mini',
      messages,
      max_tokens: 1024,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || `OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || 'No response generated';
}

async function callAnthropic(messages: { role: string; content: string }[]): Promise<string> {
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    throw new Error('Anthropic API key not configured');
  }

  // Convert messages to Anthropic format
  const anthropicMessages = messages
    .filter(m => m.role !== 'system')
    .map(m => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    }));

  const systemMessage = messages.find(m => m.role === 'system')?.content || '';

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: Deno.env.get('ANTHROPIC_MODEL') || 'claude-3-haiku-20240307',
      max_tokens: 1024,
      system: systemMessage,
      messages: anthropicMessages,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || `Anthropic API error: ${response.status}`);
  }

  const data = await response.json();
  return data.content[0]?.text || 'No response generated';
}

async function callGroq(messages: { role: string; content: string }[]): Promise<string> {
  const apiKey = Deno.env.get('GROQ_API_KEY');
  if (!apiKey) {
    throw new Error('Groq API key not configured');
  }

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: Deno.env.get('GROQ_MODEL') || 'llama-3.1-8b-instant',
      messages,
      max_tokens: 1024,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || `Groq API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || 'No response generated';
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const { message, context, history = [] }: ChatRequest = await req.json();

    if (!message?.trim()) {
      return new Response(
        JSON.stringify({ error: 'Message is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build context string
    let contextStr = '';
    if (context) {
      if (context.projects?.length) {
        contextStr += `\n\nProjects:\n${context.projects.map(p =>
          `- ${p.name} (${p.status}): ${p.description || 'No description'}`
        ).join('\n')}`;
      }
      if (context.tasks?.length) {
        contextStr += `\n\nRecent Tasks:\n${context.tasks.slice(0, 10).map(t =>
          `- ${t.title} [${t.status}] (${t.priority}) - Due: ${t.dueDate || 'No date'}`
        ).join('\n')}`;
      }
      if (context.user) {
        contextStr += `\n\nCurrent User: ${context.user.name} (${context.user.role})`;
      }
    }

    // Build messages array
    const messages: { role: string; content: string }[] = [
      { role: 'system', content: SYSTEM_PROMPT + (contextStr ? `\n\nCurrent Context:${contextStr}` : '') },
      ...history.slice(-6), // Keep last 6 messages for context
      { role: 'user', content: message },
    ];

    // Determine which provider to use
    const provider = Deno.env.get('AI_PROVIDER') || 'openai';
    let response: string;

    switch (provider.toLowerCase()) {
      case 'anthropic':
      case 'claude':
        response = await callAnthropic(messages);
        break;
      case 'groq':
        response = await callGroq(messages);
        break;
      case 'openai':
      default:
        response = await callOpenAI(messages);
        break;
    }

    return new Response(
      JSON.stringify({ message: response, success: true }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error: any) {
    console.error('AI Chat Error:', error);

    // Return user-friendly error messages
    let errorMessage = 'An unexpected error occurred';
    if (error.message?.includes('API key not configured')) {
      errorMessage = 'AI service is not configured. Please contact your administrator.';
    } else if (error.message?.includes('rate limit')) {
      errorMessage = 'AI service is busy. Please try again in a moment.';
    } else if (error.message?.includes('API error')) {
      errorMessage = 'AI service is temporarily unavailable. Please try again.';
    }

    return new Response(
      JSON.stringify({
        error: errorMessage,
        success: false,
        details: Deno.env.get('DEBUG') === 'true' ? error.message : undefined
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

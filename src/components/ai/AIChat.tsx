import { useState, useEffect, useRef } from 'react';
import { X, Send, Bot, User, Copy, Check, Lightbulb, AlertCircle } from 'lucide-react';
import { useUIStore } from '../../stores/uiStore';
import { supabase } from '../../lib/supabase';
import { projectsApi } from '../../lib/projectsApi';
import { tasksApi } from '../../lib/tasksApi';
import { useAuthStore } from '../../stores/authStore';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'error';
  content: string;
}

const DEFAULT_SUGGESTIONS = [
  "What's my project status?",
  "Show overdue tasks",
  "Summarize my workload",
  "What should I focus on?",
];

export default function AIChat({ isOpen }: { isOpen: boolean }) {
  const { setAiChatOpen } = useUIStore();
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions] = useState<string[]>(DEFAULT_SUGGESTIONS);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  function scrollToBottom() {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  async function getContext() {
    try {
      const [projects, tasks] = await Promise.all([
        projectsApi.getAll(),
        tasksApi.getAll(),
      ]);

      return {
        projects: projects.slice(0, 5).map(p => ({
          name: p.name,
          status: p.status,
          description: p.description,
        })),
        tasks: tasks.slice(0, 10).map(t => ({
          title: t.title,
          status: t.status,
          priority: t.priority,
          dueDate: t.dueDate,
        })),
        user: user ? { name: user.name, role: user.role } : null,
      };
    } catch {
      return {};
    }
  }

  async function sendMessage(content: string) {
    if (!content.trim() || isLoading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: content.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Get context for better responses
      const context = await getContext();

      // Get history for context
      const history = messages.slice(-6).map(m => ({
        role: m.role === 'error' ? 'assistant' : m.role,
        content: m.content,
      }));

      // Call Edge Function
      const { data, error: fnError } = await supabase.functions.invoke('ai-chat', {
        body: {
          message: content.trim(),
          context,
          history,
        },
      });

      if (fnError) {
        throw new Error(fnError.message);
      }

      if (!data.success) {
        throw new Error(data.error || 'Failed to get response');
      }

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.message,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      console.error('AI Chat error:', err);
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        role: 'error',
        content: err.message || 'Failed to get a response. Please try again.',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  async function copyToClipboard(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  }

  function clearChat() {
    setMessages([]);
  }

  if (!isOpen) return null;

  return (
    <div className="fixed left-4 top-4 bottom-20 h-auto w-96 max-w-[calc(100vw-2rem)] bg-white border border-secondary-200 shadow-xl z-50 flex flex-col animate-slide-in-left rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-secondary-200 bg-gradient-to-r from-primary-50 to-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-md">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-semibold text-secondary-900">TeamFlow AI</h2>
            <p className="text-xs text-secondary-500">Ask about your projects</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              onClick={clearChat}
              className="p-2 rounded-lg hover:bg-secondary-100 text-secondary-500 transition-colors"
              title="Clear chat"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setAiChatOpen(false)}
            className="p-2 rounded-lg hover:bg-secondary-100 text-secondary-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 scrollbar-thin">
        {messages.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
              <Bot className="w-10 h-10 text-primary-600" />
            </div>
            <h3 className="text-lg font-semibold text-secondary-900 mb-2">
              TeamFlow AI Assistant
            </h3>
            <p className="text-sm text-secondary-600 mb-6">
              I can help you understand your projects and tasks.
            </p>

            {/* Suggestions */}
            <div className="space-y-3">
              <p className="text-xs text-secondary-500 flex items-center gap-1 justify-center">
                <Lightbulb className="w-3 h-3" />
                Try asking
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {suggestions.map((suggestion, i) => (
                  <button
                    key={i}
                    onClick={() => sendMessage(suggestion)}
                    className="px-3 py-2 text-xs bg-white border border-secondary-200 text-secondary-700 rounded-lg hover:bg-primary-50 hover:border-primary-200 hover:text-primary-700 transition-all shadow-sm"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 group ${
                  message.role === 'user' ? 'flex-row-reverse' : ''
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center ${
                    message.role === 'user'
                      ? 'bg-primary-100 text-primary-600'
                      : message.role === 'error'
                      ? 'bg-error-100 text-error-600'
                      : 'bg-gradient-to-br from-primary-500 to-primary-700 text-white'
                  }`}
                >
                  {message.role === 'user' ? (
                    <User className="w-4 h-4" />
                  ) : message.role === 'error' ? (
                    <AlertCircle className="w-4 h-4" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                </div>
                <div
                  className={`flex-1 max-w-[85%] p-3 rounded-xl ${
                    message.role === 'user'
                      ? 'bg-primary-600 text-white'
                      : message.role === 'error'
                      ? 'bg-error-50 border border-error-200 text-error-700'
                      : 'bg-secondary-50 border border-secondary-200'
                  }`}
                >
                  {message.role === 'assistant' ? (
                    <div className="text-sm prose prose-sm max-w-none dark:prose-invert">
                      <ReactMarkdown>{message.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  )}
                </div>
                {message.role === 'assistant' && (
                  <button
                    onClick={() => copyToClipboard(message.content, message.id)}
                    className="p-1.5 rounded-lg hover:bg-secondary-100 text-secondary-400 opacity-0 group-hover:opacity-100 transition-all self-start"
                    title="Copy to clipboard"
                  >
                    {copiedId === message.id ? (
                      <Check className="w-4 h-4 text-success-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="bg-secondary-50 border border-secondary-200 p-4 rounded-xl">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 border-t border-secondary-200 bg-secondary-50">
        <form onSubmit={handleSubmit} className="relative">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your projects..."
            rows={1}
            disabled={isLoading}
            className="input pr-12 min-h-[48px] max-h-32 resize-none bg-white border-secondary-300"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-primary-300 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        <p className="text-xs text-secondary-400 mt-2 text-center">
          AI responses are generated and may not be accurate
        </p>
      </div>
    </div>
  );
}

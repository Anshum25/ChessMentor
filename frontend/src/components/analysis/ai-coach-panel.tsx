'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Bot, Send, User } from 'lucide-react';
import { useAuthStore } from '@/store/auth';
import { CoachingMessage, coachingApi } from '@/lib/coaching-api';
import { Button } from '@/components/ui/button';


interface AiCoachPanelProps {
  gameId: string;
  currentMoveNumber?: number;
  autoTriggerOnMove?: boolean;
}

export function AiCoachPanel({ gameId, currentMoveNumber, autoTriggerOnMove = false }: AiCoachPanelProps) {
  const [messages, setMessages] = useState<CoachingMessage[]>([]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('intermediate');
  const [isLoading, setIsLoading] = useState(false);
  const { accessToken } = useAuthStore();
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const previousMoveNumber = useRef(currentMoveNumber);

  useEffect(() => {
    // Load initial history
    coachingApi.getHistory(gameId).then(setMessages).catch(console.error);
  }, [gameId]);

  useEffect(() => {
    // Auto scroll to bottom
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const fetchChatResponse = useCallback(async (messageText: string) => {
    if (isLoading) return;
    
    const userMsg: CoachingMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText,
      created_at: new Date().toISOString(),
      context_move_number: currentMoveNumber,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    const assistantMsgId = (Date.now() + 1).toString();
    setMessages((prev) => [
      ...prev,
      {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        created_at: new Date().toISOString(),
      },
    ]);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
      const response = await fetch(`${apiUrl}/api/v1/coaching/${gameId}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          message: messageText,
          mode,
          context_move_number: currentMoveNumber,
        }),
      });

      if (!response.body) throw new Error('No response body');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        const chunkValue = decoder.decode(value);
        
        // Split by SSE events
        const events = chunkValue.split('\n\n');
        for (const event of events) {
          if (event.startsWith('data: ')) {
            const dataStr = event.slice(6);
            if (dataStr === '[DONE]') {
              break;
            }
            try {
              const data = JSON.parse(dataStr);
              if (data.content) {
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantMsgId
                      ? { ...msg, content: msg.content + data.content }
                      : msg
                  )
                );
              }
            } catch (err) {
              console.error('Error parsing SSE data', err);
            }
          }
        }
      }
    } catch (error) {
      console.error('Chat error:', error);
    } finally {
      setIsLoading(false);
    }
  }, [accessToken, currentMoveNumber, gameId, isLoading, mode]);

  useEffect(() => {
    if (autoTriggerOnMove && currentMoveNumber && currentMoveNumber !== previousMoveNumber.current) {
      previousMoveNumber.current = currentMoveNumber;
      if (!isLoading) {
        // Trigger explanation automatically for the new move
        fetchChatResponse("Please explain the last move briefly and give a friendly hint for what I should do next.");
      }
    }
  }, [currentMoveNumber, autoTriggerOnMove, fetchChatResponse, isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const text = input;
    setInput('');
    await fetchChatResponse(text);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 rounded-lg border border-slate-800 overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/50">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-indigo-400" />
          <h3 className="font-semibold text-slate-200">AI Coach</h3>
        </div>
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          className="bg-slate-800 text-slate-300 text-sm rounded px-2 py-1 border-none focus:ring-1 focus:ring-indigo-500"
        >
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
          <option value="eli10">Explain Like I&apos;m 10</option>
        </select>
      </div>

      <div 
        ref={scrollRef}
        className="flex-1 p-4 overflow-y-auto flex flex-col gap-4"
      >
        {messages.length === 0 ? (
          <div className="text-center text-slate-500 mt-10">
            <Bot className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>Ask me anything about the game!</p>
          </div>
        ) : (
          messages
            .filter(msg => !(msg.role === 'user' && msg.content.includes("Please explain the last move")))
            .map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${
                msg.role === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  msg.role === 'user' ? 'bg-indigo-600' : 'bg-slate-700'
                }`}
              >
                {msg.role === 'user' ? (
                  <User className="w-4 h-4 text-white" />
                ) : (
                  <Bot className="w-4 h-4 text-indigo-300" />
                )}
              </div>
              <div
                className={`max-w-[80%] rounded-lg px-4 py-2 ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-tr-none'
                    : 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700'
                }`}
              >
                <div className="prose prose-invert prose-sm max-w-none">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {msg.content}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-800 bg-slate-950/50">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about this position..."
            className="flex-1 bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
            disabled={isLoading}
          />
          <Button type="submit" disabled={!input.trim() || isLoading} className="bg-indigo-600 hover:bg-indigo-700">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}

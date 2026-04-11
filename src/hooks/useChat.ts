import { useState, useRef, useCallback } from 'react';
import type { Message } from '../types';

function generateId(): string {
  return Math.random().toString(36).slice(2, 9);
}

interface UseChatReturn {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
  sendMessage: (content: string) => Promise<void>;
  stopStreaming: () => void;
  clearChat: () => void;
  clearError: () => void;
}

export function useChat(): UseChatReturn {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Keep a ref in sync with state so async callbacks always read
  // the latest message list without stale closures.
  const messagesRef = useRef<Message[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  function syncMessages(next: Message[]) {
    messagesRef.current = next;
    setMessages(next);
  }

  const sendMessage = useCallback(async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed || isLoading) return;

    setError(null);
    setIsLoading(true);

    // Optimistically add the user message and an empty assistant placeholder
    const userMsg: Message = {
      id: generateId(),
      role: 'user',
      content: trimmed,
      timestamp: new Date(),
    };
    const assistantMsg: Message = {
      id: generateId(),
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    };

    const updatedMessages = [...messagesRef.current, userMsg, assistantMsg];
    syncMessages(updatedMessages);

    // Build the payload: all messages up to (not including) the empty assistant placeholder
    const apiPayload = updatedMessages
      .slice(0, -1)
      .map(({ role, content }) => ({ role, content }));

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiPayload }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        // Try to parse a JSON error body, fall back to plain text
        let errorMessage = `Request failed with status ${response.status}`;
        if (response.status === 404) {
          errorMessage =
            'Chat API was not found at /api/chat. If you are running locally, start the app with `vercel dev` so Vercel Functions are available.';
        }
        try {
          const data = await response.json();
          if (data?.error) errorMessage = data.error;
        } catch {
          const text = await response.text().catch(() => '');
          if (text) errorMessage = text;
        }
        throw new Error(errorMessage);
      }

      if (!response.body) {
        throw new Error('No response body received from the server.');
      }

      // Read the stream chunk-by-chunk and append to the assistant message
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        accumulated += decoder.decode(value, { stream: true });

        // Use the functional form of setState so we always update from
        // the latest snapshot — avoids the stale-closure problem here.
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsg.id ? { ...m, content: accumulated } : m,
          ),
        );
      }

      // Keep the ref in sync with the final streamed content
      messagesRef.current = messagesRef.current.map((m) =>
        m.id === assistantMsg.id ? { ...m, content: accumulated } : m,
      );
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        // User stopped the stream intentionally — keep whatever arrived
        return;
      }

      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      setError(msg);

      // Remove the empty assistant placeholder on hard failure
      const withoutPlaceholder = messagesRef.current.filter(
        (m) => m.id !== assistantMsg.id,
      );
      syncMessages(withoutPlaceholder);
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  }, [isLoading]);

  const stopStreaming = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const clearChat = useCallback(() => {
    syncMessages([]);
    setError(null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return { messages, isLoading, error, sendMessage, stopStreaming, clearChat, clearError };
}

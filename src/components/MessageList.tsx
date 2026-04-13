import { memo, useEffect, useRef } from 'react';
import type { Message } from '../types';

// ── Typing indicator (animated dots while the first chunk hasn't arrived) ──
function TypingDots() {
  return (
    <div className="message assistant" aria-label="Claude is typing">
      <div className="bubble bubble--typing">
        <span className="dot" />
        <span className="dot" />
        <span className="dot" />
      </div>
    </div>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-state__icon" aria-hidden="true">
        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M8 12a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H28l-6 6-6-6H12a4 4 0 0 1-4-4V12z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="17" cy="22" r="2" fill="currentColor" />
          <circle cx="24" cy="22" r="2" fill="currentColor" />
          <circle cx="31" cy="22" r="2" fill="currentColor" />
        </svg>
      </div>
      <p className="empty-state__title">How can I help you today?</p>
      <p className="empty-state__hint">
        Type a message below to start a conversation with Claude.
      </p>
    </div>
  );
}

// ── Individual message ─────────────────────────────────────────────────────
function MessageBubbleBase({
  message,
  isStreaming,
}: {
  message: Message;
  isStreaming: boolean;
}) {
  // Show animated dots when we have an empty assistant placeholder mid-stream
  const showDots =
    message.role === 'assistant' && message.content === '' && isStreaming;

  return (
    <div className={`message message--${message.role}`}>
      <div
        className={`bubble${showDots ? ' bubble--typing' : ''}`}
        aria-live={message.role === 'assistant' ? 'polite' : undefined}
      >
        {showDots ? (
          <>
            <span className="dot" />
            <span className="dot" />
            <span className="dot" />
          </>
        ) : (
          <span className="bubble__text">{message.content}</span>
        )}
      </div>
    </div>
  );
}

const MessageBubble = memo(MessageBubbleBase);

// ── MessageList ────────────────────────────────────────────────────────────
interface Props {
  messages: Message[];
  isLoading: boolean;
}

function MessageListBase({ messages, isLoading }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the newest content
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return <EmptyState />;
  }

  // The last assistant message is the one currently streaming
  const lastMsg = messages.at(-1);
  const lastMsgIsStreamingPlaceholder =
    isLoading && lastMsg?.role === 'assistant' && lastMsg.content === '';

  return (
    <div className="message-list" role="log" aria-label="Chat messages">
      {messages.map((msg) => (
        <MessageBubble
          key={msg.id}
          message={msg}
          isStreaming={isLoading && msg.id === lastMsg?.id}
        />
      ))}

      {/* Show a standalone typing indicator only if the placeholder hasn't
          been added to the messages array yet (edge-case safety net) */}
      {isLoading && !lastMsgIsStreamingPlaceholder && lastMsg?.role === 'user' && (
        <TypingDots />
      )}

      <div ref={bottomRef} />
    </div>
  );
}

export const MessageList = memo(MessageListBase);

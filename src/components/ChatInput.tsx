import { memo, useState, useRef, type KeyboardEvent, type SyntheticEvent } from 'react';

interface Props {
  onSend: (message: string) => void;
  onStop: () => void;
  isLoading: boolean;
}

function ChatInputBase({ onSend, onStop, isLoading }: Props) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize the textarea up to ~200 px, then scroll
  function resize() {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }

  function submitMessage() {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setValue('');
    // Reset height after clearing
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }

  function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    submitMessage();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter submits; Shift+Enter inserts a newline
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  }

  const canSend = value.trim().length > 0 && !isLoading;

  return (
    <div className="chat-input-area">
      <form className="chat-input-form" onSubmit={handleSubmit}>
        <textarea
          ref={textareaRef}
          className="chat-input"
          value={value}
          rows={1}
          placeholder="Message Claude… (Shift+Enter for new line)"
          onChange={(e) => {
            setValue(e.target.value);
            resize();
          }}
          onKeyDown={handleKeyDown}
          aria-label="Message input"
          disabled={false} // always allow typing; submit is blocked when loading
        />

        {isLoading ? (
          <button
            type="button"
            className="input-btn input-btn--stop"
            onClick={onStop}
            aria-label="Stop generating"
            title="Stop generating"
          >
            {/* Square "stop" icon */}
            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <rect x="4" y="4" width="12" height="12" rx="2" />
            </svg>
          </button>
        ) : (
          <button
            type="submit"
            className="input-btn input-btn--send"
            disabled={!canSend}
            aria-label="Send message"
            title="Send message (Enter)"
          >
            {/* Up-arrow "send" icon */}
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path
                d="M10 17V3M4 9l6-6 6 6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </form>

      <p className="chat-input-hint">
        Claude can make mistakes. Verify important information.
      </p>
    </div>
  );
}

export const ChatInput = memo(ChatInputBase);

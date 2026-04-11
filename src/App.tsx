import { useChat } from './hooks/useChat';
import { MessageList } from './components/MessageList';
import { ChatInput } from './components/ChatInput';
import './App.css';

export default function App() {
  const {
    messages,
    isLoading,
    error,
    sendMessage,
    stopStreaming,
    clearChat,
    clearError,
  } = useChat();

  return (
    <div className="chat-app">
      {/* ── Header ── */}
      <header className="chat-header">
        <div className="chat-header__brand">
          <span className="chat-header__logo" aria-hidden="true">✦</span>
          <span className="chat-header__title">Claude Chat</span>
        </div>

        {messages.length > 0 && (
          <button
            className="chat-header__new-btn"
            onClick={clearChat}
            disabled={isLoading}
            title="Start a new conversation"
          >
            New chat
          </button>
        )}
      </header>

      {/* ── Error banner ── */}
      {error && (
        <div className="error-banner" role="alert">
          <span className="error-banner__text">⚠ {error}</span>
          <button
            className="error-banner__dismiss"
            onClick={clearError}
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Message list (scrollable) ── */}
      <main className="chat-main">
        <MessageList messages={messages} isLoading={isLoading} />
      </main>

      {/* ── Input bar (pinned to bottom) ── */}
      <ChatInput
        onSend={sendMessage}
        onStop={stopStreaming}
        isLoading={isLoading}
      />
    </div>
  );
}

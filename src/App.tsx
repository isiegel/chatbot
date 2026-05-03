import './App.css';
import { ChatInput } from './components/ChatInput';
import { MessageList } from './components/MessageList';
import { useChat } from './hooks/useChat';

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
          <span className="chat-header__logo" aria-hidden="true">
            ✦
          </span>
          <span className="chat-header__title">AI Assistant</span>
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

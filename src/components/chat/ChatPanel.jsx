import { useEffect, useRef, useState } from "react";
import { IoClose, IoRefresh, IoSend, IoSparkles } from "react-icons/io5";
import { COUNTER_THRESHOLD, MAX_CHAT_LENGTH, canSend } from "../../api/chatApi";

const GREETING = "Hi! I'm the ContactNexus assistant. Ask me anything.";

const Bubble = ({ role, children }) => (
  <div className={`flex ${role === "user" ? "justify-end" : "justify-start"}`}>
    <div
      className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap [overflow-wrap:anywhere] ${
        role === "user"
          ? "bg-blue-600 text-white rounded-br-sm"
          : "bg-white text-gray-800 border border-gray-200 rounded-bl-sm"
      }`}
    >
      {children}
    </div>
  </div>
);

const TypingDots = () => (
  <div className="flex justify-start" aria-label="Assistant is typing">
    <div className="flex gap-1 rounded-2xl rounded-bl-sm border border-gray-200 bg-white px-3 py-3">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="h-2 w-2 animate-bounce rounded-full bg-gray-400"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  </div>
);

/**
 * The floating assistant panel. Stateless about the conversation: ChatLauncher
 * owns the transcript so it survives the panel closing.
 */
const ChatPanel = ({ messages, pending, slow, onSend, onRetry, onClose }) => {
  const [text, setText] = useState("");
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    // scrollTop, not scrollIntoView: that would also scroll the page behind the panel.
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, pending, slow]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const length = text.trim().length;
  const sendable = !pending && canSend(text);

  const submit = () => {
    if (!sendable) return;
    onSend(text.trim());
    setText("");
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  // Phones: full screen above the z-50 navbar. sm+: a floating panel under the
  // navbar and under flowbite modals (z-50), so an open modal stays on top and a
  // click into the chat can't dismiss it. Height leaves room for the navbar.
  return (
    <div
      role="dialog"
      aria-label="AI Assistant"
      className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-white shadow-2xl sm:inset-auto sm:bottom-24 sm:right-6 sm:z-40 sm:h-[min(600px,calc(100vh-11rem))] sm:w-96 sm:rounded-2xl sm:border sm:border-gray-200"
    >
      <div className="flex items-center justify-between bg-gradient-to-r from-slate-900 via-blue-900 to-slate-800 px-4 py-3 text-white">
        <div className="flex items-center gap-2 font-semibold">
          <IoSparkles className="h-5 w-5 text-blue-300" />
          AI Assistant
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close AI assistant"
          className="rounded-full p-1 text-gray-200 transition-colors hover:bg-white/10 hover:text-white"
        >
          <IoClose className="h-5 w-5" />
        </button>
      </div>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-4">
        <Bubble role="assistant">{GREETING}</Bubble>
        {messages.map((m) => (
          <div key={m.id} className="space-y-1">
            <Bubble role={m.role}>{m.text}</Bubble>
            {m.error && (
              <div className="flex items-center justify-end gap-2 text-xs text-red-600">
                <span>{m.error}</span>
                <button
                  type="button"
                  onClick={() => onRetry(m.id)}
                  disabled={pending}
                  className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline disabled:opacity-50"
                >
                  <IoRefresh className="h-3.5 w-3.5" />
                  Retry
                </button>
              </div>
            )}
          </div>
        ))}
        {pending && <TypingDots />}
        {pending && slow && (
          <p className="text-xs text-gray-500">Waking up the assistant — the first reply can take a minute.</p>
        )}
      </div>

      <div className="border-t border-gray-200 bg-white p-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            placeholder="Type a message…"
            aria-label="Message"
            className="max-h-32 flex-1 resize-none rounded-xl border-gray-300 text-sm focus:border-blue-500 focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={submit}
            disabled={!sendable}
            aria-label="Send message"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:bg-gray-300"
          >
            <IoSend className="h-4 w-4" />
          </button>
        </div>
        {length > COUNTER_THRESHOLD && (
          <p className={`mt-1 text-right text-xs ${length > MAX_CHAT_LENGTH ? "text-red-600" : "text-gray-500"}`}>
            {length.toLocaleString()} / {MAX_CHAT_LENGTH.toLocaleString()}
          </p>
        )}
      </div>
    </div>
  );
};

export default ChatPanel;

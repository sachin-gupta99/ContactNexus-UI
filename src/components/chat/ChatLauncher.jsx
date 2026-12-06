import { useCallback, useReducer, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { IoChatbubbleEllipses, IoClose } from "react-icons/io5";
import { chatErrorMessage, sendChatMessage } from "../../api/chatApi";
import { useSlowHint } from "../../util/useSlowHint";
import ChatPanel from "./ChatPanel";
import { chatReducer, initialChatState } from "./chatState";

/**
 * Bottom-right launcher for the AI assistant. Owns the transcript, so closing
 * the panel keeps it; RootLayout mounts this keyed by user id, so signing out
 * (or reloading) clears it. Each message is sent on its own: the backend has
 * no conversation memory yet.
 */
const ChatLauncher = () => {
  const [open, setOpen] = useState(false);
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const slow = useSlowHint(state.pending, 3000);
  const { mutate } = useMutation({ mutationFn: sendChatMessage });

  const ask = (id, text) =>
    mutate(text, {
      onSuccess: (reply) => dispatch({ type: "reply", id: crypto.randomUUID(), text: reply }),
      onError: (error) => dispatch({ type: "fail", id, error: chatErrorMessage(error) }),
    });

  const onSend = (text) => {
    if (state.pending) return;
    const id = crypto.randomUUID();
    dispatch({ type: "send", id, text });
    ask(id, text);
  };

  const onRetry = (id) => {
    const message = state.messages.find((m) => m.id === id);
    if (state.pending || !message) return;
    dispatch({ type: "retry", id });
    ask(id, message.text);
  };

  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      {open && (
        <ChatPanel
          messages={state.messages}
          pending={state.pending}
          slow={slow}
          onSend={onSend}
          onRetry={onRetry}
          onClose={close}
        />
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close AI assistant" : "Open AI assistant"}
        aria-expanded={open}
        className={`fixed bottom-6 right-6 z-40 h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-blue-700 via-blue-900 to-slate-900 text-white shadow-xl transition-transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue-300 ${
          open ? "hidden sm:flex" : "flex"
        }`}
      >
        {open ? <IoClose className="h-6 w-6" /> : <IoChatbubbleEllipses className="h-6 w-6" />}
      </button>
    </>
  );
};

export default ChatLauncher;

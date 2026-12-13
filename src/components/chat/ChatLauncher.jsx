import { useCallback, useEffect, useReducer, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { IoChatbubbleEllipses, IoClose } from "react-icons/io5";
import { chatErrorMessage, clearChatHistory, fetchChatHistory, sendChatMessage } from "../../api/chatApi";
import { useSlowHint } from "../../util/useSlowHint";
import ChatPanel from "./ChatPanel";
import { chatReducer, initialChatState } from "./chatState";

/**
 * Bottom-right launcher for the AI assistant. Owns the transcript, so closing
 * the panel keeps it; RootLayout mounts this keyed by user id, so signing out
 * clears it. The AI service keeps the conversation, so the first open loads the
 * saved history (once per user; the cache is keyed by user id like contactKeys).
 */
const ChatLauncher = () => {
  const [open, setOpen] = useState(false);
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const slow = useSlowHint(state.pending, 3000);
  const { mutate } = useMutation({ mutationFn: sendChatMessage });

  const userId = useSelector((s) => s.user?.user?.id);
  const historyKey = ["chat", userId, "history"];
  const queryClient = useQueryClient();
  // staleTime Infinity: after the first load the transcript lives in the reducer.
  const history = useQuery({
    queryKey: historyKey,
    queryFn: fetchChatHistory,
    enabled: open,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  useEffect(() => {
    if (history.data) dispatch({ type: "history", messages: history.data });
  }, [history.data]);

  const clear = useMutation({
    mutationFn: clearChatHistory,
    onSuccess: () => {
      dispatch({ type: "cleared" });
      queryClient.setQueryData(historyKey, []);
    },
  });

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
          historyLoading={history.isLoading}
          historyFailed={history.isError}
          onReloadHistory={() => history.refetch()}
          onClear={() => clear.mutate()}
          clearing={clear.isPending}
          clearFailed={clear.isError}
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

// Chat transcript for the floating assistant. Messages:
//   { id, role: "user" | "assistant", text, error? }
// Only one reply can be pending at a time; send/retry while pending are ignored,
// which is what stops a held-down Enter from sending twice.
// "history" seeds the transcript with the saved conversation, but only while the
// user hasn't sent anything yet: a late history load must not reorder or
// duplicate turns they've just had.

export const initialChatState = { messages: [], pending: false };

const withoutError = (message) => {
  const copy = { ...message };
  delete copy.error;
  return copy;
};

export const chatReducer = (state, action) => {
  switch (action.type) {
    case "send":
      if (state.pending) return state;
      return {
        messages: [...state.messages, { id: action.id, role: "user", text: action.text }],
        pending: true,
      };
    case "reply":
      return {
        messages: [...state.messages, { id: action.id, role: "assistant", text: action.text }],
        pending: false,
      };
    case "fail":
      return {
        messages: state.messages.map((m) => (m.id === action.id ? { ...m, error: action.error } : m)),
        pending: false,
      };
    case "retry": {
      const message = state.messages.find((m) => m.id === action.id);
      if (state.pending || !message) return state;
      return {
        messages: [...state.messages.filter((m) => m.id !== action.id), withoutError(message)],
        pending: true,
      };
    }
    case "history":
      if (state.messages.length > 0) return state;
      return { ...state, messages: action.messages };
    case "cleared":
      if (state.pending) return state;
      return initialChatState;
    default:
      return state;
  }
};

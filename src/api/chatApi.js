import axiosInstance from "./axiosInstance";

// Same limit ContactNexus-AI enforces (ChatMessageRequest: 1-4,000 after trimming).
export const MAX_CHAT_LENGTH = 4000;
// The character counter only shows near the limit.
export const COUNTER_THRESHOLD = 3500;

// Two Render free-tier cold starts can stack (AI, then Service it verifies with).
const CHAT_TIMEOUT_MS = 120_000;

export const canSend = (text) => {
  const length = text.trim().length;
  return length > 0 && length <= MAX_CHAT_LENGTH;
};

// The AI service answers errors as { error: "<code>" }.
export const chatErrorMessage = (error) => {
  const status = error?.response?.status;
  const code = error?.response?.data?.error;
  if (!error?.response) {
    return "Couldn't reach the assistant. Check your connection and try again.";
  }
  if (status === 503 || code === "auth_unavailable" || code === "model_unavailable") {
    return "The assistant is unavailable right now. Try again in a moment.";
  }
  if (code === "invalid_request") {
    return "That message couldn't be sent. Keep it under 4,000 characters.";
  }
  return "Something went wrong. Try again.";
};

// /ai is proxied to ContactNexus-AI's /api (vite.config.js in dev, vercel.json in prod).
// Going through axiosInstance attaches the access token and reuses its 401 refresh.
export const sendChatMessage = async (message) => {
  const res = await axiosInstance.post(
    "/ai/v1/chat",
    { message: message.trim() },
    { timeout: CHAT_TIMEOUT_MS }
  );
  return res.data.reply;
};

// Saved turns ({ role, content, createdAt }, oldest first) as transcript messages.
export const toTranscript = (turns) =>
  (turns ?? []).map((turn, i) => ({ id: `history-${i}`, role: turn.role, text: turn.content }));

export const fetchChatHistory = async () => {
  const res = await axiosInstance.get("/ai/v1/chat/history", { timeout: CHAT_TIMEOUT_MS });
  return toTranscript(res.data.messages);
};

export const clearChatHistory = async () => {
  await axiosInstance.delete("/ai/v1/chat/history", { timeout: CHAT_TIMEOUT_MS });
};

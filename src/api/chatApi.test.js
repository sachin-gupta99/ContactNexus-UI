import { describe, expect, it } from "vitest";
import { canSend, chatErrorMessage } from "./chatApi";

describe("canSend", () => {
  it("rejects empty and whitespace-only messages", () => {
    expect(canSend("")).toBe(false);
    expect(canSend("   \n ")).toBe(false);
  });

  it("accepts a message once trimmed", () => {
    expect(canSend(" hi ")).toBe(true);
  });

  it("allows exactly 4,000 characters after trimming, not more", () => {
    expect(canSend("a".repeat(4000))).toBe(true);
    expect(canSend("a".repeat(4001))).toBe(false);
    expect(canSend("  " + "a".repeat(4000) + "  ")).toBe(true);
  });
});

describe("chatErrorMessage", () => {
  const http = (status, data) => ({ response: { status, data } });
  const UNAVAILABLE = "The assistant is unavailable right now. Try again in a moment.";
  const CONNECTION = "Couldn't reach the assistant. Check your connection and try again.";

  it("maps both 503 codes to the unavailable copy", () => {
    expect(chatErrorMessage(http(503, { error: "auth_unavailable" }))).toBe(UNAVAILABLE);
    expect(chatErrorMessage(http(503, { error: "model_unavailable" }))).toBe(UNAVAILABLE);
  });

  it("maps invalid_request to the length hint", () => {
    expect(chatErrorMessage(http(400, { error: "invalid_request" }))).toBe(
      "That message couldn't be sent. Keep it under 4,000 characters."
    );
  });

  it("maps network errors and timeouts to the connection copy", () => {
    expect(chatErrorMessage({ code: "ERR_NETWORK" })).toBe(CONNECTION);
    expect(chatErrorMessage({ code: "ECONNABORTED" })).toBe(CONNECTION);
  });

  it("falls back to a generic message", () => {
    expect(chatErrorMessage(http(500, {}))).toBe("Something went wrong. Try again.");
  });
});

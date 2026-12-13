import { describe, expect, it } from "vitest";
import { chatReducer, initialChatState } from "./chatState";

const send = (state, id, text) => chatReducer(state, { type: "send", id, text });

describe("chatReducer", () => {
  it("send appends the user message and marks a reply pending", () => {
    const s = send(initialChatState, "u1", "hi");
    expect(s.messages).toEqual([{ id: "u1", role: "user", text: "hi" }]);
    expect(s.pending).toBe(true);
  });

  it("ignores a second send while a reply is pending", () => {
    const s = send(initialChatState, "u1", "hi");
    expect(send(s, "u2", "again")).toBe(s);
  });

  it("reply appends the assistant message and clears pending", () => {
    const s = chatReducer(send(initialChatState, "u1", "hi"), { type: "reply", id: "a1", text: "hello" });
    expect(s.messages[1]).toEqual({ id: "a1", role: "assistant", text: "hello" });
    expect(s.pending).toBe(false);
  });

  it("fail marks only the matching message and clears pending", () => {
    let s = send(initialChatState, "u1", "one");
    s = chatReducer(s, { type: "reply", id: "a1", text: "ok" });
    s = send(s, "u2", "two");
    s = chatReducer(s, { type: "fail", id: "u2", error: "boom" });
    expect(s.messages.find((m) => m.id === "u1").error).toBeUndefined();
    expect(s.messages.find((m) => m.id === "u2").error).toBe("boom");
    expect(s.pending).toBe(false);
  });

  it("retry clears the error, moves the message last and marks pending", () => {
    let s = send(initialChatState, "u1", "one");
    s = chatReducer(s, { type: "fail", id: "u1", error: "boom" });
    s = send(s, "u2", "two");
    s = chatReducer(s, { type: "reply", id: "a2", text: "ok" });
    s = chatReducer(s, { type: "retry", id: "u1" });
    expect(s.messages.at(-1)).toEqual({ id: "u1", role: "user", text: "one" });
    expect(s.messages.map((m) => m.id)).toEqual(["u2", "a2", "u1"]);
    expect(s.pending).toBe(true);
  });

  it("ignores retry while a reply is pending", () => {
    let s = send(initialChatState, "u1", "one");
    s = chatReducer(s, { type: "fail", id: "u1", error: "boom" });
    s = send(s, "u2", "two");
    expect(chatReducer(s, { type: "retry", id: "u1" })).toBe(s);
  });
});

describe("chatReducer history", () => {
  const saved = [
    { id: "h0", role: "user", text: "who is Asha?" },
    { id: "h1", role: "assistant", text: "A contact." },
  ];

  it("history fills an empty transcript", () => {
    const s = chatReducer(initialChatState, { type: "history", messages: saved });
    expect(s.messages).toEqual(saved);
    expect(s.pending).toBe(false);
  });

  it("ignores history once the user has started chatting", () => {
    const s = send(initialChatState, "u1", "hi");
    expect(chatReducer(s, { type: "history", messages: saved })).toBe(s);
  });

  it("cleared empties the transcript", () => {
    let s = chatReducer(initialChatState, { type: "history", messages: saved });
    s = chatReducer(s, { type: "cleared" });
    expect(s).toEqual(initialChatState);
  });

  it("ignores cleared while a reply is pending", () => {
    const s = send(initialChatState, "u1", "hi");
    expect(chatReducer(s, { type: "cleared" })).toBe(s);
  });
});

"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

type Message = { id: number; role: "user" | "assistant"; text: string };

export default function Chat({ roomId, userName = "Guest" }: { roomId: string; userName?: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const bottomRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const socket = new WebSocket(`wss://chat.example.com/${roomId}`);
    socketRef.current = socket;
    socket.onmessage = (event: MessageEvent<string>) => {
      const message = JSON.parse(event.data) as Message;
      setMessages((prev) => [...prev, message]);
    };
    return () => {
      socket.close();
    };
  }, [roomId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = useCallback(async () => {
    const text = draft.trim();
    if (!text) return;
    setStatus("sending");
    try {
      const res = await fetch(`/api/rooms/${roomId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, userName }),
      });
      if (!res.ok) throw new Error("Could not send");
      setDraft("");
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }, [draft, roomId, userName]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  };

  if (messages.length === 0 && status === "idle") {
    return <p className="text-center">No messages yet, {userName}.</p>;
  }

  return (
    <section aria-label="Chat">
      <ul>
        {messages.map((m) => (
          <li key={m.id} className={m.role === "user" ? "text-right" : "text-left"}>
            <strong>{m.role === "user" ? userName : "Assistant"}</strong>: {m.text}
          </li>
        ))}
      </ul>
      <div ref={bottomRef} />
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Write a message"
      />
      <button onClick={() => { void send(); }} disabled={status === "sending"}>
        Send
      </button>
      {status === "error" && <p role="alert">Something went wrong.</p>}
    </section>
  );
}

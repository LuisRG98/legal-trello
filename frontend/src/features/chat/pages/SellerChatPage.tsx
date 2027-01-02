import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Send } from "lucide-react";
import api from "../../../lib/api";
import "./seller-chat.css";

interface Message {
  id: string;
  seller_id: string;
  author_id: string;
  author_name: string;
  author_role: string;
  content: string;
  created_at: string;
}

function timeLabel(value: string) {
  return new Date(value).toLocaleString("en-US", {
    month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export default function SellerChatPage() {
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const client = useQueryClient();
  const messages = useQuery({
    queryKey: ["seller-chat", "me"],
    queryFn: async () => (await api.get<Message[]>("/seller-chats/me/messages")).data,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  });
  const send = useMutation({
    mutationFn: async (content: string) =>
      (await api.post<Message>("/seller-chats/me/messages", { content })).data,
    onSuccess: async () => {
      setDraft("");
      await client.invalidateQueries({ queryKey: ["seller-chat", "me"] });
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.data?.length]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (content && !send.isPending) send.mutate(content);
  }

  return (
    <section className="seller-chat-page">
      <header className="seller-chat-page-heading">
        <div>
          <p className="seller-chat-eyebrow">SUPPORT</p>
          <h1>My conversation</h1>
          <p>Send a message to the management team about any of your cases.</p>
        </div>
      </header>
      <section className="seller-chat-window" aria-label="Private conversation with management">
        <header className="seller-chat-topbar">
          <div className="seller-chat-avatar"><MessageCircle size={20} /></div>
          <div><strong>Management team</strong><span>Private conversation · Only you, administrators and Intake staff</span></div>
          <span className="seller-chat-online">Team inbox</span>
        </header>
        <div className="seller-chat-history" aria-live="polite">
          {messages.isLoading && <p className="seller-chat-state">Loading conversation…</p>}
          {messages.isError && <p className="seller-chat-error">Unable to load messages. Refresh and try again.</p>}
          {!messages.isLoading && !messages.isError && !messages.data?.length && (
            <div className="seller-chat-empty"><MessageCircle size={34} /><strong>Start a conversation</strong><span>Ask a question or share an update about one of your cases.</span></div>
          )}
          {messages.data?.map((message) => {
            const own = message.author_role === "SALES";
            return <article key={message.id} className={own ? "seller-chat-message is-own" : "seller-chat-message"}>
              {!own && <span className="seller-chat-author">{message.author_name} · {message.author_role}</span>}
              <div className="seller-chat-bubble">{message.content}</div>
              <time>{timeLabel(message.created_at)}</time>
            </article>;
          })}
          <div ref={bottomRef} />
        </div>
        <form className="seller-chat-composer" onSubmit={submit}>
          <textarea value={draft} onChange={(event) => setDraft(event.target.value)} rows={2} maxLength={4000} placeholder="Write a message… Include the case number if relevant." aria-label="Write a message" />
          <button type="submit" disabled={!draft.trim() || send.isPending}><Send size={17} /> Send</button>
          {send.isError && <p role="alert" className="seller-chat-error">Message could not be sent.</p>}
        </form>
      </section>
    </section>
  );
}

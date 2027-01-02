import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Search, Send } from "lucide-react";
import api from "../../../lib/api";
import { useAuth } from "../../auth/hooks/useAuth";
import "./seller-chat.css";

interface Conversation {
  seller_id: string;
  seller_name: string;
  seller_nickname: string;
  last_message: string | null;
  last_message_at: string | null;
  unread_count: number;
}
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
  return new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function SellerChatsInboxPage() {
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const client = useQueryClient();
  const conversations = useQuery({
    queryKey: ["seller-chats", "inbox"],
    queryFn: async () => (await api.get<Conversation[]>("/seller-chats")).data,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  });
  const visible = (conversations.data ?? []).filter((item) =>
    item.seller_name.toLowerCase().includes(search.toLowerCase()) ||
    item.seller_nickname.toLowerCase().includes(search.toLowerCase())
  );
  const active = visible.find((item) => item.seller_id === selectedId) ??
    conversations.data?.find((item) => item.seller_id === selectedId) ?? null;
  const messages = useQuery({
    queryKey: ["seller-chats", selectedId, "messages"],
    queryFn: async () => (await api.get<Message[]>(`/seller-chats/${selectedId}/messages`)).data,
    enabled: Boolean(selectedId),
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  });
  const reply = useMutation({
    mutationFn: async (content: string) =>
      (await api.post<Message>(`/seller-chats/${selectedId}/messages`, { content })).data,
    onSuccess: async () => {
      setDraft("");
      await Promise.all([
        client.invalidateQueries({ queryKey: ["seller-chats", selectedId, "messages"] }),
        client.invalidateQueries({ queryKey: ["seller-chats", "inbox"] }),
      ]);
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.data?.length]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (content && selectedId && !reply.isPending) reply.mutate(content);
  }

  return (
    <section className="seller-chat-page">
      <header className="seller-chat-page-heading">
        <div><p className="seller-chat-eyebrow">TEAM WORKSPACE</p><h1>Seller chats</h1><p>Private conversations shared by administrators and Intake staff.</p></div>
        <div className="seller-chat-total">{conversations.data?.reduce((sum, item) => sum + item.unread_count, 0) ?? 0} unread</div>
      </header>
      <section className="seller-inbox">
        <aside className="seller-inbox-list">
          <div className="seller-inbox-list-head"><strong>Conversations</strong><span>{conversations.data?.length ?? 0}</span></div>
          <label className="seller-inbox-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search sellers" /></label>
          <div className="seller-inbox-items">
            {conversations.isLoading && <p className="seller-chat-state">Loading sellers…</p>}
            {visible.map((item) => <button type="button" key={item.seller_id} onClick={() => setSelectedId(item.seller_id)} className={selectedId === item.seller_id ? "seller-inbox-item is-active" : "seller-inbox-item"}>
              <span className="seller-inbox-avatar">{item.seller_name.slice(0, 1).toUpperCase()}</span>
              <span className="seller-inbox-item-body"><strong>{item.seller_name}</strong><small>{item.last_message ?? "No messages yet"}</small></span>
              <span className="seller-inbox-item-meta">{item.last_message_at && <time>{timeLabel(item.last_message_at)}</time>}{item.unread_count > 0 && <b>{item.unread_count}</b>}</span>
            </button>)}
            {!conversations.isLoading && visible.length === 0 && <p className="seller-chat-state">No sellers found.</p>}
          </div>
        </aside>
        <section className="seller-inbox-conversation">
          {!active ? <div className="seller-chat-empty"><MessageCircle size={36} /><strong>Select a conversation</strong><span>Choose a seller to view and reply to their messages.</span></div> : <>
            <header className="seller-chat-topbar"><div className="seller-chat-avatar">{active.seller_name.slice(0, 1).toUpperCase()}</div><div><strong>{active.seller_name}</strong><span>@{active.seller_nickname} · Private seller conversation</span></div></header>
            <div className="seller-chat-history" aria-live="polite">
              {messages.isLoading && <p className="seller-chat-state">Loading messages…</p>}
              {messages.data?.map((message) => <article key={message.id} className={message.author_id === user?.id ? "seller-chat-message is-own" : "seller-chat-message"}>
                <span className="seller-chat-author">{message.author_name} · {message.author_role}</span>
                <div className="seller-chat-bubble">{message.content}</div><time>{timeLabel(message.created_at)}</time>
              </article>)}
              {!messages.isLoading && !messages.data?.length && <div className="seller-chat-empty"><MessageCircle size={32} /><strong>No messages yet</strong><span>The seller has not started this conversation.</span></div>}
              <div ref={bottomRef} />
            </div>
            <form className="seller-chat-composer" onSubmit={submit}>
              <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} maxLength={4000} placeholder="Reply to this seller…" aria-label="Reply to seller" />
              <button type="submit" disabled={!draft.trim() || reply.isPending}><Send size={17} /> Send</button>
              {reply.isError && <p role="alert" className="seller-chat-error">Reply could not be sent.</p>}
            </form>
          </>}
        </section>
      </section>
    </section>
  );
}

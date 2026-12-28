import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { LucideIcon } from "lucide-react";
import { Hash, MessageCircle, Send, ShieldCheck } from "lucide-react";

import { useAuth } from "../../auth/hooks/useAuth";
import {
  useChatMessages,
  useSendChatMessage,
} from "../hooks/useChat";
import type { ChatRoom } from "../services/chatService";

import "./chat-workspace.css";


function roleLabel(role: string): string {
  switch (role) {
    case "ADMIN":
      return "Admin";
    case "MANAGER":
      return "Manager";
    case "SALES":
      return "Sales";
    default:
      return role;
  }
}

function formatTime(value: string): string {
  // English locale with explicit 24-hour clock keeps the previous
  // "HH:MM" display while dropping the Spanish (es-BO) locale.
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}


const ROOM_META: Record<ChatRoom, { label: string; description: string; icon: LucideIcon }> = {
  general: {
    label: "General",
    description: "Open conversation for the whole team.",
    icon: Hash,
  },
  management: {
    label: "Managers and admins",
    description: "Coordination space for managers and admins only.",
    icon: ShieldCheck,
  },
};

const ROOM_ORDER: ChatRoom[] = ["general", "management"];


export default function ChatPage() {
  const { user } = useAuth();
  const canAccessManagement =
    user?.role === "MANAGER" || user?.role === "ADMIN";

  const [selectedRoom, setSelectedRoom] = useState<ChatRoom>("general");
  const [draft, setDraft] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // The management control is role-gated below, so a user without access can
  // never select it. Deriving the active room from the role gate replaces the
  // previous state-correction effect (baseline set-state-in-effect lint
  // error) with the same observable behavior: restricted roles always
  // operate on "general".
  const room: ChatRoom = canAccessManagement ? selectedRoom : "general";

  const messagesQuery = useChatMessages(room);
  const sendMessage = useSendChatMessage();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messagesQuery.data]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sendMessage.isPending) {
      return;
    }

    sendMessage.mutate(
      { room, content },
      { onSuccess: () => setDraft("") },
    );
  }

  const messages = messagesQuery.data ?? [];
  const visibleRooms: ChatRoom[] = canAccessManagement
    ? ROOM_ORDER
    : ["general"];
  const activeRoomMeta = ROOM_META[room];
  const ActiveRoomIcon = activeRoomMeta.icon;

  return (
    <section className="chat mc-fade-in">
      <header className="chat-heading">
        <p className="chat-eyebrow">Workspace</p>
        <h1 className="chat-title">Chat</h1>
        <p className="chat-subtitle">
          Messages are hidden after 24 hours and then deleted automatically.
        </p>
      </header>

      <div className="chat-layout">
        <nav className="chat-rail" aria-label="Chat channels">
          <h2 className="chat-rail-title">Channels</h2>
          <ul className="chat-room-list">
            {visibleRooms.map((roomOption) => {
              const roomMeta = ROOM_META[roomOption];
              const RoomIcon = roomMeta.icon;
              const isActive = room === roomOption;
              return (
                <li key={roomOption}>
                  <button
                    type="button"
                    onClick={() => setSelectedRoom(roomOption)}
                    aria-pressed={isActive}
                    className={isActive ? "chat-room chat-room-active" : "chat-room"}
                  >
                    <span className="chat-room-icon" aria-hidden="true">
                      <RoomIcon size={18} />
                    </span>
                    <span className="chat-room-body">
                      <span className="chat-room-name">{roomMeta.label}</span>
                      <span className="chat-room-desc">{roomMeta.description}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <section
          className="chat-conversation"
          aria-label={`Conversation: ${activeRoomMeta.label}`}
        >
          <header className="chat-pane-head">
            <span className="chat-pane-icon" aria-hidden="true">
              <ActiveRoomIcon size={18} />
            </span>
            <div className="chat-pane-heading">
              <h2 className="chat-pane-title">{activeRoomMeta.label}</h2>
              <p className="chat-pane-desc">{activeRoomMeta.description}</p>
            </div>
          </header>

          <div
            className="chat-history"
            aria-live="polite"
            aria-label="Chat messages"
          >
            {messagesQuery.isLoading && (
              <div className="chat-skel-group" aria-label="Loading messages" role="status">
                {[0, 1, 2, 3].map((index) => (
                  <article
                    key={index}
                    className={index % 2 === 0 ? "chat-skel chat-skel-other" : "chat-skel chat-skel-own"}
                  >
                    <div className="chat-skel-bubble">
                      <div
                        className={`chat-skel-line mc-skeleton ${index % 2 === 0 ? "chat-skel-meta" : "chat-skel-meta chat-skel-meta-own"}`}
                      />
                      <div
                        className={`chat-skel-line mc-skeleton chat-skel-main ${index % 2 === 0 ? "" : "chat-skel-main-own"}`}
                      />
                      <div className="chat-skel-line mc-skeleton chat-skel-extra" />
                    </div>
                  </article>
                ))}
              </div>
            )}

            {messagesQuery.isError && (
              <p role="alert" className="chat-load-error">
                Could not load messages. Try refreshing the chat.
              </p>
            )}

            {!messagesQuery.isLoading && !messagesQuery.isError && messages.length === 0 && (
              <div className="chat-empty">
                <MessageCircle size={32} className="chat-empty-icon" aria-hidden="true" />
                <p className="chat-empty-title">No messages yet</p>
                <p className="chat-empty-note">Start the conversation.</p>
              </div>
            )}

            {messages.map((message) => {
              const isOwnMessage = message.author_id === user?.id;
              return (
                <article
                  key={message.id}
                  className={isOwnMessage ? "chat-msg chat-msg-own" : "chat-msg chat-msg-other"}
                >
                  <div className={isOwnMessage ? "chat-bubble chat-bubble-own" : "chat-bubble"}>
                    <div className="chat-msg-head">
                      <span className="chat-author">{message.author_name}</span>
                      <span className={isOwnMessage ? "chat-role-chip chat-role-chip-own" : "chat-role-chip"}>
                        {roleLabel(message.author_role)}
                      </span>
                      <time
                        dateTime={message.created_at}
                        className={isOwnMessage ? "chat-time chat-time-own" : "chat-time"}
                      >
                        {formatTime(message.created_at)}
                      </time>
                    </div>
                    <p className="chat-msg-content">
                      {message.content}
                    </p>
                  </div>
                </article>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="chat-composer">
            <label className="sr-only" htmlFor="chat-message">
              Write a message
            </label>
            <textarea
              id="chat-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={2000}
              rows={2}
              placeholder="Write a message…"
              className="chat-input"
            />
            <div className="chat-composer-bar">
              <span className="chat-composer-count">{draft.length} / 2000</span>
              <button
                type="submit"
                disabled={!draft.trim() || sendMessage.isPending}
                className="chat-send"
              >
                <Send size={16} aria-hidden="true" />
                <span className="chat-send-label">Send</span>
              </button>
            </div>
            {sendMessage.isError && (
              <p role="alert" className="chat-send-error">
                Could not send the message. Please try again.
              </p>
            )}
          </form>
        </section>
      </div>
    </section>
  );
}

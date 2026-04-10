"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { logout } from "@/lib/auth";
import AppBackground from "@/components/ui/AppBackground";
import { useEffect, useState, useRef } from "react";

const NAV_ITEMS = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
      </svg>
    ),
  },
  {
    name: "Chat",
    href: "/chat",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
  {
    name: "Alerts",
    href: "/alerts",
    badge: "3",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    ),
  },
  {
    name: "Settings",
    href: "/settings",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
];

const CHATS_META_KEY = "qm_chats_meta";

interface ChatMeta {
  id: string;
  title: string;
  createdAt: string;
}

function loadChatsMeta(): ChatMeta[] {
  try {
    const raw = localStorage.getItem(CHATS_META_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveChatsMeta(chats: ChatMeta[]) {
  try { localStorage.setItem(CHATS_META_KEY, JSON.stringify(chats)); } catch {}
}

// ── ChatItem component ────────────────────────────────────────────────────────
function ChatItem({ chat, active, onSelect, onDelete, onRename }: {
  chat: ChatMeta;
  active: boolean;
  onSelect: () => void;
  onDelete: (e: React.MouseEvent) => void;
  onRename: (title: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(chat.title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      setDraft(chat.title);
      setTimeout(() => inputRef.current?.select(), 0);
    }
  }, [editing, chat.title]);

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== chat.title) onRename(trimmed);
    setEditing(false);
  };

  return (
    <div
      onClick={() => !editing && onSelect()}
      className={`group flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition-all duration-150 ${
        active
          ? "bg-blue-500/15 border border-blue-500/20 text-white"
          : "text-neutral-500 hover:bg-white/5 hover:text-white border border-transparent"
      }`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 opacity-50">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        {editing ? (
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") setEditing(false);
              e.stopPropagation();
            }}
            onClick={(e) => e.stopPropagation()}
            className="text-xs bg-white/10 border border-white/20 rounded px-1.5 py-0.5 text-white outline-none w-full"
          />
        ) : (
          <span className="text-xs truncate">{chat.title}</span>
        )}
      </div>

      {!editing && (
        <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 ml-1 shrink-0 transition-all">
          <button
            onClick={(e) => { e.stopPropagation(); setEditing(true); }}
            className="text-neutral-600 hover:text-blue-400 transition-colors"
            title="Rename"
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button
            onClick={onDelete}
            className="text-neutral-600 hover:text-red-400 transition-colors"
            title="Delete"
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      )}
    </div>
  );
}

// ── MainLayout ────────────────────────────────────────────────────────────────
export default function MainLayout({ children }: { children: React.ReactNode }) {
  const router   = useRouter();
  const pathname = usePathname();
  const isChat   = pathname.startsWith("/chat");

  const [chatsMeta, setChatsMeta] = useState<ChatMeta[]>([]);
  const [activeChatId, setActiveChatId] = useState<string>("");

  useEffect(() => {
    if (!isChat) return;
    const meta = loadChatsMeta();
    setChatsMeta(meta);
    const params = new URLSearchParams(window.location.search);
    const cid = params.get("cid");
    if (cid) setActiveChatId(cid);
    else if (meta.length > 0) setActiveChatId(meta[meta.length - 1].id);
  }, [isChat]);

  useEffect(() => {
    const handler = () => {
      setChatsMeta(loadChatsMeta());
      const params = new URLSearchParams(window.location.search);
      const cid = params.get("cid");
      if (cid) setActiveChatId(cid);
    };
    window.addEventListener("qm_chats_updated", handler);
    return () => window.removeEventListener("qm_chats_updated", handler);
  }, []);

  const handleNewChat = () => {
    const id = "chat_" + Date.now();
    const meta: ChatMeta = { id, title: "New Chat", createdAt: new Date().toISOString() };
    const updated = [...loadChatsMeta(), meta];
    saveChatsMeta(updated);
    setChatsMeta(updated);
    setActiveChatId(id);
    router.push(`/chat?cid=${id}`);
  };

  const handleDeleteChat = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = loadChatsMeta().filter((c) => c.id !== id);
    saveChatsMeta(updated);
    localStorage.removeItem(`qm_chat_${id}`);
    setChatsMeta(updated);
    if (activeChatId === id) {
      if (updated.length > 0) {
        const last = updated[updated.length - 1];
        setActiveChatId(last.id);
        router.push(`/chat?cid=${last.id}`);
      } else {
        handleNewChat();
      }
    }
  };

  const handleRenameChat = (id: string, newTitle: string) => {
    const meta = loadChatsMeta();
    const idx = meta.findIndex((c) => c.id === id);
    if (idx !== -1) {
      meta[idx].title = newTitle.slice(0, 40);
      saveChatsMeta(meta);
      setChatsMeta([...meta]);
      window.dispatchEvent(new Event("qm_chats_updated"));
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const pageTitle = NAV_ITEMS.find((i) => pathname.startsWith(i.href))?.name ?? "Dashboard";

  return (
    <div className="h-screen bg-neutral-950 p-4 overflow-hidden">
      <AppBackground />
      <div className="flex h-full rounded-3xl overflow-hidden border border-white/10 bg-white/5 backdrop-blur-xl shadow-[0_20px_80px_rgba(0,0,0,0.6)]">

        {/* ── Sidebar ── */}
        <aside className="w-56 hidden md:flex flex-col bg-white/[0.03] border-r border-white/10">

          {/* Logo */}
          <div className="flex items-center gap-2.5 px-5 py-5 border-b border-white/10">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center text-sm bg-blue-500/20 border border-blue-500/30 text-blue-400">✦</div>
            <span className="text-sm font-semibold text-white tracking-tight">QueryMind</span>
          </div>

          {isChat ? (
            <div className="flex flex-col flex-1 min-h-0">
              <div className="px-3 pt-3 pb-2">
                <button
                  onClick={handleNewChat}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-white bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 hover:border-blue-400/50 transition-all duration-200"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  New Chat
                </button>
              </div>

              <p className="text-[10px] font-semibold tracking-[0.15em] uppercase text-neutral-600 px-4 mb-1">History</p>

              <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
                {chatsMeta.length === 0 && (
                  <p className="text-xs text-neutral-700 px-3 py-2">No chats yet</p>
                )}
                {[...chatsMeta].reverse().map((chat) => (
                  <ChatItem
                    key={chat.id}
                    chat={chat}
                    active={activeChatId === chat.id}
                    onSelect={() => { setActiveChatId(chat.id); router.push(`/chat?cid=${chat.id}`); }}
                    onDelete={(e) => handleDeleteChat(chat.id, e)}
                    onRename={(newTitle) => handleRenameChat(chat.id, newTitle)}
                  />
                ))}
              </div>

              <div className="px-3 py-3 border-t border-white/10 space-y-0.5">
                <Link href="/dashboard" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-neutral-600 hover:text-white hover:bg-white/5 transition-all">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
                  Back to Dashboard
                </Link>
                <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-neutral-600 hover:text-red-400 hover:bg-red-500/10 transition-all">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                  Logout
                </button>
              </div>
            </div>
          ) : (
            <>
              <nav className="flex-1 px-3 py-4 space-y-0.5">
                <p className="text-[10px] font-semibold tracking-[0.15em] uppercase text-neutral-600 px-3 mb-3">Menu</p>
                {NAV_ITEMS.map((item) => {
                  const active = pathname.startsWith(item.href);
                  return (
                    <Link key={item.name} href={item.href} className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${active ? "bg-blue-500/15 text-white border border-blue-500/20" : "text-neutral-500 hover:text-white hover:bg-white/5 border border-transparent"}`}>
                      <div className="flex items-center gap-3">
                        <span className={`transition-colors duration-200 ${active ? "text-blue-400" : "text-neutral-600 group-hover:text-neutral-400"}`}>{item.icon}</span>
                        {item.name}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {item.badge && <span className={`text-[10px] font-bold rounded-full px-1.5 py-0.5 min-w-[18px] text-center ${active ? "bg-blue-500/30 text-blue-300" : "bg-white/10 text-neutral-400"}`}>{item.badge}</span>}
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />}
                      </div>
                    </Link>
                  );
                })}
              </nav>
              <div className="px-3 py-4 border-t border-white/10">
                <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-neutral-500 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all duration-200">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                  Logout
                </button>
              </div>
            </>
          )}
        </aside>

        {/* ── Main content ── */}
        <div className="flex flex-col flex-1 min-w-0">
          {!isChat && (
            <header className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/[0.02] backdrop-blur-md shadow-[0_0_20px_rgba(59,130,246,0.05)]">
              <h2 className="text-sm font-semibold text-white tracking-tight">{pageTitle}</h2>
              <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
                Live
              </span>
            </header>
          )}
          <main className="flex-1 overflow-y-auto">{children}</main>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import ChartRenderer from "@/components/ChartRenderer";
import ParticleBG from "@/components/common/particle-bg";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const CHATS_META_KEY = "qm_chats_meta";

interface ChatMeta { id: string; title: string; createdAt: string; }

function loadChatsMeta(): ChatMeta[] {
  try { return JSON.parse(localStorage.getItem(CHATS_META_KEY) || "[]"); } catch { return []; }
}
function saveChatsMeta(chats: ChatMeta[]) {
  try { localStorage.setItem(CHATS_META_KEY, JSON.stringify(chats)); } catch {}
}
function loadMessages(chatId: string): any[] {
  try { return JSON.parse(localStorage.getItem(`qm_chat_${chatId}`) || "[]"); } catch { return []; }
}
function saveMessages(chatId: string, messages: any[]) {
  try { localStorage.setItem(`qm_chat_${chatId}`, JSON.stringify(messages.slice(-60))); } catch {}
}
function updateChatTitle(chatId: string, title: string) {
  const meta = loadChatsMeta();
  const idx = meta.findIndex((c) => c.id === chatId);
  if (idx !== -1 && meta[idx].title === "New Chat") {
    meta[idx].title = title.slice(0, 40);
    saveChatsMeta(meta);
    window.dispatchEvent(new Event("qm_chats_updated"));
  }
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-full text-neutral-500">Loading...</div>}>
      <ChatPageInner />
    </Suspense>
  );
}

function ChatPageInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [chatId, setChatId] = useState<string>("");
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const redirectingRef = useRef(false);

  // Initialise or switch chat based on ?cid= param
  useEffect(() => {
    const cid = searchParams.get("cid");

    if (cid) {
      redirectingRef.current = false;
      setChatId(cid);
      setMessages(loadMessages(cid));
    } else if (!redirectingRef.current) {
      redirectingRef.current = true;
      const meta = loadChatsMeta();
      if (meta.length > 0) {
        router.replace(`/chat?cid=${meta[meta.length - 1].id}`);
      } else {
        const id = "chat_" + Date.now();
        saveChatsMeta([{ id, title: "New Chat", createdAt: new Date().toISOString() }]);
        window.dispatchEvent(new Event("qm_chats_updated"));
        router.replace(`/chat?cid=${id}`);
      }
    }
  }, [searchParams]);

  // Pre-fill from alerts "Investigate" button
  useEffect(() => {
    const q = searchParams.get("q");
    if (q) setInput(decodeURIComponent(q));
  }, [searchParams]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [chatId]);

  const handleSend = useCallback(async () => {
    if (!input.trim() || loading || !chatId) return;

    const question = input.trim();
    const userMsg = { role: "user", content: question };
    const updated = [...messages, userMsg];
    setMessages(updated);
    saveMessages(chatId, updated);
    // Set chat title from first message
    updateChatTitle(chatId, question);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, session_id: chatId }),
      });

      const dataRes = await res.json();

      let chart = null;
      if (dataRes.rows?.length > 0) {
        try {
          const vizRes = await fetch("/api/visualize", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              selections: [{ table: "_result", columns: Object.keys(dataRes.rows[0]) }],
              rows: dataRes.rows,
            }),
          });
          chart = await vizRes.json();
          chart.rows = dataRes.rows;
        } catch {}
      }

      const botMsg = {
        role: "assistant",
        data: {
          insight:    dataRes.insight || dataRes.note || "",
          sql:        dataRes.sql || "",
          reasoning:  dataRes.reasoning || "",
          data:       dataRes.rows || [],
          confidence: dataRes.confidence || "LOW",
          note:       dataRes.note || "",
          chart,
        },
      };

      const final = [...updated, botMsg];
      setMessages(final);
      saveMessages(chatId, final);

    } catch {
      const errMsg = {
        role: "assistant",
        data: {
          insight: "⚠️ Could not connect to backend. Make sure it's running on port 8000.",
          sql: "", reasoning: "", data: [], confidence: "LOW", note: "", chart: null,
        },
      };
      const final = [...updated, errMsg];
      setMessages(final);
      saveMessages(chatId, final);
    }

    setLoading(false);
  }, [input, loading, chatId, messages]);

  return (
    <div className="flex flex-col h-full relative">
      <div className="opacity-30">
        <ParticleBG />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-3 mt-20">
            <p className="text-white font-medium">Ask anything about your business</p>
            <p className="text-xs text-neutral-600 max-w-xs">
              Try: "Top 5 brands by GMV this month" · "Return rate by category" · "Revenue by city last quarter"
            </p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i}>
            {msg.role === "user" ? (
              <div className="flex justify-end">
                <div className="bg-blue-600/20 border border-blue-500/30 text-white px-4 py-2.5 rounded-2xl max-w-lg text-sm leading-relaxed">
                  {msg.content}
                </div>
              </div>
            ) : (
              <ResponseCard data={msg.data} />
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-1.5 text-neutral-600 text-sm pl-1">
            {[0, 0.15, 0.3].map((d, i) => (
              <span key={i} className="w-1.5 h-1.5 rounded-full bg-neutral-600 animate-bounce" style={{ animationDelay: `${d}s` }} />
            ))}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-white/10 p-4 flex gap-2 bg-neutral-900/50 backdrop-blur-md">
        <Input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a business question..."
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
          className="bg-neutral-800 border-neutral-700 text-sm"
        />
        <Button
          onClick={handleSend}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-500 text-white shrink-0 px-5"
        >
          {loading ? (
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin inline-block" />
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          )}
        </Button>
      </div>
    </div>
  );
}


function ResponseCard({ data }: any) {
  const [tab, setTab] = useState("insight");

  const hasSQL    = !!data.sql;
  const hasData   = Array.isArray(data.data);
  const hasChart  = !!data.chart;
  const hasReason = !!data.reasoning;

  const tabs = [
    "insight",
    ...(hasSQL    ? ["sql"]       : []),
    ...(hasReason ? ["reasoning"] : []),
    ...(hasSQL    ? ["data"]      : []),
    ...(hasChart  ? ["chart"]     : []),
  ];

  const confidenceColor =
    data.confidence === "HIGH"   ? "text-emerald-400" :
    data.confidence === "MEDIUM" ? "text-amber-400"   : "text-red-400";

  return (
    <div className="max-w-2xl">
      <Card className="bg-white/5 border-white/10 backdrop-blur-md">
        <CardContent className="p-4">

          {/* Tabs */}
          <div className="flex gap-4 mb-3 border-b border-white/10 pb-2">
            {tabs.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`text-xs capitalize pb-1 transition-colors ${
                  tab === t
                    ? "text-white border-b-2 border-blue-400 -mb-[9px]"
                    : "text-neutral-500 hover:text-neutral-300"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="text-sm text-neutral-300 min-h-[50px]">

            {tab === "insight" && (
              <p className="leading-relaxed whitespace-pre-wrap">
                {data.insight || "No insight available."}
              </p>
            )}

            {tab === "sql" && (
              <div className="relative">
                <pre className="bg-black/60 p-3 rounded-lg overflow-x-auto text-green-400 text-xs leading-relaxed">
                  {data.sql}
                </pre>
                <button
                  onClick={() => navigator.clipboard.writeText(data.sql)}
                  className="absolute top-2 right-2 text-[10px] text-neutral-500 hover:text-white bg-white/5 px-2 py-0.5 rounded transition-colors"
                >
                  copy
                </button>
              </div>
            )}

            {tab === "reasoning" && (
              <p className="leading-relaxed text-neutral-400">{data.reasoning}</p>
            )}

            {tab === "data" && (
              data.data?.length > 0 ? (
                <div className="overflow-x-auto rounded-lg border border-white/10">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/5">
                        {Object.keys(data.data[0]).map((k) => (
                          <th key={k} className="px-3 py-2 text-left text-neutral-500 font-medium whitespace-nowrap">{k}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.data.slice(0, 20).map((row: any, i: number) => (
                        <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                          {Object.values(row).map((v: any, j: number) => (
                            <td key={j} className="px-3 py-2 text-neutral-300 whitespace-nowrap">{String(v ?? "—")}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {data.data.length > 20 && (
                    <p className="text-xs text-neutral-600 px-3 py-2">Showing 20 of {data.data.length} rows</p>
                  )}
                </div>
              ) : (
                <p className="text-neutral-500 text-xs">No rows returned — the query ran but matched no records. Try a broader date range or different filters.</p>
              )
            )}

            {tab === "chart" && (
              <ChartRenderer data={data.chart?.rows} recommendation={data.chart?.recommendation} />
            )}
          </div>

          {/* Footer */}
          <div className="mt-3 flex items-center gap-3">
            <span className={`text-xs font-medium ${confidenceColor}`}>
              {data.confidence} confidence
            </span>
            {data.note && data.note !== data.insight && (
              <span className="text-xs text-neutral-600 italic truncate">{data.note}</span>
            )}
          </div>

        </CardContent>
      </Card>
    </div>
  );
}

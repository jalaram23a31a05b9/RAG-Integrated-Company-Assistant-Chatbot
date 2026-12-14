import { useState, useRef, useEffect } from "react";
import {
  RotateCcw,
  X,
  Send,
  ThumbsUp,
  ThumbsDown,
  Check,
  FileText,
} from "lucide-react";
import type { Rule } from "./common";
import type { Citation, Lang, Product } from "../server/types";
import { Spark, api, Dialog, ErrorLine, go, image } from "./common";
type Reply = {
  turn: string;
  lang: Lang;
  text: string;
  sources: Citation[];
  mode: string;
  support: boolean;
};
type Entry = {
  question: string;
  product?: Product;
  reply?: Reply;
  error?: string;
  rating?: boolean;
};
function Feedback({
  entry,
  change,
}: {
  entry: Entry;
  change: (v: boolean) => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function send(v: boolean) {
    setBusy(true);
    setError("");
    try {
      await api("feedback", { turn: entry.reply?.turn, helpful: v });
      change(v);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="feedback">
      {[true, false].map((v) => (
        <button
          key={String(v)}
          aria-pressed={entry.rating === v}
          aria-label={v ? "Helpful" : "Unhelpful"}
          disabled={busy}
          onClick={() => send(v)}
        >
          {v ? <ThumbsUp size={15} /> : <ThumbsDown size={15} />}
        </button>
      ))}
      {entry.rating !== undefined && (
        <span>
          <Check size={13} /> Saved
        </span>
      )}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
export function Chat({
  policies,
  shown,
  close,
  item,
  forget,
}: {
  policies: Rule[];
  shown: boolean;
  close: () => void;
  item?: Product;
  forget: () => void;
}) {
  const [removed, setRemoved] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]),
    [query, setQuery] = useState(""),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [showAll, setShowAll] = useState(false);
  const list = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (shown) {
      list.current?.scrollTo(0, list.current.scrollHeight);
      if (innerWidth > 650) input.current?.focus();
    }
  }, [entries, busy, shown, item]);

  const has = (id: string) => policies.some((p) => p.id === id);
  const suggestions = (
    item
      ? [
          "Tell me about this item",
          has("SHIP-01") && "How much is shipping?",
          has("WAR-01") && "What does the warranty cover?",
        ]
      : [
          has("RET-01") && "Can I return my bag?",
          has("SHIP-01") && "How much is shipping?",
          has("REF-01") && "Refund enni rojullo vasthundi?",
          has("REF-01") && "నా రిఫండ్ ఎప్పుడు వస్తుంది?",
          ...policies
            .filter((p) => p.id.startsWith("POL-"))
            .map((p) => p.question),
          "Which bags do you sell?",
        ]
  )
    .filter((s, i, all): s is string => !!s && all.indexOf(s) === i)
    .slice(0, 4);
  async function send(question: string, idx?: number) {
    if (busy || !question.trim()) return;
    const product = idx === undefined ? item : entries[idx]?.product;
    const pos = idx ?? entries.length;
    const base = { question: question.trim(), product };
    const set = (e: Entry) => setEntries((v) => [...v.slice(0, pos), e]);
    set(base);
    setBusy(true);
    setErr("");
    setQuery("");
    setShowAll(false);
    try {
      const reply = await api<Reply>("chat", {
        message: base.question,
        product: product?.id ?? (removed ? null : undefined),
      });
      setRemoved(false);
      set({ ...base, reply });
    } catch (e: any) {
      set({ ...base, error: e.message });
    } finally {
      setBusy(false);
    }
  }
  async function clear() {
    setBusy(true);
    setErr("");
    try {
      await api("chat/new", {});
      setEntries([]);
      setQuery("");
      forget();
      setShowAll(false);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!shown) return null;

  return (
    <Dialog title="Tara" klass="chat" hide={close}>
      <header className="chatbar">
        <div className="spark">
          <Spark size={27} />
        </div>
        <div>
          <h2>Tara</h2>
          <small>Vennora assistant</small>
        </div>
        <button
          disabled={busy}
          title="New chat"
          aria-label="New chat"
          onClick={clear}
        >
          <RotateCcw size={17} /> New chat
        </button>
        <button className="icon" aria-label="Close chat" onClick={close}>
          <X />
        </button>
      </header>
      <div
        ref={list}
        className="conversation"
        role="log"
        aria-label="Chat messages"
        aria-live="polite"
      >
        <div className="hello">
          <h3>Hi, I’m Tara.</h3>
          <p>Ask me about a pack or a policy. I’ll show you the source.</p>
          <small>English · తెలుగు · Romanized Telugu</small>
        </div>
        {entries.map((e, i) => (
          <div key={i} className="turn">
            <div className="question">{e.question}</div>
            {e.error && (
              <ErrorLine
                msg={e.error}
                retry={
                  i === entries.length - 1
                    ? () => send(e.question, i)
                    : undefined
                }
              />
            )}
            {e.reply && (
              <>
                <div className="reply">
                  <span
                    className={
                      "mode " + (e.reply.mode === "Workers AI" ? "ai" : "")
                    }
                  >
                    <Spark size={15} /> {e.reply.mode}
                  </span>
                  <p
                    lang={
                      e.reply.lang === "te"
                        ? "te"
                        : e.reply.lang === "rom"
                          ? "te-Latn"
                          : "en"
                    }
                  >
                    {e.reply.text}
                  </p>
                  {e.reply.sources.map((src) => (
                    <div key={src.id} className="source">
                      <a href={src.href} onClick={() => close()}>
                        <FileText size={14} />
                        {src.label}
                        {src.version ? " · v" + src.version : ""}
                      </a>
                      {e.reply!.mode !== "Workers AI" &&
                        src.excerpt !== e.reply!.text && (
                          <details>
                            <summary>Approved excerpt</summary>
                            <p>{src.excerpt}</p>
                          </details>
                        )}
                    </div>
                  ))}
                  {e.reply.support && (
                    <button
                      className="supportlink"
                      onClick={() => {
                        close();
                        go("/contact");
                      }}
                    >
                      {e.reply.lang === "te"
                        ? "డెమో సహాయ ఫారమ్"
                        : e.reply.lang === "rom"
                          ? "Demo support form"
                          : "Open demo support form"}
                    </button>
                  )}
                </div>
                {i >= entries.length - 10 && (
                  <Feedback
                    entry={e}
                    change={(rating) =>
                      setEntries((v) =>
                        v.map((a, j) => (j === i ? { ...a, rating } : a)),
                      )
                    }
                  />
                )}
              </>
            )}
          </div>
        ))}
        {busy && (
          <p role="status" className="loading">
            Checking approved records…
          </p>
        )}
        {err && <ErrorLine msg={err} retry={clear} />}
        {!busy &&
          (entries.length === 0 ||
            showAll ||
            (item && item.id !== entries.at(-1)?.product?.id)) && (
            <div className="suggestions">
              {suggestions.map((s) => (
                <button key={s} onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}
        {!busy && entries.length > 0 && !showAll && (
          <button className="suggestMore" onClick={() => setShowAll(true)}>
            Suggested questions
          </button>
        )}
      </div>
      <div className="composer">
        {item && (
          <div className="itemtag">
            <img src={image(item)} alt="" />
            {item.name} · {item.kind}
            <button
              onClick={() => {
                setRemoved(true);
                forget();
              }}
              className="icon"
              aria-label="Remove product context"
            >
              <X size={16} />
            </button>
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(query);
          }}
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={600}
            ref={input}
            aria-label="Ask Tara"
            placeholder="Ask Tara a question…"
            autoComplete="off"
          />
          <button
            disabled={busy || !query.trim()}
            className="icon"
            aria-label="Send message"
          >
            <Send size={19} />
          </button>
        </form>
        <small>Demo only. Leave out personal and payment details.</small>
      </div>
    </Dialog>
  );
}

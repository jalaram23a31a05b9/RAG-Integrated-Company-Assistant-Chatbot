import { useState, useEffect } from "react";
import {
  CheckCircle2,
  TicketCheck,
  Sparkles,
  ChevronDown,
  BookOpen,
  MessagesSquare,
} from "lucide-react";
import { api, ErrorLine } from "./common";
import type { Rule } from "./common";
import type { Ticket } from "../server/types";
export function Contact({ policy, ask }: { policy?: Rule; ask: () => void }) {
  const [draft, setDraft] = useState(false),
    [summary, setSummary] = useState(""),
    [tickets, setTickets] = useState<Ticket[]>([]),
    [ref, setRef] = useState(""),
    [error, setError] = useState(""),
    [sentError, setSentError] = useState(""),
    [saving, setSaving] = useState(false),
    [loading, setLoading] = useState(false);
  async function check() {
    setLoading(true);
    setError("");
    try {
      setTickets(await api<Ticket[]>("tickets"));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    check();
  }, []);
  async function submit() {
    setSaving(true);
    setSentError("");
    try {
      const t = await api<Ticket>("tickets", { summary, confirmed: true });
      setRef(t.ref);
      setSummary("");
      setDraft(false);
      setTickets((list) => [t, ...list]);
    } catch (e: any) {
      setSentError(e.message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="split support">
      <div>
        <span className="kicker">Contact</span>
        <h1>Demo support</h1>
        {policy && (
          <>
            <p>{policy.body}</p>
            <a href={"/policies#" + policy.id} className="inline">
              {policy.title} · {policy.id}
            </a>
          </>
        )}
        <p>Need help with a product or policy?</p>
        <button className="btn outline" onClick={ask}>
          <Sparkles size={18} /> Ask Tara
        </button>
      </div>
      <div>
        <section className="panel">
          <TicketCheck size={26} />
          <h2>Demo support form</h2>
          <p>
            Use a fictional issue only. Please leave out names, contact details,
            photos, passwords and payment information. No email is sent.
          </p>
          {ref && (
            <div className="success" role="status">
              <CheckCircle2 size={18} /> Demo ticket {ref} created.
            </div>
          )}
          {draft ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <label>
                Issue summary
                <textarea
                  required
                  minLength={5}
                  maxLength={240}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="For example, my new bag arrived damaged."
                  autoFocus
                />
              </label>
              <small>
                Review your summary before confirming. It will be stored in the
                demo database.
              </small>
              {sentError && <ErrorLine msg={sentError} />}
              <div className="row">
                <button
                  className="btn primary"
                  disabled={saving || summary.trim().length < 5}
                >
                  {saving ? "Submitting…" : "Confirm submission"}
                </button>
                <button
                  disabled={saving}
                  type="button"
                  className="textlink"
                  onClick={() => {
                    setDraft(false);
                    setSummary("");
                    setSentError("");
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <button
              className="btn primary"
              onClick={() => {
                setDraft(true);
                setRef("");
              }}
            >
              Create demo ticket
            </button>
          )}
        </section>
        <section className="panel">
          <div className="spread">
            <h3>This session’s tickets</h3>
            <button disabled={loading} className="textlink" onClick={check}>
              Refresh
            </button>
          </div>
          {error ? (
            <ErrorLine msg={error} retry={check} />
          ) : loading ? (
            <p role="status">Checking status…</p>
          ) : tickets.length ? (
            tickets.map((t) => (
              <div className="ticket" key={t.ref}>
                <b>{t.ref}</b>
                <span>{t.status}</span>
                <p>{t.summary}</p>
              </div>
            ))
          ) : (
            <p>No demo tickets in this browser session.</p>
          )}
        </section>
      </div>
    </div>
  );
}
export function Policies({ policies, url }: { policies: Rule[]; url: string }) {
  const [lang, setLang] = useState<"body" | "te" | "rom">("body"),
    [archive, setArchive] = useState<Rule | null>(null),
    [error, setError] = useState("");
  const u = new URL(url),
    id = u.hash.slice(1),
    version = Number(u.searchParams.get("version")),
    active = policies.find((p) => p.id === id);
  useEffect(() => {
    let live = true;
    setArchive(null);
    setError("");
    if (active && version > 0 && version !== active.version)
      api<Rule>("policies/" + active.id + "/" + version)
        .then((r) => {
          if (live) setArchive(r);
        })
        .catch((e) => {
          if (live) setError(e.message);
        });
    return () => {
      live = false;
    };
  }, [id, version, active?.version]);
  useEffect(() => {
    if (id && active)
      requestAnimationFrame(() => {
        const el = document.getElementById(active.id);
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ block: "start" });
      });
  }, [id, archive, active?.version, url]);
  return (
    <>
      <div className="spread intro">
        <div>
          <span className="kicker">Customer guide</span>
          <h1>Policies</h1>
          <a href="/admin" className="inline">
            Manage policies
          </a>
        </div>
        <label>
          Read in{" "}
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as typeof lang)}
          >
            <option value="body">English</option>
            <option value="te">తెలుగు</option>
            <option value="rom">Romanized Telugu</option>
          </select>
        </label>
      </div>
      {error && <ErrorLine msg={error} retry={() => location.reload()} />}
      {id && !active && (
        <p role="status">This policy is no longer available.</p>
      )}
      {!policies.length && <p>No policies are published right now.</p>}
      <div className="policyLayout">
        <nav aria-label="Policy sections">
          {policies.map((p) => (
            <a
              key={p.id}
              className={id === p.id ? "selected" : ""}
              href={"/policies#" + p.id}
            >
              {p.title}
            </a>
          ))}
        </nav>
        <div>
          {policies.map((p) => {
            const r = archive?.id === p.id ? archive : p;
            return (
              <section
                className={"rule " + (id === p.id ? "target" : "")}
                tabIndex={-1}
                key={p.id}
                id={p.id}
              >
                {r !== p && (
                  <p>
                    Earlier publication.{" "}
                    <a className="inline" href={"/policies#" + p.id}>
                      Read current v{p.version}
                    </a>
                  </p>
                )}
                <div className="meta">
                  {r.id} · v{r.version} · Effective{" "}
                  {new Date(r.effective + "T00:00:00+05:30").toLocaleDateString(
                    "en-IN",
                    {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "Asia/Kolkata",
                    },
                  )}
                </div>
                <h2>{r.title}</h2>
                <p
                  lang={
                    lang === "body" ? "en" : lang === "te" ? "te" : "te-Latn"
                  }
                >
                  {r[lang]}
                </p>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
export function Help({ policies, ask }: { policies: Rule[]; ask: () => void }) {
  const [query, setQuery] = useState("");
  const list = policies.filter((p) =>
    (p.body + p.title + p.question + p.id + p.te + p.rom)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="split">
      <div>
        <span className="kicker">Help Centre</span>
        <h1>How can we help?</h1>
        <p>
          Find a quick answer or ask Tara in English, Telugu or Romanized
          Telugu.
        </p>
        <button className="btn primary" onClick={ask}>
          <Sparkles size={19} /> Ask Tara
        </button>
        <div className="seealso">
          <a href="/policies">
            <BookOpen size={20} /> Read the policies
          </a>
          <a href="/contact">
            <MessagesSquare size={20} /> Demo support form
          </a>
        </div>
      </div>
      <div className="faq">
        <label>
          Search frequently asked questions
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a topic or policy ID"
          />
        </label>
        {list.map((p) => (
          <details key={p.id}>
            <summary>
              {p.question}
              <ChevronDown size={20} />
            </summary>
            <p>{p.body}</p>
            <a
              className="inline"
              href={"/policies?version=" + p.version + "#" + p.id}
            >
              {p.title} · {p.id} · v{p.version}
            </a>
          </details>
        ))}
        {!policies.length ? (
          <p>No policies are published right now.</p>
        ) : (
          !list.length && (
            <p>
              No matching answers.{" "}
              <button className="textlink" onClick={() => setQuery("")}>
                Show all questions
              </button>
            </p>
          )
        )}
      </div>
    </div>
  );
}

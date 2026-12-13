import { useEffect, useState } from "react";
import { api, ErrorLine } from "./common";
import type { Ticket, Policy } from "../server/types";
export default function Admin({ refresh }: { refresh: () => void }) {
  const [secret, setSecret] = useState(""),
    [error, setError] = useState(""),
    [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<Policy[]>([]),
    [tickets, setTickets] = useState<Ticket[]>([]),
    [id, setId] = useState("RET-01"),
    [draft, setDraft] = useState<Policy | null>(null),
    [dirty, setDirty] = useState(false);
  const active = rows.find((p) => p.id === id && p.state === "published"),
    saved = rows.find((p) => p.id === id && p.state === "draft");
  useEffect(() => {
    setDraft(structuredClone(saved || active || null));
    setDirty(false);
  }, [id, rows]);
  async function load() {
    const data = await api<Policy[]>("admin/policies");
    setRows(data);
    setTickets(await api("admin/tickets"));
  }
  useEffect(() => {
    load().catch(() => {});
  }, []);
  async function act(fn: () => Promise<void>, message = "") {
    setBusy(true);
    setMsg("");
    setError("");
    try {
      await fn();
      setMsg(message);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function update(next: Policy) {
    setDraft(next);
    setDirty(true);
    setMsg("");
  }
  if (!rows.length)
    return (
      <div className="panel login">
        <h1>Admin sign-in</h1>
        <p>Restricted to the demo administrator.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act(async () => {
              await api("admin/login", { secret });
              setSecret("");
              await load();
            });
          }}
        >
          <label>
            Admin passphrase
            <input
              type="password"
              required
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error && <ErrorLine msg={error} />}
          <button className="btn primary" disabled={busy}>
            Sign in
          </button>
        </form>
      </div>
    );
  return (
    <>
      <div className="spread">
        <h1>Administration</h1>
        <button
          className="textlink"
          onClick={() =>
            act(async () => {
              await api("admin/logout", {});
              setRows([]);
              setTickets([]);
              setDraft(null);
            })
          }
        >
          Sign out
        </button>
      </div>
      <div className="adminGrid">
        <section className="panel">
          <h2>Policy versions</h2>
          <label>
            Record
            <select
              value={id}
              onChange={(e) => {
                setId(e.target.value);
                setMsg("");
                setError("");
              }}
            >
              {Array.from(new Set(rows.map((r) => r.id))).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          {draft && active && (
            <>
              <p>
                Published v{active.version}{" "}
                {saved ? " · Private draft v" + saved.version : ""}
              </p>
              <label>
                Title
                <input
                  value={draft.title}
                  onChange={(e) => update({ ...draft, title: e.target.value })}
                />
              </label>
              {Object.entries(draft.conditions).map(([k, v]) =>
                typeof v === "number" ? (
                  <label key={k}>
                    {k}
                    <input
                      type="number"
                      value={v}
                      onChange={(e) =>
                        update({
                          ...draft,
                          conditions: {
                            ...draft.conditions,
                            [k]: +e.target.value,
                          },
                        })
                      }
                    />
                  </label>
                ) : (
                  <p className="meta" key={k}>
                    {k} · {String(v)}
                  </p>
                ),
              )}
              <p>
                Keep the variables in braces and all fixed numbers. Check the
                wording in every language before publishing.
              </p>
              {Object.entries(draft.wording).map(([key, variants]) => (
                <details key={key}>
                  <summary>Edit {key}</summary>
                  {(["en", "te", "rom"] as const).map((k) => (
                    <label key={k}>
                      {k === "en"
                        ? "English"
                        : k === "te"
                          ? "తెలుగు"
                          : "Romanized Telugu"}
                      <textarea
                        value={variants[k]}
                        onChange={(e) =>
                          update({
                            ...draft,
                            wording: {
                              ...draft.wording,
                              [key]: { ...variants, [k]: e.target.value },
                            },
                          })
                        }
                      />
                    </label>
                  ))}
                </details>
              ))}
              <div className="row">
                <button
                  className="btn outline"
                  disabled={busy || !dirty}
                  onClick={() =>
                    act(async () => {
                      await api("admin/draft", {
                        ...draft,
                        version: active.version,
                      });
                      await load();
                    }, "Private draft saved.")
                  }
                >
                  Save draft
                </button>
                <button
                  className="btn primary"
                  disabled={busy || dirty || !saved}
                  onClick={() =>
                    act(async () => {
                      await api("admin/publish", {
                        id,
                        version: saved!.version,
                      });
                      await load();
                      refresh();
                    }, "Published. The site and Tara now read this version.")
                  }
                >
                  Publish {saved ? "v" + saved.version : "draft"}
                </button>
              </div>
            </>
          )}
          {error && <ErrorLine msg={error} />}
          <p role="status">{msg}</p>
        </section>
        <section className="panel">
          <div className="spread">
            <h2>Demo tickets</h2>
            <button
              className="textlink"
              onClick={() =>
                act(async () => setTickets(await api("admin/tickets")))
              }
            >
              Refresh
            </button>
          </div>
          {!tickets.length && <p>No demo tickets yet.</p>}
          {tickets.map((t) => (
            <div className="ticket" key={t.ref}>
              <b>{t.ref}</b>
              <p>{t.summary}</p>
              <label>
                Status
                <select
                  disabled={busy}
                  value={t.status}
                  onChange={(e) => {
                    const status = e.target.value;
                    act(async () => {
                      await api("admin/tickets", { ref: t.ref, status });
                      setTickets(await api("admin/tickets"));
                    }, "Status updated.");
                  }}
                >
                  {["Open", "In review", "Resolved"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, RotateCcw, CheckCircle2 } from "lucide-react";
import { api, Dialog, ErrorLine } from "./common";
import type { Ticket, Policy, Lang } from "../server/types";

type RecordRow = Policy & { revision: number; deleted_at: string | null };
function blank(): RecordRow {
  const empty = { en: "", te: "", rom: "" };
  return {
    id: "",
    version: 0,
    revision: 0,
    deleted_at: null,
    state: "draft",
    effective: "",
    title: "",
    keywords: "",
    conditions: {},
    wording: { question: { ...empty }, body: { ...empty } },
  };
}
const fields: Record<string, string> = {
  start: "Opening hour (IST, 24-hour clock)",
  end: "Closing hour (IST, 24-hour clock)",
  fee: "Shipping fee (₹)",
  minimum: "Free shipping from (₹)",
  minDays: "Minimum business days",
  maxDays: "Maximum business days",
  days: "Return window in days",
  hours: "Reporting window in hours",
  months: "Warranty in months",
};
const labels = { en: "English", te: "తెలుగు", rom: "Romanized Telugu" };

function PolicyFields({
  draft,
  update,
}: {
  draft: RecordRow;
  update: (p: RecordRow) => void;
}) {
  const custom = !draft.id || draft.id.startsWith("POL-");
  function wording(key: string, lang: Lang, label: string) {
    const line = draft.wording[key];
    const props = {
      value: line[lang],
      maxLength: custom && key === "question" ? 160 : 520,
      required: custom && key === "body" && lang === "en",
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) =>
        update({
          ...draft,
          wording: {
            ...draft.wording,
            [key]: { ...line, [lang]: e.target.value },
          },
        }),
    };
    return (
      <label key={key + "-" + lang}>
        {label}
        {custom && key === "question" ? (
          <input
            {...props}
            placeholder="What do customers ask about this policy?"
          />
        ) : (
          <textarea {...props} rows={key === "body" ? 4 : 2} />
        )}
      </label>
    );
  }
  return (
    <>
      <label>
        Policy title
        <input
          required
          maxLength={65}
          value={draft.title}
          placeholder="e.g. Gift wrapping"
          onChange={(e) => update({ ...draft, title: e.target.value })}
        />
      </label>
      {custom ? (
        <>
          {wording("body", "en", "Policy text in English")}
          {wording("question", "en", "FAQ question (optional)")}
          <label>
            Search terms for Tara (optional)
            <input
              value={draft.keywords}
              maxLength={500}
              placeholder="gift wrap, gift packaging, గిఫ్ట్ ప్యాకింగ్"
              onChange={(e) => update({ ...draft, keywords: e.target.value })}
            />
          </label>
          <p>
            Separate phrases with commas. Tara also matches the title and FAQ
            question.
          </p>
          <details>
            <summary>Telugu translations (optional)</summary>
            <p>Leave a translation blank to use the English text.</p>
            {wording("body", "te", labels.te)}
            {wording("body", "rom", labels.rom)}
          </details>
        </>
      ) : (
        <>
          <div className="policyNumbers">
            {Object.entries(draft.conditions).map(
              ([key, v]) =>
                typeof v === "number" && (
                  <label key={key}>
                    {fields[key] || key}
                    <input
                      required
                      type="number"
                      step={1}
                      min={["start", "fee"].includes(key) ? 0 : 1}
                      max={
                        key === "start"
                          ? 23
                          : key === "end"
                            ? 24
                            : ["fee", "minimum"].includes(key)
                              ? 100000
                              : 730
                      }
                      value={Number.isNaN(v) ? "" : v}
                      onChange={(e) =>
                        update({
                          ...draft,
                          conditions: {
                            ...draft.conditions,
                            [key]: e.target.valueAsNumber,
                          },
                        })
                      }
                    />
                  </label>
                ),
            )}
          </div>
          <p>
            Change the numbers above. Keep the variables in braces and fixed
            numbers in each translation.
          </p>
          {wording("body", "en", "Policy text in English")}
          <details>
            <summary>Telugu translations</summary>
            {wording("body", "te", labels.te)}
            {wording("body", "rom", labels.rom)}
          </details>
          {Object.keys(draft.wording)
            .filter((k) => k !== "body")
            .map((k) => (
              <details key={k}>
                <summary>
                  {k === "question" ? "FAQ question" : "Tara reply · " + k}
                </summary>
                {(["en", "te", "rom"] as const).map((lang) =>
                  wording(k, lang, labels[lang]),
                )}
              </details>
            ))}
        </>
      )}
    </>
  );
}

export default function Admin({ refresh }: { refresh: () => void }) {
  const [secret, setSecret] = useState(""),
    [error, setError] = useState(""),
    [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false),
    [checking, setChecking] = useState(true);
  const [rows, setRows] = useState<RecordRow[] | null>(null),
    [tickets, setTickets] = useState<Ticket[]>([]),
    [draft, setDraft] = useState<RecordRow | null>(null),
    [dirty, setDirty] = useState(false),
    [confirm, setConfirm] = useState<RecordRow | null>(null);
  const signedOut = "Administrator sign-in required.";
  function reset() {
    setDraft(null);
    setConfirm(null);
    setRows(null);
    setTickets([]);
  }
  async function load() {
    const [data, list] = await Promise.all([
      api<RecordRow[]>("admin/policies"),
      api<Ticket[]>("admin/tickets"),
    ]);
    setRows(data);
    setTickets(list);
  }
  useEffect(() => {
    load()
      .catch((e) => {
        if (e.message !== signedOut) setError(e.message);
      })
      .finally(() => setChecking(false));
  }, []);
  function clear() {
    setMsg("");
    setError("");
  }
  async function act(fn: () => Promise<void>, message = "") {
    if (busy) return;
    setBusy(true);
    clear();
    try {
      await fn();
      setMsg(message);
    } catch (e: any) {
      if (e.message === signedOut) reset();
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function edit(row: RecordRow) {
    clear();
    setDraft({ ...row, keywords: row.keywords.replaceAll("|", ",") });
    setDirty(!row.id);
  }
  function close() {
    if (busy) return;
    setDraft(null);
    setConfirm(null);
    clear();
  }
  function save(row: RecordRow) {
    const publish = row.id && !dirty && row.state === "draft";
    if (publish) {
      act(async () => {
        await api("admin/publish", {
          id: row.id,
          version: row.version,
          revision: row.revision,
        });
        setDraft(null);
        refresh();
        await load();
      }, row.title + " published. The website and Tara now use this version.");
    } else if (dirty) {
      act(async () => {
        const saved = await api(row.id ? "admin/draft" : "admin/create", row);
        const next = { ...row, ...saved, title: row.title.trim() };
        setDraft(next);
        setDirty(false);
        const data = await api<RecordRow[]>("admin/policies");
        setRows(data);
        const exact = data.find(
          (p) =>
            p.id === saved.id &&
            p.revision === saved.revision &&
            p.version === saved.version,
        );
        if (!exact) throw Error("The draft changed. Reload before publishing.");
        setDraft({ ...exact, keywords: exact.keywords.replaceAll("|", ",") });
      }, "Private draft saved. Select Publish to make it public.");
    }
  }
  function changeVisibility(row: RecordRow) {
    const restore = !!row.deleted_at;
    act(
      async () => {
        await api(restore ? "admin/restore" : "admin/delete", {
          id: row.id,
          version: row.version,
          revision: row.revision,
          confirmed: true,
        });
        setConfirm(null);
        refresh();
        await load();
      },
      restore
        ? row.title + " restored."
        : row.title + " deleted. You can restore it under Deleted policies.",
    );
  }
  if (checking) return <p role="status">Checking admin access…</p>;
  if (!rows)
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

  const latest = [...new Set(rows.map((r) => r.id))].map(
    (id) => rows.find((r) => r.id === id)!,
  );
  const current = latest
    .filter((r) => !r.deleted_at)
    .sort(
      (a, b) =>
        Number(b.state === "draft") - Number(a.state === "draft") ||
        a.title.localeCompare(b.title),
    );
  const deleted = latest.filter((r) => r.deleted_at);
  const published = (row: RecordRow) =>
    rows.find((r) => r.id === row.id && r.state === "published");
  const notice = (
    <>
      {error && <ErrorLine msg={error} />}
      {msg && (
        <div className="success" role="status">
          <CheckCircle2 size={18} />
          {msg}
        </div>
      )}
    </>
  );
  const canPublish = draft?.id && draft.state === "draft" && !dirty;
  return (
    <>
      <div className="spread adminTitle">
        <h1>Administration</h1>
        <button
          className="textlink"
          disabled={busy}
          onClick={() =>
            act(async () => {
              await api("admin/logout", {});
              reset();
            })
          }
        >
          Sign out
        </button>
      </div>
      {!draft && !confirm && notice}
      <div className="adminGrid">
        <section className="panel policyList">
          <div className="spread">
            <h2>Company policies</h2>
            <button
              className="btn primary"
              disabled={busy}
              onClick={() => edit(blank())}
            >
              <Plus size={18} />
              Add policy
            </button>
          </div>
          <p>
            Only published policies appear on the website and in Tara’s answers.
          </p>
          {!current.length && (
            <p>No active policies. Add a policy or restore a deleted one.</p>
          )}
          {current.map((row) => {
            const live = published(row);
            return (
              <div className="policyItem" key={row.id}>
                <div>
                  <h3>{row.title}</h3>
                  <div className="meta">
                    {row.id}
                    {live && (
                      <>
                        {" "}
                        ·{" "}
                        <a className="inline" href={"/policies#" + row.id}>
                          Published v{live.version}
                        </a>
                      </>
                    )}
                    {row.state === "draft" && (
                      <strong> · Private draft v{row.version}</strong>
                    )}
                  </div>
                  {live && live.title !== row.title && (
                    <small>Published as {live.title}</small>
                  )}
                </div>
                <div className="policyActions">
                  <button
                    disabled={busy}
                    aria-label={"Edit " + row.title}
                    onClick={() => edit(row)}
                  >
                    <Pencil size={16} />
                    {row.state === "draft" ? "Edit draft" : "Edit"}
                  </button>
                  <button
                    disabled={busy}
                    className="dangerText"
                    aria-label={"Delete " + row.title}
                    onClick={() => {
                      clear();
                      setConfirm(row);
                    }}
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
          {!!deleted.length && (
            <details>
              <summary>Deleted policies ({deleted.length})</summary>
              {deleted.map((row) => (
                <div className="policyItem" key={row.id}>
                  <div>
                    <b>{row.title}</b>
                    <div className="meta">
                      {row.id} ·{" "}
                      {published(row)
                        ? "Previously published"
                        : "Private draft"}
                    </div>
                  </div>
                  <button
                    className="textlink"
                    disabled={busy}
                    onClick={() => {
                      clear();
                      setConfirm(row);
                    }}
                  >
                    <RotateCcw size={16} /> Restore
                  </button>
                </div>
              ))}
            </details>
          )}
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
      {draft && (
        <Dialog
          title={draft.id ? "Edit policy" : "Add policy"}
          hide={close}
          klass="policyEditor"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (dirty) save(draft);
            }}
          >
            <div className="policyForm">
              <p className="meta">
                {draft.id
                  ? draft.id +
                    " · " +
                    (draft.state === "published"
                      ? "Published"
                      : "Private draft") +
                    " v" +
                    draft.version
                  : "New policies start as private drafts."}
              </p>
              <fieldset disabled={busy}>
                <PolicyFields
                  draft={draft}
                  update={(row) => {
                    clear();
                    setDirty(true);
                    setDraft(row);
                  }}
                />
              </fieldset>
            </div>
            <div className="policyBar">
              {notice}
              <div className="row">
                <button
                  type="button"
                  disabled={busy}
                  className="textlink"
                  onClick={close}
                >
                  {dirty ? "Cancel" : "Close"}
                </button>
                <button
                  type={canPublish ? "button" : "submit"}
                  onClick={canPublish ? () => save(draft) : undefined}
                  className="btn primary"
                  disabled={busy || (!dirty && !canPublish)}
                >
                  {busy
                    ? "Saving…"
                    : canPublish
                      ? "Publish v" + draft.version
                      : "Save draft"}
                </button>
              </div>
            </div>
          </form>
        </Dialog>
      )}
      {confirm && (
        <Dialog
          klass="policyEditor confirmPolicy"
          title={confirm.deleted_at ? "Restore policy?" : "Delete policy?"}
          hide={close}
        >
          <div className="policyForm">
            <h3>{confirm.title}</h3>
            <p className="meta">{confirm.id}</p>
            <p>
              {confirm.deleted_at
                ? published(confirm)
                  ? "The last published version will be public again. Any draft stays private."
                  : "This will restore the private draft."
                : "This removes all versions from Policies, the Help Centre, Tara and previous source links. You can restore them from Deleted policies."}
            </p>
            {notice}
            <div className="row">
              <button disabled={busy} className="btn outline" onClick={close}>
                Cancel
              </button>
              <button
                disabled={busy}
                className={
                  "btn " + (confirm.deleted_at ? "primary" : "dangerBtn")
                }
                onClick={() => changeVisibility(confirm)}
              >
                {confirm.deleted_at ? "Restore policy" : "Delete policy"}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { X, RefreshCw } from "lucide-react";
import type { Product } from "../server/types";
export type Rule = {
  id: string;
  title: string;
  version: number;
  effective: string;
  question: string;
  body: string;
  te: string;
  rom: string;
};
export type Data = { products: Product[]; policies: Rule[]; about: string };
export const money = (n: number) => "₹" + n.toLocaleString("en-IN");
export const image = (p: Product) => "/images/" + p.id + ".webp";
export function go(path: string) {
  history.pushState(null, "", path);
  window.dispatchEvent(new Event("vennora:navigate"));
}
export async function api<T = any>(part: string, data?: unknown): Promise<T> {
  const req = await fetch("/api/" + part, {
    credentials: "same-origin",
    cache: "no-store",
    signal: AbortSignal.timeout(24000),
    ...(data !== undefined
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {}),
  });
  const result = await req.json().catch(() => null);
  if (!req.ok || result === null)
    throw Error(result?.error || "Service unavailable. Please try again.");
  return result;
}
export function ErrorLine({ msg, retry }: { msg: string; retry?: () => void }) {
  return (
    <div className="error" role="alert">
      {msg}{" "}
      {retry && (
        <button onClick={retry}>
          <RefreshCw size={16} /> Retry
        </button>
      )}
    </div>
  );
}
export function Spark({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12.5 3.7c1.6 7.4 3.8 9.6 11.1 11.3-7.3 1.5-9.5 3.8-11.1 11.1C10.8 18.8 8.6 16.5 1.3 15c7.3-1.7 9.5-3.9 11.2-11.3Z" />
      <path
        fill="#ff944c"
        d="M22 0c.8 3.8 2.1 5.1 5.9 6-3.8.8-5.1 2-5.9 5.8-.9-3.8-2.1-5-5.9-5.8 3.8-.9 5-2.2 5.9-6Z"
      />
    </svg>
  );
}
export function Brand() {
  return (
    <a className="brand" href="/" aria-label="Vennora Packs home">
      <img src="/mark.svg" width={44} height={44} alt="" />
      <span>
        Vennora<span className="packs">Packs</span>
      </span>
    </a>
  );
}
export function Dialog({
  title,
  hide,
  children,
  klass = "",
}: {
  title: string;
  hide: () => void;
  children: ReactNode;
  klass?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    const focused = document.activeElement as HTMLElement;
    d.showModal();
    document.body.classList.add("modalOpen");
    return () => {
      d.close();
      document.body.classList.remove("modalOpen");
      focused?.focus();
    };
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      className={klass}
      onCancel={(e) => {
        e.preventDefault();
        hide();
      }}
      onClick={(e) => {
        if (e.target === ref.current) hide();
      }}
    >
      <section>
        {title !== "Tara" && (
          <header className="dialoghead">
            <h2>{title}</h2>
            <button className="icon" aria-label="Close" onClick={hide}>
              <X />
            </button>
          </header>
        )}
        {children}
      </section>
    </dialog>
  );
}

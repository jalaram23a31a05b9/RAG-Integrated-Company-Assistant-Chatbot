import { useState, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  Menu,
  Heart,
  ShoppingBag,
  Search,
  Plus,
  Minus,
  Trash2,
  Backpack,
  PackageCheck,
  MapPin,
  MessageCircle,
  Truck,
} from "lucide-react";
import "@fontsource-variable/manrope/index.css";
import "@fontsource-variable/dm-sans/index.css";
import "./style.css";
import {
  Brand,
  Spark,
  Dialog,
  api,
  ErrorLine,
  money,
  image,
  go,
} from "./common";
import type { Data } from "./common";
import type { Product } from "../server/types";
import { Contact, Policies, Help } from "./Support";
import { Chat } from "./Chat";
const Admin = lazy(() => import("./Admin"));
const links = [
  ["/", "Home"],
  ["/products", "Products"],
  ["/about", "About"],
  ["/help", "Help Centre"],
  ["/policies", "Policies"],
  ["/contact", "Contact"],
];
type Panel = "Search" | "Saved items" | "Your bag" | "Menu" | "Tara" | "";
function local<T>(key: string, init: T) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? init;
  } catch {
    return init;
  }
}
function App() {
  const [url, setUrl] = useState(location.href),
    [data, setData] = useState<Data>(),
    [err, setErr] = useState(""),
    [panel, setPanel] = useState<Panel>(""),
    [item, setItem] = useState<Product>();
  const [saved, setSaved] = useState<string[]>(() => local("vp-saved", [])),
    [bag, setBag] = useState<Record<string, number>>(() => local("vp-bag", {}));
  const [filter, setFilter] = useState("All"),
    [q, setQ] = useState(""),
    [dialogQuery, setDialogQuery] = useState("");
  const pathname = new URL(url).pathname.replace(/\/+$/, "") || "/";
  const all = data?.products || [],
    rules = data?.policies || [],
    detail = all.find((p) => "/products/" + p.id === pathname);
  const rid = all.find((p) => p.id === "ridge"),
    support = rules.find((p) => p.id === "HELP-01");
  const filtered = (q: string) =>
    all.filter((p) =>
      [
        p.name,
        p.kind,
        p.keywords,
        p.description,
        p.colour,
        p.price,
        ...Object.values(p.specs),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
    );
  const products = filtered(q).filter(
    (p) =>
      filter === "All" ||
      (filter === "Backpacks") === ["metro", "campus", "ridge"].includes(p.id),
  );
  const subtotal = all.reduce((n, p) => n + p.price * (bag[p.id] || 0), 0);
  const count = Object.values(bag).reduce((x, y) => x + y, 0);
  const close = () => setPanel("");
  function ask(p?: Product) {
    if (p) setItem(p);
    setPanel("Tara");
  }
  function save(p: Product) {
    setSaved((s) =>
      s.includes(p.id) ? s.filter((v) => v !== p.id) : [...s, p.id],
    );
  }
  function change(id: string, n: number) {
    setBag((v) => ({ ...v, [id]: Math.min(20, Math.max(0, n)) }));
  }
  function add(p: Product) {
    change(p.id, (bag[p.id] || 0) + 1);
    setPanel("Your bag");
  }
  async function refresh() {
    try {
      const d = await api<Data>("catalogue");
      setData(d);
      setErr("");
    } catch (e: any) {
      setErr(e.message);
    }
  }
  useEffect(() => {
    try {
      localStorage.setItem("vp-saved", JSON.stringify(saved));
      localStorage.setItem("vp-bag", JSON.stringify(bag));
    } catch {}
  }, [saved, bag]);
  useEffect(() => {
    const navigate = () => {
      setUrl(location.href);
      setQ("");
      setFilter("All");
      setDialogQuery("");
      close();
      window.scrollTo(0, 0);
      if (location.hash)
        requestAnimationFrame(() =>
          document.getElementById(location.hash.slice(1))?.scrollIntoView(),
        );
    };
    const click = (e: MouseEvent) => {
      const a = (e.target as Element)?.closest("a");
      if (
        !a ||
        a.origin !== location.origin ||
        a.target ||
        e.defaultPrevented ||
        e.button ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      e.preventDefault();
      go(a.href);
    };
    const visible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("click", click);
    window.addEventListener("popstate", navigate);
    window.addEventListener("vennora:navigate", navigate);
    document.addEventListener("visibilitychange", visible);
    return () => {
      document.removeEventListener("click", click);
      window.removeEventListener("popstate", navigate);
      window.removeEventListener("vennora:navigate", navigate);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);
  useEffect(() => {
    refresh();
    document.title =
      ((pathname === "/admin" && "Administration") ||
        detail?.name ||
        links.find(([href]) => href === pathname)?.[1] ||
        "Vennora") + " · Vennora Packs";
  }, [url, detail?.name]);
  useEffect(() => {
    if (!["/policies", "/help", "/contact"].includes(pathname)) return;
    const handle = window.setInterval(() => {
      if (!document.hidden) refresh();
    }, 60000);
    return () => window.clearInterval(handle);
  }, [pathname]);
  const navigation = (
    <nav aria-label="Main navigation">
      {links.map(([href, label]) => (
        <a
          key={href}
          aria-current={
            href === pathname || (href === "/products" && detail)
              ? "page"
              : undefined
          }
          href={href}
        >
          {label}
        </a>
      ))}
    </nav>
  );
  function fav(p: Product) {
    const active = saved.includes(p.id);
    return (
      <button
        onClick={() => save(p)}
        className="icon fav"
        aria-label={(active ? "Remove from saved · " : "Save ") + p.name}
        aria-pressed={active}
      >
        <Heart size={20} fill={active ? "currentColor" : "none"} />
      </button>
    );
  }
  function grid(list: Product[]) {
    return (
      <div className="grid">
        {list.map((p) => (
          <article key={p.id} className="product">
            <a href={"/products/" + p.id}>
              <div className="photo">
                <img
                  alt={p.colour + " " + p.kind}
                  src={image(p)}
                  width="512"
                  height="512"
                />
              </div>
              <div className="productName">
                <h3>{p.name}</h3>
                <strong>{money(p.price)}</strong>
              </div>
              <p>{p.kind}</p>
            </a>
            {fav(p)}
          </article>
        ))}
      </div>
    );
  }
  function compact(p: Product, mode: Panel) {
    return (
      <div className="compact" key={p.id}>
        <a href={"/products/" + p.id}>
          <img alt="" width={80} height={80} src={image(p)} />
          <div>
            <b>{p.name}</b>
            <p>{p.kind}</p>
            <strong>{money(p.price)}</strong>
          </div>
        </a>
        {mode === "Your bag" ? (
          <div className="quantity">
            <button
              aria-label={"Decrease " + p.name}
              onClick={() => change(p.id, bag[p.id] - 1)}
            >
              {bag[p.id] === 1 ? <Trash2 size={17} /> : <Minus size={17} />}
            </button>
            {bag[p.id]}
            <button
              aria-label={"Increase " + p.name}
              disabled={bag[p.id] >= 20}
              onClick={() => change(p.id, bag[p.id] + 1)}
            >
              <Plus size={17} />
            </button>
          </div>
        ) : (
          fav(p)
        )}
      </div>
    );
  }
  function searchField(
    value: string,
    update: (s: string) => void,
    focus = false,
  ) {
    return (
      <label className="searchbox">
        <Search size={20} />
        <input
          aria-label="Search products"
          autoFocus={focus}
          placeholder="Search by name, colour or use"
          type="search"
          value={value}
          onChange={(e) => update(e.target.value)}
        />
      </label>
    );
  }
  function empty(heading: string, msg: string) {
    return (
      <div className="empty">
        <Backpack size={42} strokeWidth={1.4} />
        <h3>{heading}</h3>
        <p>{msg}</p>
        <a className="btn primary" href="/products">
          Browse products
        </a>
      </div>
    );
  }
  const photo = (
    <img
      className="heroImg"
      src="/images/ghats.webp"
      width={1902}
      height={827}
      fetchPriority="high"
      alt="Forest olive Ridge pack overlooking the Western Ghats at sunset"
    />
  );
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <header className="top">
        <div className="wrap">
          <button
            className="icon mobile"
            onClick={() => setPanel("Menu")}
            aria-label="Open menu"
          >
            <Menu />
          </button>
          <Brand />
          {navigation}
          <div className="tools">
            <button
              className="icon"
              aria-label="Search"
              onClick={() => {
                setDialogQuery("");
                setPanel("Search");
              }}
            >
              <Search />
            </button>
            <button
              className="icon"
              aria-label={"Saved items (" + saved.length + ")"}
              onClick={() => setPanel("Saved items")}
            >
              <Heart />
              {saved.length > 0 && <i>{saved.length}</i>}
            </button>
            <button
              className="icon"
              aria-label={"Your bag (" + count + ")"}
              onClick={() => setPanel("Your bag")}
            >
              <ShoppingBag />
              {count > 0 && <i>{count}</i>}
            </button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        {pathname === "/" && (
          <section className="hero">
            {photo}
            <div className="wrap heroContent">
              <h1>
                Pack light.
                <br />
                Go further<span>.</span>
              </h1>
              <p>
                Backpacks and travel essentials for campus, commutes and weekend
                escapes.
              </p>
              <div className="row">
                <a href="/products" className="btn orange">
                  Explore products
                </a>
                <button className="btn ghost" onClick={() => ask()}>
                  <Spark size={20} /> Ask Tara
                </button>
              </div>
              {rid && (
                <a className="spot" href="/products/ridge">
                  <span className="plus">
                    <Plus size={18} />
                  </span>
                  <span>
                    {rid.name} <b>·</b> {money(rid.price)}
                  </span>
                </a>
              )}
            </div>
          </section>
        )}
        {err ? (
          <div className="wrap page">
            <ErrorLine msg={err} retry={refresh} />
          </div>
        ) : !data ? (
          <div className="wrap page" role="status">
            Loading the collection…
          </div>
        ) : pathname === "/" ? (
          <>
            <section className="wrap featured">
              <div className="spread">
                <h2>Featured gear</h2>
                <a className="textlink" href="/products">
                  View all products
                </a>
              </div>
              {grid(all.slice(0, 4))}
            </section>
            <section className="wrap discover">
              <div>
                <span className="kicker">Meet Tara</span>
                <h2>Questions about your pack?</h2>
                <p>
                  Ask in English, తెలుగు or Romanized Telugu. Open the policy
                  behind each answer.
                </p>
                <button className="btn primary" onClick={() => ask()}>
                  <Spark /> Chat with Tara
                </button>
              </div>
              <div>
                {[
                  [Truck, "SHIP-01"],
                  [PackageCheck, "RET-01"],
                  [MessageCircle, "HELP-01"],
                ].map(([Icon, id]: any) => {
                  const rule = rules.find((p) => p.id === id);
                  return (
                    rule && (
                      <a href={"/policies#" + id} key={id}>
                        <Icon size={23} />
                        {rule.title}
                        <span>{id}</span>
                      </a>
                    )
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <div className="wrap page">
            {pathname === "/products" ? (
              <section>
                <div className="spread intro">
                  <div>
                    <span className="kicker">Collection</span>
                    <h1>Products</h1>
                  </div>
                  {searchField(q, setQ)}
                </div>
                <div className="spread filters">
                  <div className="row">
                    {["All", "Backpacks", "Accessories"].map((v) => (
                      <button
                        key={v}
                        aria-pressed={filter === v}
                        onClick={() => setFilter(v)}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                  <small role="status">
                    {products.length} {products.length === 1 ? "item" : "items"}
                  </small>
                </div>
                {products.length ? (
                  grid(products)
                ) : (
                  <div className="empty">
                    <h2>No matching gear</h2>
                    <p>Try another search or category.</p>
                    <button
                      className="btn primary"
                      onClick={() => {
                        setQ("");
                        setFilter("All");
                      }}
                    >
                      Clear filters
                    </button>
                  </div>
                )}
              </section>
            ) : detail ? (
              <section>
                <a className="textlink" href="/products">
                  All products
                </a>
                <div className="split detail">
                  <div className="photo">
                    <img
                      src={image(detail)}
                      alt={detail.colour + " " + detail.kind}
                    />
                    {fav(detail)}
                  </div>
                  <div>
                    <span className="kicker">{detail.kind}</span>
                    <h1>{detail.name}</h1>
                    <h2>{money(detail.price)}</h2>
                    <p>{detail.description}</p>
                    <dl>
                      {Object.entries({
                        Colour: detail.colour,
                        ...detail.specs,
                      }).map(([name, value]) => (
                        <div key={name}>
                          <dt>{name}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="row">
                      <button
                        className="btn primary"
                        onClick={() => add(detail)}
                      >
                        <ShoppingBag size={19} /> Add to bag
                      </button>
                      <button
                        className="btn outline"
                        onClick={() => ask(detail)}
                      >
                        <Spark size={19} /> Ask Tara about this item
                      </button>
                    </div>
                    <p className="meta">
                      Demo catalogue · No checkout or payments
                    </p>
                  </div>
                </div>
              </section>
            ) : pathname === "/about" ? (
              <div className="split about" id="company">
                <div>
                  <span className="kicker">
                    <MapPin size={16} /> Hyderabad, India
                  </span>
                  <h1>About Vennora</h1>
                  <p>{data.about}</p>
                  <p>
                    We started with three familiar moments. A laptop on a
                    crowded metro, a day of classes and a Friday train out of
                    town. That’s how Metro, Campus and Ridge got their names.
                  </p>
                  <a className="btn primary" href="/products">
                    Explore the collection
                  </a>
                </div>
                <div>{photo}</div>
              </div>
            ) : pathname === "/policies" ? (
              <Policies policies={rules} url={url} />
            ) : pathname === "/help" ? (
              <Help policies={rules} ask={() => ask()} />
            ) : pathname === "/contact" ? (
              <Contact policy={support} ask={() => ask()} />
            ) : pathname === "/admin" ? (
              <Suspense fallback={<p>Loading…</p>}>
                <Admin refresh={refresh} />
              </Suspense>
            ) : (
              empty("Page not found", "Find the right pack in our catalogue.")
            )}
          </div>
        )}
      </main>
      <footer>
        <div className="wrap">
          <Brand />
          <div className="footlinks">
            {links.slice(1).map(([to, label]) => (
              <a key={to} href={to}>
                {label}
              </a>
            ))}
          </div>
          <span>Fictional company • Demo site</span>
        </div>
      </footer>
      {!panel && (
        <button
          className="launcher"
          aria-label="Chat with Tara"
          onClick={() => ask(detail)}
        >
          <Spark size={25} /> <span>Ask Tara</span>
        </button>
      )}
      {panel && panel !== "Tara" && (
        <Dialog title={panel} hide={close} klass="drawer">
          <div className="drawerbody">
            {panel === "Menu" ? (
              <>
                {navigation}
                <button className="btn primary" onClick={() => ask(detail)}>
                  <Spark /> Ask Tara
                </button>
              </>
            ) : panel === "Search" ? (
              <>
                {searchField(dialogQuery, setDialogQuery, true)}
                <p className="meta" role="status">
                  {filtered(dialogQuery).length} results
                </p>
                {filtered(dialogQuery).map((p) => compact(p, panel))}
                {!filtered(dialogQuery).length && (
                  <p>No matching products. Try “travel” or “sling”.</p>
                )}
              </>
            ) : panel === "Saved items" ? (
              saved.length ? (
                all
                  .filter((p) => saved.includes(p.id))
                  .map((p) => compact(p, panel))
              ) : (
                empty(
                  "Save your favourites",
                  "Tap the heart on a product to keep it here.",
                )
              )
            ) : count ? (
              <>
                {all.filter((p) => bag[p.id]).map((p) => compact(p, panel))}
                <div className="spread total">
                  <b>Subtotal</b>
                  <strong>{money(subtotal)}</strong>
                </div>
                <p>Demo bag only. No orders or payments.</p>
                <div className="row">
                  <a className="btn primary" href="/products">
                    Browse products
                  </a>
                  {rules.some((r) => r.id === "SHIP-01") && (
                    <a href="/policies#SHIP-01" className="textlink">
                      Shipping policy
                    </a>
                  )}
                </div>
              </>
            ) : (
              empty(
                "Your bag is empty",
                "Explore the collection to add your first item.",
              )
            )}
          </div>
        </Dialog>
      )}
      <Chat
        policies={rules}
        shown={panel === "Tara"}
        close={close}
        item={item}
        forget={() => setItem(undefined)}
      />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

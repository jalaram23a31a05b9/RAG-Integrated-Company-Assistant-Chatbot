export type Lang = "en" | "te" | "rom";
export type Words = Record<Lang, string>;
export type Policy = {
  id: string;
  title: string;
  version: number;
  state: "draft" | "published";
  effective: string;
  conditions: Record<string, number | string | boolean>;
  wording: Record<string, Words>;
  keywords: string;
};
export type Product = {
  id: string;
  name: string;
  kind: string;
  price: number;
  colour: string;
  description: string;
  specs: Record<string, string>;
  keywords: string;
};
export type Company = { id: string; wording: Words; keywords: string };
export type Catalogue = {
  products: Product[];
  policies: Policy[];
  company: Company;
};
export type Citation = {
  id: string;
  label: string;
  href: string;
  version?: number;
  excerpt: string;
};
export type Statement = {
  bind(...values: (string | number | null)[]): Statement;
  first<T = any>(): Promise<T | null>;
  all<T = any>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
};
export type Database = {
  prepare(query: string): Statement;
  batch(stmts: Statement[]): Promise<unknown[]>;
};
export type Env = {
  DB: Database;
  AI?: { run: (model: string, input: unknown) => Promise<any> };
  MODEL?: string;
  ADMIN_SECRET?: string;
  MODEL_TIMEOUT?: number;
  ASSETS?: { fetch: (req: Request) => Promise<Response> };
};
export type Ticket = {
  ref: string;
  summary: string;
  status: string;
  created_at: string;
};

// One place to read site content. scripts/fetch-cms.mjs writes WordPress content to src/data/cms/;
// without it (no WP_GRAPHQL_URL set) the committed seed files in src/data/ are used.
import seedProjects from "../data/projects.json";
import seedPosts from "../data/posts.json";
import seedHome from "../data/home.json";

const cms = import.meta.glob("../data/cms/*.json", { eager: true, import: "default" }) as Record<string, unknown>;
const pick = <T>(name: string, seed: T): T => (cms[`../data/cms/${name}.json`] as T) ?? seed;

export type Fact = { label: string; value: string };
export type Phase = { title: string; items: string[] };
export type Result = { value: string; label: string };
export type Logo = { src: string; alt: string; width: number; height: number; class: string | null };
export type Project = {
  slug: string; name: string; title: string | null; tag: string;
  style: "light" | "dark" | "accent"; size: "lg" | "sm" | "xl"; order: number;
  card: string; summary: string; context: string;
  facts: Fact[]; phases: Phase[]; results: Result[]; extra_results: string[]; focus: string[];
  site: string | null; source: string | null; read: string | null;
  image: string | null; logo: Logo | null; llms: string | null;
  seo?: Seo; modified?: string; shots?: Shot[];
  menu?: boolean; sourceLabel?: string | null; readLabel?: string | null; resultsNote?: string | null;
};
export type Shot = { src: string; alt: string; caption: string; width: number; height: number };
export type Seo = { title: string | null; description: string | null; image?: string | null; noindex?: boolean };
export type Post = { slug: string; tag: string; title: string; excerpt: string; content: string; date: string; modified?: string; image?: string | null; seo?: Seo; idOnly?: boolean };
export type Home = {
  seo: { title: string; description: string; image?: string | null };
  hello: string; heading: string; headingHidden: string; lead: string; photoAlt: string;
  logos: { name: string; src: string; width: number; height: number; class: string | null }[];
  stats: { value: number; suffix: string; label: string; note: string }[];
  services: { title: string; text: string }[];
  roles: { when: string; title: string; company: string; text: string }[];
  formId?: string | null;
  turnstileKey?: string | null;
  text: Record<string, string>; // every other text on the site, as typed in WordPress (Site content)
  aboutImages: string[];
};

export const projects = [...pick<Project[]>("projects", seedProjects as Project[])]
  .map(p => ({ ...p, tag: p.tag.replace(/\s+·\s+/g, ", ") })) // category label: "Fintech, Hong Kong"
  .sort((a, b) => a.order - b.order);
// Every post, and the ones with an English page. A post marked "Indonesian only" is written in Indonesian and shows
// only under /id/: its cards and page carry an id-only mark that tools/i18n/i18n.py keeps out of the English site.
export const allPosts = [...pick<Post[]>("posts", seedPosts as Post[])].sort((a, b) => b.date.localeCompare(a.date));
export const posts = allPosts.filter(p => !p.idOnly);
export const home = pick<Home>("home", seedHome as Home);

// Page text. Lists are one item per line, "a | b | c"; paragraphs are separated by a blank line.
const amp = (s: string) => s.replace(/&(?!#?\w+;)/g, "&amp;");
export const text = (key: string): string => {
  const v = home.text[key];
  if (v === undefined) throw new Error(`Unknown page text: ${key}`);
  return amp(v);
};
export const rows = (key: string): string[][] => text(key).split(/\r?\n/).filter(l => l.trim()).map(l => l.split("|").map(x => x.trim()));
export const paragraphs = (key: string): string[] => text(key).split(/\r?\n\s*\r?\n/).map(p => p.trim()).filter(Boolean);

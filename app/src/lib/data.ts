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
};
export type Post = { slug: string; tag: string; title: string; excerpt: string; content: string; date: string };
export type Home = {
  seo: { title: string; description: string };
  hello: string; heading: string; headingHidden: string; lead: string; photoAlt: string;
  logos: { name: string; src: string; width: number; height: number; class: string | null }[];
  stats: { value: number; suffix: string; label: string; note: string }[];
  services: { title: string; text: string }[];
  roles: { when: string; title: string; company: string; text: string }[];
  formId?: string | null;
};

export const projects = [...pick<Project[]>("projects", seedProjects as Project[])].sort((a, b) => a.order - b.order);
export const posts = [...pick<Post[]>("posts", seedPosts as Post[])].sort((a, b) => b.date.localeCompare(a.date));
export const home = pick<Home>("home", seedHome as Home);

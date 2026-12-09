// llms.txt for AI assistants: facts from the repo's llms.txt, with the project and blog lists rebuilt from content
import source from "../../../llms.txt?raw";
import { projects, posts } from "../lib/data";
import { SITE, plain } from "../lib/util";
export const GET = () => {
  let txt: string = source;
  const proj = projects.map(p => `- ${p.llms || `${p.name} (${p.tag}): ${p.card}`} (${SITE}/work/${p.slug}/)`).join("\n");
  const blog = posts.map(p => `- [${plain(p.title)}](${SITE}/blog/${p.slug}/)`).join("\n");
  txt = txt.replace(/(## Selected projects\n\n[^\n]*\n\n)(?:- [^\n]*\n)+/, `$1${proj}\n`)
           .replace(/(## Blog\n\n)(?:- \[[^\n]*\n)+/, `$1${blog}\n`);
  return new Response(txt);
};

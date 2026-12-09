// robots.txt: search engines and AI assistants may read and cite the site
import source from "../../../robots.txt?raw";
export const GET = () => new Response(source);

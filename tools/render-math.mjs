// Pre-renders LaTeX into static HTML with KaTeX, so pages need no math JavaScript.
// Usage: node tools/render-math.mjs abm/index.html [more.html ...]
// Mark equations as <div class="tex" data-tex="LaTeX"></div>; re-running is safe.
import fs from "node:fs";
import katex from "katex";

const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const block = /(<div class="tex[^"]*" data-tex="([^"]*)"[^>]*>)[\s\S]*?(<\/div>)/g;

for (const file of process.argv.slice(2)) {
  const html = fs.readFileSync(file, "utf8");
  let n = 0;
  const out = html.replace(block, (_, open, tex, close) => {
    n++;
    return open + katex.renderToString(unescape(tex), { displayMode: true, throwOnError: true, output: "htmlAndMathml" }) + close;
  });
  fs.writeFileSync(file, out);
  console.log(`${file}: ${n} equations`);
}

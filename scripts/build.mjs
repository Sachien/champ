import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { build, transform } from "esbuild";

const root = process.cwd();
const source = path.join(root, "src");
const output = path.join(root, "dist");

function minifyHtml(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/>\s+</g, "><")
    .trim();
}

await rm(output, { recursive: true, force: true });
await mkdir(path.join(output, "assets", "styles"), { recursive: true });
await cp(
  path.join(source, "assets", "images"),
  path.join(output, "assets", "images"),
  {
    recursive: true,
  },
);

for (const file of [
  "index.html",
  "trade.html",
  "position-manager.html",
  "summary.html",
  "feed.html",
]) {
  const html = await readFile(path.join(source, file), "utf8");
  await writeFile(path.join(output, file), minifyHtml(html));
}

const theme = await readFile(
  path.join(source, "assets/styles/theme.css"),
  "utf8",
);
const minifiedTheme = await transform(theme, { loader: "css", minify: true });
await writeFile(
  path.join(output, "assets/styles/theme.css"),
  minifiedTheme.code,
);

const tailwindConfig = await readFile(
  path.join(source, "assets/styles/tailwind-config.js"),
  "utf8",
);
const minifiedConfig = await transform(tailwindConfig, {
  loader: "js",
  minify: true,
  target: "es2020",
});
await writeFile(
  path.join(output, "assets/styles/tailwind-config.js"),
  minifiedConfig.code,
);

await build({
  absWorkingDir: root,
  entryPoints: ["src/app/pages/app.js"],
  outdir: "dist/app/pages",
  entryNames: "app",
  chunkNames: "chunks/[name]-[hash]",
  bundle: true,
  splitting: true,
  format: "esm",
  target: "es2020",
  minify: true,
});

console.log("Production build written to dist/");

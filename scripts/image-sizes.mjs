// Writes the real size of every work photo to data/image-sizes.json, so the
// page keeps the right space for a photo before it loads and never shifts.
// Runs by itself before "npm run dev" and "npm run build".
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const root = new URL("../", import.meta.url);
const { works } = JSON.parse(readFileSync(new URL("data/site.json", root), "utf8"));
// The photos of these pages are not in site.json: all of their folders count.
const pagePhotos = ["available", "in-progress"].flatMap((folder) =>
  readdirSync(new URL(`public/works/${folder}/`, root))
    .filter((name) => name.endsWith(".jpg"))
    .map((name) => `/works/${folder}/${name}`),
);
const paths = [
  ...new Set([
    ...works.flatMap((work) => [work.featuredImage, ...work.images]).filter(Boolean),
    ...pagePhotos,
  ]),
].sort();

const sizes = {};
for (const path of paths) {
  const { autoOrient } = await sharp(readFileSync(new URL(`public${path}`, root))).metadata();
  sizes[path] = [autoOrient.width, autoOrient.height];
}

const lines = Object.entries(sizes).map(
  ([path, size]) => `  ${JSON.stringify(path)}: ${JSON.stringify(size)}`,
);
writeFileSync(new URL("data/image-sizes.json", root), `{\n${lines.join(",\n")}\n}\n`);

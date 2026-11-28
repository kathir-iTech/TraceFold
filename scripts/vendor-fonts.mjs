import { mkdir, writeFile, unlink, readdir } from "node:fs/promises";
const base = new URL("../public/fonts/", import.meta.url);
await mkdir(base, { recursive: true });
try {
  const response = await fetch(
    "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400..700&family=Manrope:wght@400..800&display=swap",
    {
      signal: AbortSignal.timeout(20000),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36",
      },
    },
  );
  if (!response.ok) throw new Error("Font stylesheet unavailable");
  const remote = await response.text();
  const blocks = [
    ...remote.matchAll(/\/\* latin \*\/\s*(@font-face\s*\{[\s\S]*?\})/g),
  ].map((m) => m[1]);
  if (blocks.length !== 2)
    throw new Error("Expected two Latin variable font faces");
  const css = [];
  for (let i = 0; i < blocks.length; i++) {
    const url = blocks[i].match(/url\((https[^)]+)\)/)[1];
    const download = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!download.ok) throw new Error("Font asset unavailable");
    const bytes = Buffer.from(await download.arrayBuffer());
    if (bytes.subarray(0, 4).toString() !== "wOF2")
      throw new Error("Expected WOFF2 font");
    const file = i === 0 ? "dm-sans-latin.woff2" : "manrope-latin.woff2";
    await writeFile(new URL(file, base), bytes);
    css.push(blocks[i].replace(url, `/fonts/${file}`));
  }
  await writeFile(new URL("fonts.css", base), css.join("\n"));
  for (const file of await readdir(base))
    if (/^font-[0-8]\.woff2$/.test(file)) await unlink(new URL(file, base));
  console.log(
    "Vendored two variable WOFF2 font assets; obsolete generated static fonts removed.",
  );
} catch (error) {
  console.log("Existing vendored fonts retained:", String(error.message));
  process.exitCode = 1;
}

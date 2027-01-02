// out/ を手元で配信する。ヘッダーと URL の扱いは firebase.json に合わせ、本番に近い状態で確かめる
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";

const port = Number(process.argv[2] ?? 3000);
const root = join(import.meta.dirname, "..", "out");
const { hosting } = JSON.parse(
  await readFile(new URL("../firebase.json", import.meta.url), "utf8")
);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
};

const headersFor = (path) =>
  Object.fromEntries(
    hosting.headers
      .filter(({ source }) => source.endsWith("**") ? path.startsWith(source.slice(0, -2)) : path === source)
      .flatMap(({ headers }) => headers.map(({ key, value }) => [key, value]))
  );

const find = async (path) => {
  for (const name of [path, `${path}.html`, join(path, "index.html")]) {
    const file = normalize(join(root, name));
    if (!file.startsWith(root + sep)) continue;
    try {
      return { file, body: await readFile(file) };
    } catch {
      // 次の候補を試す
    }
  }
  return null;
};

createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const found = await find(path);
    const { file, body } = found ?? (await find("/404"));
    response.writeHead(found ? 200 : 404, {
      "Content-Type": types[extname(file)] ?? "application/octet-stream",
      ...headersFor(path),
    });
    response.end(body);
  } catch {
    response.writeHead(400).end();
  }
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}`));

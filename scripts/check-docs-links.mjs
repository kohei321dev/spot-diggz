// Markdown のリポジトリ内リンクが切れていないかを調べる
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z", "*.md"], {
  encoding: "utf8",
})
  .split("\0")
  .filter((file) => file && existsSync(file));

const broken = [];
for (const file of files) {
  // コード例の中のリンクは対象にしない
  const text = readFileSync(file, "utf8").replace(/^(`{3,})[\s\S]*?^\1`*$/gm, "");
  for (const [, target] of text.matchAll(/\]\(<?([^)\s>]+)>?[^)]*\)/g)) {
    if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(target)) continue;
    const path = decodeURIComponent(target.split(/[?#]/)[0]);
    if (!existsSync(join(dirname(file), path))) broken.push(`${file}: ${target}`);
  }
}

if (broken.length) {
  console.error(`リンク切れ ${broken.length}件\n${broken.join("\n")}`);
  process.exit(1);
}
console.log(`文書リンクOK: ${files.length}ファイル`);

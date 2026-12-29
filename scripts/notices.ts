import { readFileSync, readdirSync } from "node:fs";
export function licenseTexts(pkg: { dependencies: Record<string, string> }) {
  const notices = ["LICENSE", "LICENSES/MIT.txt", "LICENSING.md", "THIRD_PARTY_NOTICES.md"];
  for (const name of Object.keys(pkg.dependencies)) {
    const dir = "node_modules/" + name;
    const file = readdirSync(dir).find((f) => /^licen[cs]e(\.(txt|md))?$/i.test(f));
    if (!file) throw new Error("Missing license for " + name);
    notices.push(dir + "/" + file);
  }
  const text = notices.map((file) => file + "\n" + readFileSync(file, "utf8")).join("\n\n");
  return text;
}

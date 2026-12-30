import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
// A squash merge rewrites commit IDs. Bind the review to the build inputs.
export function productFingerprint() {
  return createHash("sha256")
    .update(
      execFileSync("git", [
        "ls-tree",
        "-r",
        "-z",
        "HEAD",
        "--",
        "src",
        "vite.config.ts",
        "package.json",
        "package-lock.json",
        "scripts/extension.mjs",
        "scripts/notices.ts",
        "scripts/icon.mjs",
      ]),
    )
    .digest("hex");
}

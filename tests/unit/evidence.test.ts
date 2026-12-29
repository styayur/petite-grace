import { expect, it } from "vitest";
import { verified } from "../../scripts/live-evidence";
it("requires both distributions and every live path for Duplex", () => {
  const record = {
    version: "0.8.0",
    realPlatform: "verified",
    evidence: {
      sourceCommit: "a".repeat(40),
      live: ["userscript", "extension"].flatMap((runtime) =>
        [
          "course",
          "reading",
          "annotations",
          "permissions",
          "navigation",
          "palette",
          "archive",
          "resume",
          "migration",
          "upgrade",
        ].map((check) => ({ runtime, check, status: "PASS" })),
      ),
    },
  };
  expect(verified(record, "0.8.0")).toBe(true);
  expect(verified(record, "0.8.1")).toBe(false);
  record.evidence.live[0]!.status = "NOT_VERIFIED";
  expect(verified(record, "0.8.0")).toBe(false);
  record.evidence.live.shift();
  expect(verified(record, "0.8.0")).toBe(false);
});

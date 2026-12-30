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
        ].map((check) => ({
          runtime,
          check,
          status: "PASS",
          browser: "test",
          date: "2026-12-01",
          observation: "synthetic test record",
        })),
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

it.each([
  ["0.5.0", []],
  ["0.6.0", ["palette"]],
  ["0.7.0", ["palette", "archive", "resume"]],
] as const)("checks the applicable scope for %s", (version, extra) => {
  const live = ["course", "reading", "annotations", "permissions", "navigation", ...extra].map(
    (check) => ({
      runtime: "userscript",
      check,
      status: "PASS",
      browser: "test",
      date: "2026-12-01",
      observation: "synthetic test record",
    }),
  );
  const record = {
    version,
    realPlatform: "verified",
    evidence: { sourceCommit: "a".repeat(40), live },
  };
  expect(verified(record, version)).toBe(true);
  expect(verified(null, version)).toBe(false);
  expect(verified({ ...record, realPlatform: "not_verified" }, version)).toBe(false);
  expect(
    verified({ ...record, evidence: { ...record.evidence, sourceCommit: "HEAD" } }, version),
  ).toBe(false);
  live[0]!.observation = "";
  expect(verified(record, version)).toBe(false);
  live[0]!.observation = "test";
  live.pop();
  expect(verified(record, version)).toBe(false);
});

import { assuranceWaiver } from "../../scripts/live-evidence";
import assurance from "../../docs/acceptance/v0.8.1.json";
it("binds the ZIP exception to the reviewed build and every remaining live path", () => {
  const hash = assurance.evidence.productFingerprint;
  expect(verified(assurance, "0.8.1")).toBe(false);
  expect(assuranceWaiver(assurance, "0.8.1", hash)).toBe(true);
  expect(assuranceWaiver(assurance, "0.8.2", hash)).toBe(false);
  expect(assuranceWaiver(assurance, "0.8.1", "a".repeat(64))).toBe(false);
  expect(assuranceWaiver({ ...assurance, waiver: undefined }, "0.8.1", hash)).toBe(false);
  for (const row of assurance.evidence.live) {
    const live = assurance.evidence.live.filter((r) => r !== row);
    expect(
      assuranceWaiver({ ...assurance, evidence: { ...assurance.evidence, live } }, "0.8.1", hash),
    ).toBe(false);
  }
});

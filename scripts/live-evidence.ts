const foundation = ["course", "reading", "annotations", "permissions", "navigation"];
type Check = {
  runtime: string;
  check: string;
  status: string;
  browser: string;
  date: string;
  observation: string;
};
type RecordOfAcceptance = {
  version: string;
  realPlatform: string;
  evidence?: { sourceCommit: string; live?: Check[] };
};
export function verified(record: RecordOfAcceptance | null, version: string) {
  const match = /^0\.([5-8])\.\d+(?:-(?:alpha|beta|rc)\.\d+)?$/.exec(version);
  if (!match || record?.version !== version || record.realPlatform !== "verified") return false;
  const stage = Number(match[1]);
  const checks = [...foundation];
  if (stage >= 6) checks.push("palette");
  if (stage >= 7) checks.push("archive", "resume");
  if (stage >= 8) checks.push("migration", "upgrade");
  const runtimes = stage >= 8 ? ["userscript", "extension"] : ["userscript"];
  const rows = record.evidence?.live;
  return (
    /^[0-9a-f]{40}$/.test(record.evidence?.sourceCommit ?? "") &&
    Array.isArray(rows) &&
    rows.every(
      (r) =>
        r?.status === "PASS" &&
        typeof r.browser === "string" &&
        r.browser.trim().length > 0 &&
        typeof r.observation === "string" &&
        r.observation.trim().length > 0 &&
        /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
        Number.isFinite(Date.parse(r.date)),
    ) &&
    runtimes.every((runtime) =>
      checks.every((check) => rows.some((r) => r.runtime === runtime && r.check === check)),
    )
  );
}

// One owner decision for a single reviewed build. Never report it as full live verification.
export function assuranceWaiver(
  record:
    | (RecordOfAcceptance & {
        waiver?: { scope: string; decision: string; authorizedBy: string; date: string };
        evidence?: { productFingerprint?: string };
      })
    | null,
  version: string,
  fingerprint: string,
) {
  const waiver = record?.waiver;
  const rows = record?.evidence?.live;
  const checks = [...foundation, "palette", "archive", "resume", "upgrade"];
  return (
    version === "0.8.1" &&
    record?.version === version &&
    record.realPlatform === "partial" &&
    waiver?.decision === "WAIVED" &&
    waiver.scope === "extension-zip-live-and-cross-runtime-migration" &&
    waiver.authorizedBy === "repository owner" &&
    waiver.date === "2026-12-31" &&
    record.evidence?.sourceCommit === "b099402e8dc006916e19ffe374a600ffb4ae22b5" &&
    fingerprint === "d70043748276e2d0098e3113658b83c96c1f7e908f8d6a0141829f7c6e60e568" &&
    record.evidence.productFingerprint === fingerprint &&
    Array.isArray(rows) &&
    rows.length === checks.length &&
    checks.every((check) =>
      rows.some(
        (row) =>
          row?.runtime === "userscript" &&
          row.check === check &&
          row.status === "PASS" &&
          row.date === waiver.date &&
          row.browser?.trim() &&
          row.observation?.trim(),
      ),
    )
  );
}

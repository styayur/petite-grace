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

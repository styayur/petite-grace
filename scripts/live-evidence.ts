const checks = [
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
];
export function verified(
  record: {
    version: string;
    realPlatform: string;
    evidence?: {
      sourceCommit: string;
      live?: { runtime: string; check: string; status: string }[];
    };
  } | null,
  version: string,
) {
  const rows = record?.evidence?.live;
  return (
    record?.version === version &&
    record.realPlatform === "verified" &&
    /^[0-9a-f]{40}$/.test(record.evidence?.sourceCommit ?? "") &&
    Array.isArray(rows) &&
    rows.every((r) => r?.status === "PASS") &&
    ["userscript", "extension"].every((runtime) =>
      checks.every((check) => rows.some((r) => r.runtime === runtime && r.check === check)),
    )
  );
}

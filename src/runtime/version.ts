export function chromeVersion(version: string) {
  const match = /^0\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(alpha|beta|rc)\.([1-9]\d*))?$/.exec(version);
  if (!match) throw new Error("Invalid ZeroVer");
  const [, minor, patch, stage, build] = match;
  const n = Number(build ?? 0);
  if (Number(minor) > 65535 || Number(patch) > 65535 || n > 19999)
    throw new RangeError("Version component out of range");
  const serial = stage ? ["alpha", "beta", "rc"].indexOf(stage) * 20000 + n : 65535;
  return [0, minor, patch, serial].join(".");
}

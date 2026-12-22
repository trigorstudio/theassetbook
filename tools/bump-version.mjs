import { readFileSync, writeFileSync } from 'node:fs';

export function bumpVersion(file = new URL('../web/data/version.json', import.meta.url)) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const parts = /^(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(data.version);
  if (!parts) throw new Error('Expected a major.minor site version');

  data.version = parts[1] + '.' + (BigInt(parts[2]) + 1n);
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  return data.version;
}

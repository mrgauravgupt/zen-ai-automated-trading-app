// Node script to build instruments mapping JSON from Zerodha instruments CSV.
// Usage: ts-node scripts/build-instruments.ts path/to/instruments.csv NSE > src/constants/instruments.json

import fs from 'fs';

function parseCSV(content: string): string[][] {
  const lines = content.split(/\r?\n/);
  return lines
    .filter((l) => l.trim().length > 0)
    .map((l) => l.split(',').map((x) => x.trim()));
}

function main() {
  const [,, csvPath, exchange = 'NSE'] = process.argv;
  if (!csvPath) {
    console.error('Usage: ts-node scripts/build-instruments.ts instruments.csv [EXCHANGE]');
    process.exit(1);
  }
  const csv = fs.readFileSync(csvPath, 'utf8');
  const rows = parseCSV(csv);
  // Expect columns: instrument_token, exchange, tradingsymbol, ...
  const header = rows[0];
  const tokenIdx = header.indexOf('instrument_token');
  const exchIdx = header.indexOf('exchange');
  const symbolIdx = header.indexOf('tradingsymbol');
  if (tokenIdx === -1 || exchIdx === -1 || symbolIdx === -1) {
    console.error('CSV missing required headers: instrument_token, exchange, tradingsymbol');
    process.exit(2);
  }
  const mapping: Record<string, string> = {};
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const ex = r[exchIdx];
    if (ex !== exchange) continue;
    const token = r[tokenIdx];
    const sym = r[symbolIdx];
    if (token && sym) mapping[`${exchange}:${sym}`] = token;
  }
  process.stdout.write(JSON.stringify(mapping, null, 2));
}

main();
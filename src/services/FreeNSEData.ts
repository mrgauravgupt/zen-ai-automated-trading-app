// Free NSE market data service (uses Yahoo Finance public endpoints)
// Note: Unofficial; for development/testing. Availability may vary.

import type { StockQuote } from './ZerodhaAPI';

function toYahooSymbol(nseSymbol: string): string {
  // Input like 'NSE:RELIANCE' -> 'RELIANCE.NS'
  const parts = nseSymbol.split(':');
  const sym = (parts[1] || parts[0]).trim().toUpperCase();
  return `${sym}.NS`;
}

function fromYahooQuote(q: any, keySymbol: string): StockQuote {
  const last = q.regularMarketPrice ?? q.lastPrice ?? 0;
  const prevClose = q.regularMarketPreviousClose ?? q.previousPrice ?? last;
  const change = (last - prevClose);
  const changePct = prevClose ? (change / prevClose) * 100 : 0;
  return {
    instrument_token: keySymbol, // not applicable; keep symbol for reference
    last_price: Number(last) || 0,
    change: Number(change) || 0,
    change_percent: Number(changePct) || 0,
    volume: Number(q.regularMarketVolume ?? q.volume ?? 0) || 0,
    buy_quantity: 0,
    sell_quantity: 0,
    ohlc: {
      open: Number(q.regularMarketOpen ?? q.open ?? last) || 0,
      high: Number(q.regularMarketDayHigh ?? q.dayHigh ?? last) || 0,
      low: Number(q.regularMarketDayLow ?? q.dayLow ?? last) || 0,
      close: Number(prevClose) || 0,
    },
  };
}

async function getQuote(symbols: string[]): Promise<{[key: string]: StockQuote}> {
  if (symbols.length === 0) return {};
  const ySymbols = symbols.map(toYahooSymbol).join(',');
  const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(ySymbols)}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`FreeNSEData quote error: ${await resp.text()}`);
  const json = await resp.json();
  const results = (json?.quoteResponse?.result || []) as any[];
  const out: {[key: string]: StockQuote} = {};
  for (let i = 0; i < symbols.length; i++) {
    const key = symbols[i];
    const ySym = toYahooSymbol(key);
    const q = results.find(r => r.symbol === ySym);
    if (q) out[key] = fromYahooQuote(q, key);
  }
  return out;
}

export interface HistoricalCandle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

async function getHistoricalDaily(symbol: string, fromDate: string, toDate: string): Promise<HistoricalCandle[]> {
  const ySym = toYahooSymbol(symbol);

  // Convert YYYY-MM-DD dates to Unix timestamps (seconds since epoch)
  // Ensure dates are treated as UTC to avoid timezone issues
  const fromDateObj = new Date(fromDate + 'T00:00:00Z'); // Append T00:00:00Z to treat as UTC
  const toDateObj = new Date(toDate + 'T23:59:59Z');   // End of day for 'to' date in UTC

  const fromSec = Math.floor(fromDateObj.getTime() / 1000);
  const toSec = Math.floor(toDateObj.getTime() / 1000);

  console.log(`FreeNSEData: Fetching historical data for ${symbol}`);
  console.log(`  From Date (string): ${fromDate}, To Date (string): ${toDate}`);
  console.log(`  From Date (object): ${fromDateObj.toISOString()}, To Date (object): ${toDateObj.toISOString()}`);
  console.log(`  From Unix (seconds): ${fromSec}, To Unix (seconds): ${toSec}`);

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ySym)}?period1=${fromSec}&period2=${toSec}&interval=1d`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`FreeNSEData historical error: ${await resp.text()}`);
  const json = await resp.json();
  const result = json?.chart?.result?.[0];
  if (!result) return [];
  const t = result.timestamp || [];
  const o = result.indicators?.quote?.[0]?.open || [];
  const h = result.indicators?.quote?.[0]?.high || [];
  const l = result.indicators?.quote?.[0]?.low || [];
  const c = result.indicators?.quote?.[0]?.close || [];
  const v = result.indicators?.quote?.[0]?.volume || [];
  const out: HistoricalCandle[] = [];
  for (let i = 0; i < t.length; i++) {
    out.push({
      timestamp: (t[i] || 0) * 1000,
      open: Number(o[i] || 0),
      high: Number(h[i] || 0),
      low: Number(l[i] || 0),
      close: Number(c[i] || 0),
      volume: Number(v[i] || 0),
    });
  }
  return out;
}

export default { getQuote, getHistoricalDaily };
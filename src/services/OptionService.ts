// Utilities for options trading (simulation):
// - Build Zerodha/NFO tradingsymbol from inputs
// - Compute Black-Scholes theoretical price (European)

export type OptionSide = 'CALL' | 'PUT';

function monthToZerodhaMMM(date: Date): string {
  const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  return months[date.getUTCMonth()];
}

export function buildNFOTradingsymbol(underlying: string, expiryISO: string, strike: number, side: OptionSide): string {
  // underlying: NSE symbol (e.g., RELIANCE)
  // expiryISO: YYYY-MM-DD
  const d = new Date(expiryISO + 'T00:00:00Z');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mmm = monthToZerodhaMMM(d);
  const yy = String(d.getUTCFullYear()).slice(-2);
  // Format: SYMBOL + DD + MMM + YY + STRIKE + CE/PE
  const opt = side === 'CALL' ? 'CE' : 'PE';
  // Zerodha uses integer strikes for equities. Keep decimals only if needed.
  const strikeStr = Number.isInteger(strike) ? String(strike) : String(strike).replace(/\.0+$/, '');
  return `${underlying.toUpperCase()}${dd}${mmm}${yy}${strikeStr}${opt}`;
}

// Standard normal PDF and CDF for Black-Scholes
function phi(x: number): number { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI); }
function cnd(x: number): number {
  // Abramowitz and Stegun approximation
  const a1 = 0.319381530, a2 = -0.356563782, a3 = 1.781477937, a4 = -1.821255978, a5 = 1.330274429;
  const k = 1.0 / (1.0 + 0.2316419 * Math.abs(x));
  const poly = ((((a5 * k + a4) * k + a3) * k + a2) * k + a1) * k;
  const approx = 1.0 - phi(Math.abs(x)) * poly;
  return x >= 0 ? approx : 1 - approx;
}

export function blackScholesPrice(
  spot: number,
  strike: number,
  timeYears: number, // time to expiry in years
  rate: number,      // risk-free rate (e.g., 0.06 for 6%)
  vol: number,       // annualized volatility (e.g., 0.25 for 25%)
  side: OptionSide
): number {
  if (spot <= 0 || strike <= 0 || timeYears <= 0 || vol <= 0) return 0;
  const sqrtT = Math.sqrt(timeYears);
  const d1 = (Math.log(spot / strike) + (rate + 0.5 * vol * vol) * timeYears) / (vol * sqrtT);
  const d2 = d1 - vol * sqrtT;
  if (side === 'CALL') {
    return spot * cnd(d1) - strike * Math.exp(-rate * timeYears) * cnd(d2);
  }
  // PUT
  return strike * Math.exp(-rate * timeYears) * cnd(-d2) - spot * cnd(-d1);
}

export function yearFraction(from: Date, to: Date): number {
  const ms = to.getTime() - from.getTime();
  const days = ms / (1000 * 60 * 60 * 24);
  return Math.max(0, days) / 365.0;
}

// Derive a reasonable strike step based on underlying price
export function deriveStrikeStep(spot: number, symbol: string): number {
  const s = symbol.toUpperCase();
  // Simple heuristic; can be replaced with instrument metadata if available
  if (s.includes('BANKNIFTY') || s.includes('FINNIFTY') || s.includes('MIDCPNIFTY')) return 100;
  if (s.includes('NIFTY')) return 50;
  if (spot < 200) return 5;
  if (spot < 1000) return 10;
  if (spot < 5000) return 50;
  return 100;
}

function nextThursdayFrom(date: Date): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay(); // 0=Sun..6=Sat
  const diff = (4 - day + 7) % 7; // 4=Thu
  d.setUTCDate(d.getUTCDate() + (diff === 0 ? 7 : diff)); // next Thursday (not including today)
  return d;
}

function lastThursdayOfMonth(year: number, month0: number): Date {
  // month0: 0-11
  const lastDay = new Date(Date.UTC(year, month0 + 1, 0));
  const day = lastDay.getUTCDay();
  const diff = (day >= 4) ? (day - 4) : (day + 3); // distance back to Thursday
  lastDay.setUTCDate(lastDay.getUTCDate() - diff);
  return lastDay;
}

export function getSuggestedExpiries(reference?: Date): string[] {
  const now = reference ? new Date(reference) : new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const thisWeek = nextThursdayFrom(new Date(todayUTC));
  const nextWeek = nextThursdayFrom(new Date(thisWeek));
  const thisMonth = lastThursdayOfMonth(todayUTC.getUTCFullYear(), todayUTC.getUTCMonth());
  const nextMonthDate = new Date(Date.UTC(todayUTC.getUTCFullYear(), todayUTC.getUTCMonth() + 1, 1));
  const nextMonth = lastThursdayOfMonth(nextMonthDate.getUTCFullYear(), nextMonthDate.getUTCMonth());
  const toISO = (d: Date) => d.toISOString().split('T')[0];
  return [toISO(thisWeek), toISO(nextWeek), toISO(thisMonth), toISO(nextMonth)];
}
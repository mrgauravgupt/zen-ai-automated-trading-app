// Simple symbol <-> instrument_token mapping helper
// In production, load a full instruments master file and keep it updated.
import mapping from '../constants/instruments.json';

const symbolToToken: Record<string, string> = mapping as Record<string, string>;
const tokenToSymbol: Record<string, string> = Object.keys(symbolToToken).reduce((acc, sym) => {
  const token = symbolToToken[sym];
  if (token) acc[token] = sym;
  return acc;
}, {} as Record<string, string>);

export function toInstrumentToken(symbol: string): string | null {
  // Expect symbols like "NSE:RELIANCE"
  return symbolToToken[symbol] || null;
}

export function toInstrumentTokens(symbols: string[]): string[] {
  return symbols.map(s => toInstrumentToken(s)).filter((t): t is string => Boolean(t));
}

export function toSymbolFromToken(token: string): string | null {
  return tokenToSymbol[token] || null;
}
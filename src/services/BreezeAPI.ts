import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StockQuote } from './ZerodhaAPI';

export interface BreezeCredentials {
  appKey: string;
  secretKey: string;
  accessToken: string; // session/access token after OAuth
  baseUrl?: string; // optional override
}

class BreezeAPI {
  private credentials: BreezeCredentials | null = null;

  async setCredentials(creds: BreezeCredentials) {
    this.credentials = creds;
    await AsyncStorage.setItem('breeze_credentials', JSON.stringify(creds));
  }

  async getCredentials(): Promise<BreezeCredentials | null> {
    if (this.credentials) return this.credentials;
    const stored = await AsyncStorage.getItem('breeze_credentials');
    if (!stored) return null;
    this.credentials = JSON.parse(stored);
    return this.credentials;
  }

  private async headers() {
    const creds = await this.getCredentials();
    if (!creds) throw new Error('Breeze credentials not set');
    return {
      'Content-Type': 'application/json',
      'X-API-KEY': creds.appKey, // header names may differ per latest docs
      'X-CLIENT-SECRET': creds.secretKey, // adjust if required
      'Authorization': `Bearer ${creds.accessToken}`,
    } as Record<string, string>;
  }

  private async base(): Promise<string> {
    const creds = await this.getCredentials();
    return creds?.baseUrl || 'https://api.icicidirect.com/breezeapi/api/v1';
  }

  // --- Market Data ---------------------------------------------------------
  // NOTE: As a safe default, we fall back to FreeNSEData while endpoints are configured.
  async getQuote(symbols: string[]): Promise<{ [key: string]: StockQuote }> {
    try {
      // TODO: Replace with Breeze quote endpoint per docs
      // Example (pseudo): GET /market/quotes?symbols=RELIANCE.NS,INFY.NS
      // const url = `${await this.base()}/market/quotes?symbols=${encodeURIComponent(symbols.join(','))}`;
      // const resp = await fetch(url, { headers: await this.headers() });
      // const json = await resp.json();
      // ... map to StockQuote
      throw new Error('Breeze quote endpoint not configured; using fallback');
    } catch (e) {
      console.warn(String(e));
      const { default: FreeNSEData } = await import('./FreeNSEData');
      return FreeNSEData.getQuote(symbols);
    }
  }

  async getHistoricalDaily(symbol: string, fromDate: string, toDate: string) {
    try {
      // TODO: Replace with Breeze historical OHLC endpoint per docs
      // Example (pseudo): GET /market/historical/ohlc?symbol=RELIANCE&interval=1day&from=&to=
      throw new Error('Breeze historical endpoint not configured; using fallback');
    } catch (e) {
      console.warn(String(e));
      const { default: FreeNSEData } = await import('./FreeNSEData');
      return FreeNSEData.getHistoricalDaily(symbol, fromDate, toDate);
    }
  }

  // WebSocket placeholder
  connectWebSocket(_onMessage: (data: any) => void, _onError: (error: any) => void) {
    console.warn('Breeze WebSocket not implemented');
  }
}

export default new BreezeAPI();
import AsyncStorage from '@react-native-async-storage/async-storage';
// Use React Native's global WebSocket; do not import Node 'ws' in RN environment

export interface ZerodhaCredentials {
  apiKey: string;
  apiSecret: string;
  accessToken: string;
}

export interface StockQuote {
  instrument_token: string;
  last_price: number;
  change: number;
  change_percent: number;
  volume: number;
  buy_quantity: number;
  sell_quantity: number;
  ohlc: {
    open: number;
    high: number;
    low: number;
    close: number;
  };
}

export interface OrderRequest {
  tradingsymbol: string;
  exchange: string;
  transaction_type: 'BUY' | 'SELL';
  order_type: 'MARKET' | 'LIMIT' | 'SL' | 'SL-M';
  quantity: number;
  price?: number;
  trigger_price?: number;
  product: 'CNC' | 'MIS' | 'NRML';
  validity: 'DAY' | 'IOC';
}

export interface Position {
  tradingsymbol: string;
  exchange: string;
  instrument_token: string;
  product: string;
  quantity: number;
  overnight_quantity: number;
  multiplier: number;
  average_price: number;
  close_price: number;
  last_price: number;
  value: number;
  pnl: number;
  m2m: number;
  unrealised: number;
  realised: number;
}

class ZerodhaAPI {
  private baseUrl = 'https://api.kite.trade';
  private credentials: ZerodhaCredentials | null = null;
  private websocket: WebSocket | null = null;

  async setCredentials(credentials: ZerodhaCredentials) {
    this.credentials = credentials;
    await AsyncStorage.setItem('zerodha_credentials', JSON.stringify(credentials));
  }

  async getCredentials(): Promise<ZerodhaCredentials | null> {
    if (this.credentials) {
      return this.credentials;
    }

    const stored = await AsyncStorage.getItem('zerodha_credentials');
    if (stored) {
      this.credentials = JSON.parse(stored);
      return this.credentials;
    }

    return null;
  }

  private async makeRequest(endpoint: string, method = 'GET', data?: any) {
    const credentials = await this.getCredentials();
    if (!credentials) {
      throw new Error('Zerodha credentials not found');
    }

    const headers = {
      'Authorization': `token ${credentials.apiKey}:${credentials.accessToken}`,
      'Content-Type': 'application/json',
    };

    const config: RequestInit = {
      method,
      headers,
    };

    if (data) {
      config.body = JSON.stringify(data);
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, config);
    
    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Zerodha API Error: ${error}`);
    }

    return response.json();
  }

  async getProfile() {
    return this.makeRequest('/user/profile');
  }

  async getQuote(instruments: string[]): Promise<{[key: string]: StockQuote}> {
    const instrumentList = instruments.join(',');
    return this.makeRequest(`/quote?i=${instrumentList}`);
  }

  // Option chain / option quote helpers (uses same /quote endpoint with NFO:<tradingsymbol>)
  async getOptionQuote(nfoTradingsymbols: string[]): Promise<any> {
    const params = nfoTradingsymbols.map(ts => `i=NFO:${encodeURIComponent(ts)}`).join('&');
    return this.makeRequest(`/quote?${params}`);
  }

  async getOHLC(instruments: string[]) {
    const instrumentList = instruments.join(',');
    return this.makeRequest(`/quote/ohlc?i=${instrumentList}`);
  }

  async getHistoricalData(
    instrument_token: string,
    interval: string,
    from: string,
    to: string,
    continuous = false,
    oi = false,
  ) {
    const params = new URLSearchParams({
      interval,
      from,
      to,
      continuous: continuous.toString(),
      oi: oi.toString(),
    });

    return this.makeRequest(`/instruments/historical/${instrument_token}?${params}`);
  }

  async placeOrder(orderData: OrderRequest) {
    return this.makeRequest('/orders/regular', 'POST', orderData);
  }

  async modifyOrder(orderId: string, orderData: Partial<OrderRequest>) {
    return this.makeRequest(`/orders/regular/${orderId}`, 'PUT', orderData);
  }

  async cancelOrder(orderId: string) {
    return this.makeRequest(`/orders/regular/${orderId}`, 'DELETE');
  }

  async getOrders() {
    return this.makeRequest('/orders');
  }

  async getPositions(): Promise<{net: Position[], day: Position[]}> {
    return this.makeRequest('/portfolio/positions');
  }

  async getHoldings() {
    return this.makeRequest('/portfolio/holdings');
  }

  async getMargins() {
    return this.makeRequest('/user/margins');
  }

  // Real-time data streaming (Kite Ticker scaffolding)
  connectWebSocket(onMessage: (data: any) => void, onError: (error: any) => void) {
    const credentials = this.credentials;
    if (!credentials) {
      throw new Error('Zerodha credentials not found');
    }

    try {
      const wsUrl = `wss://ws.kite.trade?api_key=${credentials.apiKey}&access_token=${credentials.accessToken}`;
      this.websocket = new WebSocket(wsUrl);

      this.websocket.onopen = () => {
        // Connection opened
        // Subscriptions are sent via subscribeToInstruments()
      };

      this.websocket.onmessage = (event) => {
        // Market data is binary; order updates/messages are JSON text
        try {
          if (typeof event.data === 'string') {
            const data = JSON.parse(event.data);
            onMessage(data);
            return;
          }
          // Binary frame parsing (ltp/quote/full). Prices are in paise.
          const buf = event.data as ArrayBuffer;
          const view = new DataView(buf);
          let offset = 0;
          const packets = view.getInt16(offset, false); // big endian
          offset += 2;
          const ticks: any[] = [];
          for (let p = 0; p < packets; p++) {
            const packetLen = view.getInt16(offset, false);
            offset += 2;
            const start = offset;

            // instrument_token (int32)
            const instrument_token = view.getInt32(offset, false).toString();
            offset += 4;

            // Determine mode by packetLen
            if (packetLen === 8) {
              // ltp: only last_price
              const last_price = view.getInt32(offset, false) / 100;
              offset += 4;
              ticks.push({ instrument_token, last_price });
            } else if (packetLen === 44) {
              // quote
              const last_price = view.getInt32(offset, false) / 100; offset += 4;
              const last_quantity = view.getInt32(offset, false); offset += 4;
              const average_price = view.getInt32(offset, false) / 100; offset += 4;
              const volume = view.getInt32(offset, false); offset += 4;
              const buy_quantity = view.getInt32(offset, false); offset += 4;
              const sell_quantity = view.getInt32(offset, false); offset += 4;
              const open = view.getInt32(offset, false) / 100; offset += 4;
              const high = view.getInt32(offset, false) / 100; offset += 4;
              const low = view.getInt32(offset, false) / 100; offset += 4;
              const close = view.getInt32(offset, false) / 100; offset += 4;
              ticks.push({ instrument_token, last_price, last_quantity, average_price, volume, buy_quantity, sell_quantity, ohlc: { open, high, low, close } });
            } else if (packetLen === 184) {
              // full: includes additional fields and market depth; we’ll parse core fields like quote
              const last_price = view.getInt32(offset, false) / 100; offset += 4;
              const last_quantity = view.getInt32(offset, false); offset += 4;
              const average_price = view.getInt32(offset, false) / 100; offset += 4;
              const volume = view.getInt32(offset, false); offset += 4;
              const buy_quantity = view.getInt32(offset, false); offset += 4;
              const sell_quantity = view.getInt32(offset, false); offset += 4;
              const open = view.getInt32(offset, false) / 100; offset += 4;
              const high = view.getInt32(offset, false) / 100; offset += 4;
              const low = view.getInt32(offset, false) / 100; offset += 4;
              const close = view.getInt32(offset, false) / 100; offset += 4;
              // Skip the rest (timestamps, OI, depth) for now
              offset = start + packetLen;
              ticks.push({ instrument_token, last_price, last_quantity, average_price, volume, buy_quantity, sell_quantity, ohlc: { open, high, low, close } });
            } else {
              // Unknown packet; skip
              offset = start + packetLen;
            }
          }
          if (ticks.length) onMessage({ ticks });
        } catch (e) {
          // Ignore parse errors
        }
      };

      this.websocket.onerror = (err) => {
        onError(err);
      };

      this.websocket.onclose = () => {
        // Auto-clean
        this.websocket = null;
      };
    } catch (error) {
      onError(error);
    }
  }

  subscribeToInstruments(instruments: string[], mode: 'ltp' | 'quote' | 'full' = 'quote') {
    if (!this.websocket) {
      throw new Error('WebSocket not connected');
    }

    try {
      // Convert symbols (e.g., NSE:INFY) to instrument tokens
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { toInstrumentTokens } = require('./Instruments');
      const tokens: string[] = toInstrumentTokens(instruments);
      if (tokens.length === 0) return;

      // Subscribe and set mode using documented format
      this.websocket.send(JSON.stringify({ a: 'subscribe', v: tokens.map(t => Number(t)) }));
      this.websocket.send(JSON.stringify({ a: 'mode', v: [mode, tokens.map(t => Number(t))] }));
    } catch (e) {
      // Fallback: attempt to send originals (if already tokens)
      const numeric = instruments.map((id) => Number(id)).filter(n => !Number.isNaN(n));
      if (numeric.length) {
        this.websocket.send(JSON.stringify({ a: 'subscribe', v: numeric }));
        this.websocket.send(JSON.stringify({ a: 'mode', v: [mode, numeric] }));
      }
    }
  }

  disconnectWebSocket() {
    if (this.websocket) {
      this.websocket.close();
      this.websocket = null;
    }
  }

  // Utility methods for trading
  async placeBuyOrder(
    symbol: string,
    quantity: number,
    price?: number,
    orderType: 'MARKET' | 'LIMIT' = 'MARKET',
  ) {
    const orderData: OrderRequest = {
      tradingsymbol: symbol,
      exchange: 'NSE',
      transaction_type: 'BUY',
      order_type: orderType,
      quantity,
      product: 'MIS', // Margin Intraday Settlement
      validity: 'DAY',
    };

    if (orderType === 'LIMIT' && price) {
      orderData.price = price;
    }

    return this.placeOrder(orderData);
  }

  async placeSellOrder(
    symbol: string,
    quantity: number,
    price?: number,
    orderType: 'MARKET' | 'LIMIT' = 'MARKET',
  ) {
    const orderData: OrderRequest = {
      tradingsymbol: symbol,
      exchange: 'NSE',
      transaction_type: 'SELL',
      order_type: orderType,
      quantity,
      product: 'MIS',
      validity: 'DAY',
    };

    if (orderType === 'LIMIT' && price) {
      orderData.price = price;
    }

    return this.placeOrder(orderData);
  }

  async placeStopLossOrder(
    symbol: string,
    quantity: number,
    triggerPrice: number,
    transactionType: 'BUY' | 'SELL' = 'SELL',
  ) {
    const orderData: OrderRequest = {
      tradingsymbol: symbol,
      exchange: 'NSE',
      transaction_type: transactionType,
      order_type: 'SL-M', // Stop Loss Market
      quantity,
      trigger_price: triggerPrice,
      product: 'MIS',
      validity: 'DAY',
    };

    return this.placeOrder(orderData);
  }

  async placeTakeProfitOrder(
    symbol: string,
    quantity: number,
    price: number,
    transactionType: 'BUY' | 'SELL' = 'SELL',
  ) {
    const orderData: OrderRequest = {
      tradingsymbol: symbol,
      exchange: 'NSE',
      transaction_type: transactionType,
      order_type: 'LIMIT',
      quantity,
      price,
      product: 'MIS',
      validity: 'DAY',
    };

    return this.placeOrder(orderData);
  }
}

export default new ZerodhaAPI();
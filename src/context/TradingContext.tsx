import React, {createContext, useContext, useEffect, useState} from 'react';
import ZerodhaAPI, {Position, StockQuote} from '../services/ZerodhaAPI';
import {CandlestickData} from '../services/PatternAnalysis';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface SimOrder {
  id: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  priceType: 'MARKET' | 'LIMIT';
  price?: number;
  quantity: number;
  timestamp: number;
}

interface SimPosition {
  symbol: string;
  quantity: number; // positive for net long, negative for net short
  avgPrice: number;
}

interface TradingContextType {
  positions: Position[];
  watchlist: string[];
  quotes: {[key: string]: StockQuote};
  refreshPositions: () => Promise<void>;
  addToWatchlist: (symbol: string) => void;
  removeFromWatchlist: (symbol: string) => void;
  getHistoricalData: (symbol: string, days: number) => Promise<CandlestickData[]>;
  loading: boolean;
  // Market data provider
  marketDataProvider: 'zerodha' | 'free' | 'breeze';
  setMarketDataProvider: (v: 'zerodha' | 'free' | 'breeze') => void;
  // Paper trading
  isPaperTrading: boolean;
  setPaperTrading: (v: boolean) => void;
  simulatedOrders: SimOrder[];
  simulatedPositions: SimPosition[];
  placeSimulatedOrder: (order: Omit<SimOrder, 'id' | 'timestamp'>) => void;
  getSimulatedPnL: (symbol: string) => number;
}

const TradingContext = createContext<TradingContextType | undefined>(undefined);

export function TradingProvider({children}: {children: React.ReactNode}) {
  const [positions, setPositions] = useState<Position[]>([]);
  const [watchlist, setWatchlist] = useState<string[]>([
    'NSE:RELIANCE',
    'NSE:TCS',
    'NSE:INFY',
    'NSE:HDFCBANK',
    'NSE:ICICIBANK',
  ]);
  const [quotes, setQuotes] = useState<{[key: string]: StockQuote}>({});
  const [loading, setLoading] = useState(false);

  // Market data provider: 'zerodha' | 'free'
  const [marketDataProvider, setMarketDataProvider] = useState<'zerodha' | 'free' | 'breeze'>('zerodha');

  // Paper trading state
  const [isPaperTrading, setIsPaperTrading] = useState<boolean>(true);
  const [simulatedOrders, setSimulatedOrders] = useState<SimOrder[]>([]);
  const [simulatedPositions, setSimulatedPositions] = useState<SimPosition[]>([]);

  useEffect(() => {
    // Load persisted settings and paper trading state
    (async () => {
      try {
        const [mode, orders, positions, provider] = await Promise.all([
          AsyncStorage.getItem('paper_trading_mode'),
          AsyncStorage.getItem('paper_trading_orders'),
          AsyncStorage.getItem('paper_trading_positions'),
          AsyncStorage.getItem('market_data_provider'),
        ]);
        if (mode) setIsPaperTrading(mode === 'true');
        if (orders) setSimulatedOrders(JSON.parse(orders));
        if (positions) setSimulatedPositions(JSON.parse(positions));
        if (provider === 'zerodha' || provider === 'free' || provider === 'breeze') setMarketDataProvider(provider as any);
      } catch {}
    })();

    refreshPositions();
    subscribeToQuotes();

    // Refresh positions every 30 seconds
    const interval = setInterval(refreshPositions, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    AsyncStorage.setItem('paper_trading_mode', String(isPaperTrading)).catch(() => {});
  }, [isPaperTrading]);

  useEffect(() => {
    AsyncStorage.setItem('paper_trading_orders', JSON.stringify(simulatedOrders)).catch(() => {});
  }, [simulatedOrders]);

  useEffect(() => {
    AsyncStorage.setItem('paper_trading_positions', JSON.stringify(simulatedPositions)).catch(() => {});
  }, [simulatedPositions]);

  async function refreshPositions() {
    try {
      setLoading(true);
      const positionsData = await ZerodhaAPI.getPositions();
      setPositions([...positionsData.net, ...positionsData.day]);
    } catch (error) {
      console.error('Failed to refresh positions:', error);
    } finally {
      setLoading(false);
    }
  }

  function addToWatchlist(symbol: string) {
    if (!watchlist.includes(symbol)) {
      setWatchlist(prev => [...prev, symbol]);
    }
  }

  function removeFromWatchlist(symbol: string) {
    setWatchlist(prev => prev.filter(s => s !== symbol));
  }

  async function subscribeToQuotes() {
    try {
      // Initial snapshot via chosen provider
      if (marketDataProvider === 'free') {
        const { default: FreeNSEData } = await import('../services/FreeNSEData');
        const q = await FreeNSEData.getQuote(watchlist);
        setQuotes(q);
      } else if (marketDataProvider === 'breeze') {
        const { default: BreezeAPI } = await import('../services/BreezeAPI');
        const q = await BreezeAPI.getQuote(watchlist);
        setQuotes(q);
      } else {
        const quotesData = await ZerodhaAPI.getQuote(watchlist);
        setQuotes(quotesData);
      }

      // If Zerodha, attempt streaming; else poll only
      if (marketDataProvider === 'zerodha') {
        try {
          ZerodhaAPI.connectWebSocket(
            (data) => {
              try {
                const ticks = (data && (data.ticks || data.data || [])) as any[];
                if (Array.isArray(ticks) && ticks.length > 0) {
                  // eslint-disable-next-line @typescript-eslint/no-var-requires
                  const { toSymbolFromToken } = require('../services/Instruments');
                  setQuotes(prev => {
                    const merged = { ...prev } as any;
                    for (const t of ticks) {
                      const sym = toSymbolFromToken(String(t.instrument_token));
                      if (!sym) continue;
                      merged[sym] = {
                        instrument_token: String(t.instrument_token),
                        last_price: t.last_price ?? merged[sym]?.last_price ?? 0,
                        change: t.change ?? merged[sym]?.change ?? 0,
                        change_percent: t.change_percent ?? merged[sym]?.change_percent ?? 0,
                        volume: t.volume ?? merged[sym]?.volume ?? 0,
                        buy_quantity: t.buy_quantity ?? merged[sym]?.buy_quantity ?? 0,
                        sell_quantity: t.sell_quantity ?? merged[sym]?.sell_quantity ?? 0,
                        ohlc: t.ohlc ?? merged[sym]?.ohlc ?? { open: 0, high: 0, low: 0, close: 0 },
                      };
                    }
                    return merged;
                  });
                }
              } catch {}
            },
            (err) => {
              console.warn('WebSocket error; falling back to polling', err);
            }
          );
          ZerodhaAPI.subscribeToInstruments(watchlist);
        } catch (wsError) {
          console.warn('WebSocket connect failed; using polling', wsError);
        }
      }

      const poll = async () => {
        try {
          if (marketDataProvider === 'free') {
            const { default: FreeNSEData } = await import('../services/FreeNSEData');
            const data = await FreeNSEData.getQuote(watchlist);
            setQuotes(prev => ({...prev, ...data}));
          } else if (marketDataProvider === 'breeze') {
            const { default: BreezeAPI } = await import('../services/BreezeAPI');
            const data = await BreezeAPI.getQuote(watchlist);
            setQuotes(prev => ({...prev, ...data}));
          } else {
            const data = await ZerodhaAPI.getQuote(watchlist);
            setQuotes(prev => ({...prev, ...data}));
          }
        } catch (e) {
          console.error('Quote poll failed:', e);
        }
      };
      setInterval(poll, 5000);
    } catch (error) {
      console.error('Failed to subscribe to quotes:', error);
    }
  }

  async function getHistoricalData(symbol: string, days: number): Promise<CandlestickData[]> {
    try {
      if (marketDataProvider === 'free') {
        const { default: FreeNSEData } = await import('../services/FreeNSEData');
        const candles = await FreeNSEData.getHistoricalDaily(symbol, days);
        return candles.map(c => ({
          timestamp: c.timestamp,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
          volume: c.volume,
        }));
      } else if (marketDataProvider === 'breeze') {
        const { default: BreezeAPI } = await import('../services/BreezeAPI');
        const candles = await BreezeAPI.getHistoricalDaily(symbol, days);
        return candles.map(c => ({
          timestamp: c.timestamp,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
          volume: c.volume,
        }));
      }

      const to = new Date().toISOString().split('T')[0];
      const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      // Properly map to instrument token
      const { toInstrumentToken } = await import('../services/Instruments');
      const token = toInstrumentToken(symbol);
      if (!token) {
        console.warn(`No instrument token mapping for ${symbol}`);
        return [];
      }

      const response = await ZerodhaAPI.getHistoricalData(
        token,
        'day',
        from,
        to
      );

      return response.data.candles.map((candle: any) => ({
        timestamp: new Date(candle[0]).getTime(),
        open: candle[1],
        high: candle[2],
        low: candle[3],
        close: candle[4],
        volume: candle[5],
      }));
    } catch (error) {
      console.error('Failed to get historical data:', error);
      return [];
    }
  }

  // Paper trading helpers
  function placeSimulatedOrder(order: Omit<SimOrder, 'id' | 'timestamp'>) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const timestamp = Date.now();
    const finalOrder: SimOrder = { id, timestamp, ...order };
    setSimulatedOrders(prev => [finalOrder, ...prev]);

    // Update positions (simple FIFO-less running avg)
    setSimulatedPositions(prev => {
      const existing = prev.find(p => p.symbol === order.symbol);
      const price = order.priceType === 'MARKET' ? (quotes[order.symbol]?.last_price || order.price || 0) : (order.price || 0);
      const qty = order.side === 'BUY' ? order.quantity : -order.quantity;
      if (!existing) {
        return [...prev, { symbol: order.symbol, quantity: qty, avgPrice: price }];
      }
      const newQty = existing.quantity + qty;
      let newAvg = existing.avgPrice;
      if ((existing.quantity >= 0 && qty > 0) || (existing.quantity <= 0 && qty < 0)) {
        // Adding to same side position: recalc avg
        newAvg = (existing.avgPrice * Math.abs(existing.quantity) + price * Math.abs(qty)) / (Math.abs(existing.quantity) + Math.abs(qty));
      } else if (newQty === 0) {
        newAvg = 0;
      }
      const updated = { ...existing, quantity: newQty, avgPrice: newAvg };
      return prev.map(p => p.symbol === order.symbol ? updated : p);
    });
  }

  function getSimulatedPnL(symbol: string): number {
    const pos = simulatedPositions.find(p => p.symbol === symbol);
    const last = quotes[symbol]?.last_price || 0;
    if (!pos || pos.quantity === 0) return 0;
    // Unrealized PnL: (last - avg) * qty
    return (last - pos.avgPrice) * pos.quantity;
  }

  return (
    <TradingContext.Provider value={{
      positions,
      watchlist,
      quotes,
      refreshPositions,
      addToWatchlist,
      removeFromWatchlist,
      getHistoricalData,
      loading,
      marketDataProvider,
      setMarketDataProvider: (v: 'zerodha' | 'free' | 'breeze') => {
        setMarketDataProvider(v);
        AsyncStorage.setItem('market_data_provider', v).catch(() => {});
      },
      isPaperTrading,
      setPaperTrading: setIsPaperTrading,
      simulatedOrders,
      simulatedPositions,
      placeSimulatedOrder,
      getSimulatedPnL,
    }}>
      {children}
    </TradingContext.Provider>
  );
}

export function useTrading() {
  const context = useContext(TradingContext);
  if (context === undefined) {
    throw new Error('useTrading must be used within a TradingProvider');
  }
  return context;
}
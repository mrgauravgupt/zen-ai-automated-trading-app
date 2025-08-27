import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, ScrollView, Alert, StyleSheet } from 'react-native';
import { Card, Title, Paragraph, TextInput, Button, RadioButton, Chip, Divider, Text, Switch, Portal, Dialog } from 'react-native-paper';
import { useTrading } from '../context/TradingContext';
import PatternAnalysisService, { CandlestickData, PatternResult } from '../services/PatternAnalysis';
import ZerodhaAPI from '../services/ZerodhaAPI';

/**
 * AutoTraderScreen
 * - Enter symbols manually (comma-separated)
 * - Configure TP/SL percentages
 * - Entry rules: overall recommendation with min confidence or specific patterns
 * - Choose provider (free or zerodha)
 * - Start/Stop automation; show actionable signals with Execute Test / Execute Live buttons
 * - Simulated mode auto-closes positions at TP/SL thresholds by placing opposite simulated orders
 */

type EntryMode = 'overall' | 'pattern';

type ProviderMode = 'free' | 'zerodha';

type TradeSignal = {
  id: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  confidence: number;
  topPattern?: PatternResult | null;
  patterns: PatternResult[]; // full list for detail rendering
  voteScore?: number; // [-1,1] only in pattern mode
  bullishCount?: number;
  bearishCount?: number;
  ltp: number;
  tpPrice: number;
  slPrice: number;
  timestamp: number;
};

type TradeLogEntry = {
  id: string;
  action: 'ENTRY' | 'EXIT';
  mode: 'sim' | 'live';
  provider: ProviderMode;
  symbol: string;
  side: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  timestamp: number;
  pnlPct?: number;
  reason?: 'TP' | 'SL' | 'Manual';
};

const DEFAULT_TP = 2; // %
const DEFAULT_SL = 1; // %
const DEFAULT_CONF = 60; // %

function normalizeSymbols(input: string): string[] {
  return input
    .split(',')
    .map(s => s.trim().toUpperCase())
    .filter(Boolean)
    .map(s => (s.includes(':') ? s : `NSE:${s}`));
}

function computeTpSl(entry: number, side: 'BUY' | 'SELL', tpPct: number, slPct: number) {
  const tp = side === 'BUY' ? entry * (1 + tpPct / 100) : entry * (1 - tpPct / 100);
  const sl = side === 'BUY' ? entry * (1 - slPct / 100) : entry * (1 + slPct / 100);
  return { tp, sl };
}

const AutoTraderScreen: React.FC = () => {
  const {
    quotes,
    getHistoricalData,
    placeSimulatedOrder,
    setMarketDataProvider,
    setPaperTrading,
    simulatedPositions,
  } = useTrading();

  // Inputs
  const [symbolsText, setSymbolsText] = useState<string>('NSE:RELIANCE, NSE:TCS, NSE:INFY');
  const [tpPct, setTpPct] = useState<string>(String(DEFAULT_TP));
  const [slPct, setSlPct] = useState<string>(String(DEFAULT_SL));
  const [qty, setQty] = useState<string>('1');

  // Entry rules
  const [entryMode, setEntryMode] = useState<EntryMode>('overall');
  const [minConfidence, setMinConfidence] = useState<string>(String(DEFAULT_CONF));
  const knownPatterns = [
    'Head and Shoulders',
    'Ascending Triangle',
    'Descending Triangle',
    'Doji',
    'Hammer',
    'bullish Engulfing',
    'bearish Engulfing',
  ];
  const [selectedPatterns, setSelectedPatterns] = useState<string[]>(['Ascending Triangle','Hammer','bullish Engulfing']);
  const togglePattern = (name: string) => {
    setSelectedPatterns(prev => prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]);
  };

  // Global pattern settings (same for all)
  const [patternSettingsVisible, setPatternSettingsVisible] = useState(false);
  const [patternMinConfidence, setPatternMinConfidence] = useState<string>(String(DEFAULT_CONF));
  const [patternVoteThreshold, setPatternVoteThreshold] = useState<string>('0.2'); // weighted bullish - bearish

  // Provider and automation
  const [provider, setProvider] = useState<ProviderMode>('free'); // controls data provider
  const [autoTrade, setAutoTrade] = useState<boolean>(false);
  const [autoCloseSim, setAutoCloseSim] = useState<boolean>(true);
  const [running, setRunning] = useState<boolean>(false);
  const [intervalSec, setIntervalSec] = useState<string>('10');

  // Signals
  const [signals, setSignals] = useState<TradeSignal[]>([]);
  const [tradeLog, setTradeLog] = useState<TradeLogEntry[]>([]);
  const lastAlertedRef = useRef<Set<string>>(new Set());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const logEntry = (entry: TradeLogEntry) => {
    setTradeLog(prev => [entry, ...prev].slice(0, 25)); // keep latest 25
  };

  const symbols = useMemo(() => normalizeSymbols(symbolsText), [symbolsText]);

  // Apply provider and ensure paper trading switch is available (we'll ask user to pick on execution)
  useEffect(() => {
    setMarketDataProvider(provider);
  }, [provider, setMarketDataProvider]);

  // Scanning logic
  const analyzeOne = useCallback(async (symbol: string): Promise<TradeSignal | null> => {
    try {
      const candles: CandlestickData[] = await getHistoricalData(symbol, 60);
      if (!candles || candles.length < 30) return null;
      const analysis = PatternAnalysisService.analyzeStock(candles);

      // Determine if this yields a trade per selected entry mode
      const rec = analysis.recommendation; // 'buy' | 'sell' | 'hold'
      const conf = analysis.confidence || 0;
      const ltp = quotes[symbol]?.last_price || candles[candles.length - 1].close || 0;
      const topPattern = analysis.patterns[0] || null;

      let side: 'BUY' | 'SELL' | null = null; // decide below
      if (entryMode === 'overall') {
        if (conf >= Number(minConfidence) && (rec === 'buy' || rec === 'sell')) {
          side = rec === 'buy' ? 'BUY' : 'SELL';
        }
      } else {
        // pattern mode (multi-select) with weighted vote and global min confidence
        const wanted = selectedPatterns.map(w => w.toLowerCase());
        const considered = analysis.patterns.filter(p => wanted.some(w => p.name.toLowerCase().includes(w)) && p.confidence >= Number(patternMinConfidence));

        // weights: all equal (1.0) per requirement
        let bullish = 0;
        let bearish = 0;
        for (const p of considered) {
          if (p.type === 'bullish') bullish += 1;
          if (p.type === 'bearish') bearish += 1;
        }
        const total = bullish + bearish;
        const score = total > 0 ? (bullish - bearish) / total : 0; // range [-1, 1]
        const thr = Number(patternVoteThreshold) || 0.2;
        if (score >= thr) side = 'BUY';
        else if (-score >= thr) side = 'SELL';
        else side = null;

        if (!side) return null;

        const { tp, sl } = computeTpSl(ltp, side, Number(tpPct), Number(slPct));
        return {
          id: `${symbol}-${Date.now()}`,
          symbol,
          side,
          confidence: conf,
          topPattern,
          patterns: analysis.patterns,
          voteScore: score,
          bullishCount: bullish,
          bearishCount: bearish,
          ltp,
          tpPrice: tp,
          slPrice: sl,
          timestamp: Date.now(),
        };
      }

      // overall-mode return
      if (!side) return null;
      const { tp, sl } = computeTpSl(ltp, side, Number(tpPct), Number(slPct));
      return {
        id: `${symbol}-${Date.now()}`,
        symbol,
        side,
        confidence: conf,
        topPattern,
        patterns: analysis.patterns,
        ltp,
        tpPrice: tp,
        slPrice: sl,
        timestamp: Date.now(),
      };
    } catch (e) {
      return null;
    }
  }, [entryMode, minConfidence, selectedPatterns, patternMinConfidence, patternVoteThreshold, quotes, slPct, tpPct, getHistoricalData]);

  const scanOnce = useCallback(async () => {
    const found: TradeSignal[] = [];
    for (const sym of symbols) {
      const sig = await analyzeOne(sym);
      if (sig) {
        found.push(sig);
        const key = `${sym}-${sig.side}-${Math.round(sig.ltp)}`;
        if (!lastAlertedRef.current.has(key)) {
          lastAlertedRef.current.add(key);
          Alert.alert('Trade Signal', `${sym} ${sig.side}\nLTP: ${sig.ltp.toFixed(2)}\nTP: ${sig.tpPrice.toFixed(2)}  SL: ${sig.slPrice.toFixed(2)}`);
        }
        // Auto trade execution when enabled
        if (autoTrade) {
          if (provider === 'free') {
            await executeSim(sig);
          } else {
            await executeLive(sig);
          }
        }
      }
    }
    setSignals(found);
  }, [symbols, analyzeOne, autoTrade, provider]);

  const start = async () => {
    if (running) return;
    setRunning(true);
    // Use free provider by default for safety unless user picked zerodha
    setMarketDataProvider(provider);
    // Do not force paper trading here; user can click Test/Live buttons per signal
    await scanOnce();
    const sec = Math.max(5, Number(intervalSec) || 10);
    timerRef.current = setInterval(scanOnce, sec * 1000);
  };

  const stop = () => {
    setRunning(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  // Simulated auto-close at TP/SL thresholds + P&L alert
  useEffect(() => {
    if (!autoCloseSim) return;
    const check = () => {
      try {
        for (const pos of simulatedPositions) {
          const symbol = pos.symbol;
          if (!symbols.includes(symbol)) continue;
          const last = quotes[symbol]?.last_price || 0;
          if (!last || pos.quantity === 0) continue;
          const side = pos.quantity > 0 ? 'BUY' as const : 'SELL' as const;
          const { tp, sl } = computeTpSl(pos.avgPrice || last, side, Number(tpPct), Number(slPct));
          const hitTp = side === 'BUY' ? last >= tp : last <= tp;
          const hitSl = side === 'BUY' ? last <= sl : last >= sl;
          if (hitTp || hitSl) {
            const closeQty = Math.abs(pos.quantity);
            const opposite = side === 'BUY' ? 'SELL' : 'BUY';
            placeSimulatedOrder({ symbol, side: opposite, priceType: 'MARKET', price: last, quantity: closeQty });
            const entry = pos.avgPrice || last;
            const pnlPer = side === 'BUY' ? ((last - entry) / entry) * 100 : ((entry - last) / entry) * 100;
            logEntry({
              id: `${symbol}-${Date.now()}-sim-exit`,
              action: 'EXIT',
              mode: 'sim',
              provider: 'free',
              symbol,
              side: opposite,
              quantity: closeQty,
              price: last,
              timestamp: Date.now(),
              pnlPct: pnlPer,
              reason: hitTp ? 'TP' : 'SL',
            });
            Alert.alert('Simulated Exit', `${symbol} ${opposite} to close @ ~${last.toFixed(2)} (${hitTp ? 'TP' : 'SL'})\nP&L: ${pnlPer.toFixed(2)}%`);
          }
        }
      } catch {}
    };
    const iv = setInterval(check, 3000);
    return () => clearInterval(iv);
  }, [autoCloseSim, simulatedPositions, quotes, symbols, tpPct, slPct, placeSimulatedOrder]);

  // Execute actions
  const executeSim = async (sig: TradeSignal) => {
    try {
      setPaperTrading(true);
      const quantity = Number(qty) || 1;
      placeSimulatedOrder({ symbol: sig.symbol, side: sig.side, priceType: 'MARKET', price: sig.ltp, quantity });
      logEntry({
        id: `${sig.symbol}-${Date.now()}-sim-entry`,
        action: 'ENTRY',
        mode: 'sim',
        provider: 'free',
        symbol: sig.symbol,
        side: sig.side,
        quantity,
        price: sig.ltp,
        timestamp: Date.now(),
      });
      Alert.alert('Simulated', `${sig.symbol} ${sig.side} submitted @ ~${sig.ltp.toFixed(2)}`);
    } catch (e: any) {
      Alert.alert('Sim Failed', e?.message || String(e));
    }
  };

  const executeLive = async (sig: TradeSignal) => {
    try {
      // Safety: set provider to zerodha if not already
      setMarketDataProvider('zerodha');
      setPaperTrading(false);

      const tradingsymbol = sig.symbol.split(':')[1];
      const quantity = Number(qty) || 1;

      if (sig.side === 'BUY') {
        await ZerodhaAPI.placeBuyOrder(tradingsymbol, quantity, undefined, 'MARKET');
        // Place exits
        await ZerodhaAPI.placeStopLossOrder(tradingsymbol, quantity, sig.slPrice, 'SELL');
        await ZerodhaAPI.placeTakeProfitOrder(tradingsymbol, quantity, sig.tpPrice, 'SELL');
      } else {
        await ZerodhaAPI.placeSellOrder(tradingsymbol, quantity, undefined, 'MARKET');
        // For short, exits are BUY
        await ZerodhaAPI.placeStopLossOrder(tradingsymbol, quantity, sig.slPrice, 'BUY');
        await ZerodhaAPI.placeTakeProfitOrder(tradingsymbol, quantity, sig.tpPrice, 'BUY');
      }

      logEntry({
        id: `${sig.symbol}-${Date.now()}-live-entry`,
        action: 'ENTRY',
        mode: 'live',
        provider: 'zerodha',
        symbol: sig.symbol,
        side: sig.side,
        quantity,
        price: sig.ltp,
        timestamp: Date.now(),
      });

      Alert.alert('Live Order', `${sig.symbol} ${sig.side} submitted with SL/TP`);
    } catch (e: any) {
      Alert.alert('Live Failed', e?.message || String(e));
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 12 }}>
      <Card style={styles.card}><Card.Content>
        <Title>Auto Trader</Title>
        <Paragraph>Enter symbols, set TP/SL, choose entry rules and provider. Start to scan and get trade alerts with one-tap Test/Live execution.</Paragraph>

        <TextInput label="Symbols (comma-separated)" value={symbolsText} onChangeText={setSymbolsText} mode="outlined" style={{ marginTop: 8 }} />

        <View style={styles.row}>
          <TextInput label="TP %" value={tpPct} onChangeText={setTpPct} mode="outlined" keyboardType="numeric" style={styles.inputHalf} />
          <TextInput label="SL %" value={slPct} onChangeText={setSlPct} mode="outlined" keyboardType="numeric" style={styles.inputHalf} />
        </View>
        <View style={styles.row}>
          <TextInput label="Quantity" value={qty} onChangeText={setQty} mode="outlined" keyboardType="numeric" style={styles.inputHalf} />
          <TextInput label="Interval (sec)" value={intervalSec} onChangeText={setIntervalSec} mode="outlined" keyboardType="numeric" style={styles.inputHalf} />
        </View>

        <Paragraph style={{ marginTop: 8 }}>Entry Mode</Paragraph>
        <RadioButton.Group onValueChange={(v) => setEntryMode(v as EntryMode)} value={entryMode}>
          <View style={styles.rowWrap}>
            <Chip selected={entryMode==='overall'} onPress={() => setEntryMode('overall')} style={styles.chip}>Overall</Chip>
            <Chip selected={entryMode==='pattern'} onPress={() => setEntryMode('pattern')} style={styles.chip}>Pattern</Chip>
          </View>
        </RadioButton.Group>
        <View style={styles.row}>
          <TextInput label="Min Confidence % (Overall mode)" value={minConfidence} onChangeText={setMinConfidence} mode="outlined" keyboardType="numeric" style={styles.inputFull} />
        </View>
        {entryMode === 'pattern' && (
          <>
            <View style={[styles.rowWrap, { marginTop: 6 }]}>
              {knownPatterns.map(name => (
                <Chip key={name} selected={selectedPatterns.includes(name)} onPress={() => togglePattern(name)} style={styles.chip}>
                  {name}
                </Chip>
              ))}
            </View>
            <View style={styles.row}>
              <Button mode="outlined" onPress={() => setPatternSettingsVisible(true)} style={styles.inputFull}>Pattern Settings</Button>
            </View>
          </>
        )}

        <Paragraph style={{ marginTop: 8 }}>Provider</Paragraph>
        <View style={styles.rowWrap}>
          <Chip selected={provider==='free'} onPress={() => setProvider('free')} style={styles.chip}>Free (Yahoo)</Chip>
          <Chip selected={provider==='zerodha'} onPress={() => setProvider('zerodha')} style={styles.chip}>Zerodha</Chip>
        </View>

        <View style={[styles.row, { alignItems: 'center', marginTop: 8 }]}>
          <Text>Auto Trade</Text>
          <Switch value={autoTrade} onValueChange={setAutoTrade} style={{ marginLeft: 8 }} />
          <Text style={{ marginLeft: 12 }}>Auto-close simulated positions at TP/SL</Text>
          <Switch value={autoCloseSim} onValueChange={setAutoCloseSim} style={{ marginLeft: 8 }} />
        </View>

        <View style={styles.row}>
          <Button mode="contained" onPress={start} disabled={running} style={styles.inputHalf}>Start</Button>
          <Button mode="outlined" onPress={stop} disabled={!running} style={styles.inputHalf}>Stop</Button>
        </View>
      </Card.Content></Card>

      <Card style={styles.card}><Card.Content>
        <Title>Available Trade Signals</Title>
        <Divider style={{ marginVertical: 6 }} />
        {signals.length === 0 ? (
          <Paragraph>No signals yet. Start scanning or adjust thresholds.</Paragraph>
        ) : signals.map(sig => (
          <Card key={sig.id} style={{ marginBottom: 8 }}>
            <Card.Content>
              <View style={styles.rowSpace}>
                <Text style={styles.sigTitle}>{sig.symbol.split(':')[1]} — {sig.side}</Text>
                <Text>Conf {Math.round(sig.confidence)}%</Text>
              </View>
              <Paragraph>LTP {sig.ltp.toFixed(2)} | TP {sig.tpPrice.toFixed(2)} | SL {sig.slPrice.toFixed(2)}</Paragraph>
              {sig.topPattern ? (
                <Paragraph>Top pattern: {sig.topPattern.name} ({sig.topPattern.type})</Paragraph>
              ) : null}
              {sig.patterns && sig.patterns.length > 0 ? (
                <View style={{ marginTop: 6 }}>
                  <Text style={{ fontWeight: '600' }}>Patterns:</Text>
                  {typeof sig.voteScore === 'number' ? (
                    <Paragraph>Vote score: {sig.voteScore.toFixed(2)} (B: {sig.bullishCount || 0}, S: {sig.bearishCount || 0})</Paragraph>
                  ) : null}
                  {sig.patterns.map((p, idx) => (
                    <Paragraph key={`${sig.id}-p-${idx}`}>
                      • {p.name} [{p.type}] conf {p.confidence}% → {p.recommendation}
                    </Paragraph>
                  ))}
                </View>
              ) : null}
              <View style={styles.row}>
                <Button mode="contained" onPress={() => executeSim(sig)} style={styles.inputHalf}>Execute Test</Button>
                <Button mode="outlined" onPress={() => executeLive(sig)} style={styles.inputHalf}>Execute Live</Button>
              </View>
            </Card.Content>
          </Card>
        ))}
      </Card.Content></Card>

      <Card style={styles.card}><Card.Content>
        <Title>Trade Activity</Title>
        <Divider style={{ marginVertical: 6 }} />
        {tradeLog.length === 0 ? (
          <Paragraph>No activity yet.</Paragraph>
        ) : tradeLog.map(item => (
          <View key={item.id} style={{ marginBottom: 8 }}>
            <Text style={{ fontWeight: '600' }}>
              [{item.mode.toUpperCase()}] {item.action} {item.symbol.split(':')[1]} {item.side} x{item.quantity} @ {item.price.toFixed(2)}
            </Text>
            <Text>
              {new Date(item.timestamp).toLocaleTimeString()} • Provider: {item.provider}
              {item.pnlPct !== undefined ? ` • P&L ${item.pnlPct.toFixed(2)}%` : ''}
              {item.reason ? ` • ${item.reason}` : ''}
            </Text>
          </View>
        ))}
      </Card.Content></Card>

      {/* Pattern Settings Modal */}
      <Portal>
        <Dialog visible={patternSettingsVisible} onDismiss={() => setPatternSettingsVisible(false)}>
          <Dialog.Title>Pattern Settings</Dialog.Title>
          <Dialog.Content>
            <Paragraph>Global settings applied to all selected patterns.</Paragraph>
            <TextInput
              label="Min Pattern Confidence %"
              value={patternMinConfidence}
              onChangeText={setPatternMinConfidence}
              mode="outlined"
              keyboardType="numeric"
              style={{ marginTop: 8 }}
            />
            <TextInput
              label="Vote Threshold (e.g., 0.2)"
              value={patternVoteThreshold}
              onChangeText={setPatternVoteThreshold}
              mode="outlined"
              keyboardType="decimal-pad"
              style={{ marginTop: 8 }}
            />
            <View style={[styles.rowWrap, { marginTop: 8 }]}> 
              {knownPatterns.map(name => (
                <Chip key={`set-${name}`} selected={selectedPatterns.includes(name)} onPress={() => togglePattern(name)} style={styles.chip}>
                  {name}
                </Chip>
              ))}
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setPatternSettingsVisible(false)}>Close</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  card: { marginVertical: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  rowSpace: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  chip: { marginRight: 6, marginBottom: 6 },
  inputHalf: { width: '48%' },
  inputFull: { width: '100%' },
  sigTitle: { fontWeight: '700' },
});

export default AutoTraderScreen;
import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Card, Title, Paragraph, Button, Chip, Text } from 'react-native-paper';
import { useTrading } from '../context/TradingContext';
import PatternAnalysisService from '../services/PatternAnalysis';

/**
 * DemoPatternOrderScreen
 * - Uses FREE market data provider (Yahoo via FreeNSEData)
 * - Runs pattern analysis on last 60 daily candles
 * - If recommendation is buy/sell with decent confidence, places a PAPER order
 *
 * This demonstrates: "using a free API endpoint to place (simulated) order using chart pattern".
 */
const DemoPatternOrderScreen: React.FC = () => {
  const {
    watchlist,
    quotes,
    getHistoricalData,
    placeSimulatedOrder,
    setMarketDataProvider,
    setPaperTrading,
  } = useTrading();

  const [selected, setSelected] = useState<string>(watchlist[0] || 'NSE:RELIANCE');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string>('');
  const [lastAction, setLastAction] = useState<string>('');

  // Prefer a small curated list for demo
  const demoSymbols = useMemo(() => (watchlist.length ? watchlist.slice(0, 6) : ['NSE:RELIANCE', 'NSE:TCS', 'NSE:INFY']), [watchlist]);

  useEffect(() => {
    // Ensure FREE data + paper trading are enabled for demo
    setMarketDataProvider('free');
    setPaperTrading(true);
  }, [setMarketDataProvider, setPaperTrading]);

  const runDemo = async () => {
    try {
      setLoading(true);
      setResult('');
      setLastAction('');

      // 1) Fetch historical candles via FREE provider (FreeNSEData under-the-hood)
      const candles = await getHistoricalData(selected, 60);
      if (!candles || candles.length < 30) {
        setResult('Not enough historical data to analyze.');
        return;
      }

      // 2) Analyze patterns + indicators
      const analysis = PatternAnalysisService.analyzeStock(candles);

      const lines: string[] = [];
      lines.push(`Pattern count: ${analysis.patterns.length}`);
      if (analysis.patterns.length) {
        const top = analysis.patterns[0];
        lines.push(`Top pattern: ${top.name} (${top.type}) conf=${top.confidence}`);
        if (top.targetPrice) lines.push(`Target ≈ ${top.targetPrice.toFixed(2)}`);
        if (top.stopLoss) lines.push(`StopLoss ≈ ${top.stopLoss.toFixed(2)}`);
      }
      lines.push(`RSI: ${analysis.indicators.rsi.toFixed(2)}`);
      lines.push(`MACD: ${analysis.indicators.macd.macd.toFixed(2)} vs Signal: ${analysis.indicators.macd.signal.toFixed(2)}`);
      lines.push(`Recommendation: ${analysis.recommendation.toUpperCase()} (confidence ${analysis.confidence})`);

      // 3) Decide and place PAPER order using recommendation
      const minConfidence = 60; // demo threshold
      const side = analysis.recommendation === 'buy' ? 'BUY' : analysis.recommendation === 'sell' ? 'SELL' : null;
      if (side && analysis.confidence >= minConfidence) {
        const qty = 1; // demo
        const ltp = quotes[selected]?.last_price || candles[candles.length - 1].close || 0;

        placeSimulatedOrder({
          symbol: selected,
          side,
          priceType: 'MARKET',
          price: ltp,
          quantity: qty,
        });
        setLastAction(`Placed simulated ${side} order for ${selected} @ ~${ltp.toFixed(2)} x ${qty}`);
      } else {
        setLastAction('No trade action taken (insufficient confidence or HOLD recommendation).');
      }

      setResult(lines.join('\n'));
    } catch (e: any) {
      setResult(`Demo failed: ${e?.message || String(e)}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 12 }}>
      <Card style={styles.card}>
        <Card.Content>
          <Title>Free API Pattern Trade Demo</Title>
          <Paragraph>
            Uses Yahoo Finance (free) for data and paper trading to simulate order placement when a chart pattern recommends a trade.
          </Paragraph>

          <Paragraph style={{ marginTop: 8 }}>Select Symbol</Paragraph>
          <View style={styles.symbolRow}>
            {demoSymbols.map((sym) => (
              <Chip key={sym} selected={selected === sym} onPress={() => setSelected(sym)} style={styles.chip}>
                {sym.split(':')[1]}
              </Chip>
            ))}
          </View>

          {quotes[selected] ? (
            <View style={styles.quoteBox}>
              <Text style={styles.price}>₹{quotes[selected].last_price.toFixed(2)}</Text>
              <Text style={{ color: quotes[selected].change >= 0 ? '#4CAF50' : '#F44336' }}>
                {quotes[selected].change >= 0 ? '+' : ''}{quotes[selected].change_percent.toFixed(2)}%
              </Text>
            </View>
          ) : null}

          <Button mode="contained" onPress={runDemo} loading={loading} disabled={loading} style={{ marginTop: 12 }}>
            Run Free-API Pattern Trade Demo
          </Button>

          {lastAction ? (
            <Card style={{ marginTop: 12 }}>
              <Card.Content>
                <Text style={{ fontWeight: '600' }}>{lastAction}</Text>
              </Card.Content>
            </Card>
          ) : null}

          {result ? (
            <Card style={{ marginTop: 12 }}>
              <Card.Content>
                <Paragraph>{result}</Paragraph>
              </Card.Content>
            </Card>
          ) : null}
        </Card.Content>
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  card: { marginVertical: 8 },
  symbolRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  chip: { marginRight: 6, marginBottom: 6 },
  quoteBox: { marginTop: 6, flexDirection: 'row', justifyContent: 'space-between' },
  price: { fontSize: 18, fontWeight: '700' },
});

export default DemoPatternOrderScreen;
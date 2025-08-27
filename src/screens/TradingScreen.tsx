import React, {useEffect, useState} from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Alert,
  Text,
  TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Card,
  Title,
  TextInput,
  Button,
  RadioButton,
  Chip,
  DataTable,
  Portal,
  Dialog,
  Paragraph,
  Divider,
} from 'react-native-paper';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import {useTrading} from '../context/TradingContext';
import ZerodhaAPI from '../services/ZerodhaAPI';
import PatternAnalysisService from '../services/PatternAnalysis';
import RiskManagementService, {TradeRisk} from '../services/RiskManagement';
import { buildNFOTradingsymbol, blackScholesPrice, yearFraction, deriveStrikeStep, getSuggestedExpiries } from '../services/OptionService';

const TradingScreen = () => {
  const {watchlist, quotes, positions, refreshPositions, isPaperTrading, setPaperTrading, simulatedOrders, simulatedPositions, placeSimulatedOrder, getSimulatedPnL} = useTrading();
  const [selectedSymbol, setSelectedSymbol] = useState(watchlist[0] || '');
  const [orderType, setOrderType] = useState<'BUY' | 'SELL'>('BUY');
  const [priceType, setPriceType] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [tradeRisk, setTradeRisk] = useState<TradeRisk | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [portfolioValue, setPortfolioValue] = useState<number>(0);

  // Options (simulation) state
  const [instrumentType, setInstrumentType] = useState<'EQ' | 'OPT'>('EQ');
  const [optionType, setOptionType] = useState<'CALL' | 'PUT'>('CALL');
  const [optionStrike, setOptionStrike] = useState('');
  const [optionExpiry, setOptionExpiry] = useState('');
  const [optionLtp, setOptionLtp] = useState<number | null>(null);
  const [strikeStep, setStrikeStep] = useState<number>(50);
  const [expiryChoices, setExpiryChoices] = useState<string[]>([]);
  const [optionVol, setOptionVol] = useState<string>('0.25'); // 25%
  const [riskFreeRate, setRiskFreeRate] = useState<string>('0.06'); // 6%
  const [optionChain, setOptionChain] = useState<{ strike: number; ceLtp: number | null; peLtp: number | null; }[]>([]);
  const [optionChainLoading, setOptionChainLoading] = useState<boolean>(false);

  // Persist IV and rate
  useEffect(() => {
    (async () => {
      try {
        const [iv, rate] = await Promise.all([
          AsyncStorage.getItem('options_iv'),
          AsyncStorage.getItem('risk_free_rate'),
        ]);
        if (iv) setOptionVol(iv);
        if (rate) setRiskFreeRate(rate);
      } catch {}
    })();
  }, []);
  useEffect(() => { AsyncStorage.setItem('options_iv', optionVol).catch(() => {}); }, [optionVol]);
  useEffect(() => { AsyncStorage.setItem('risk_free_rate', riskFreeRate).catch(() => {}); }, [riskFreeRate]);

  useEffect(() => {
    loadOrders();
    loadPortfolioValue();
    calculateRisk();
  }, [selectedSymbol, quantity, price]);

  // Derive step and expiries when symbol changes
  useEffect(() => {
    const spot = quotes[selectedSymbol]?.last_price || 0;
    setStrikeStep(deriveStrikeStep(spot, selectedSymbol));
    setExpiryChoices(getSuggestedExpiries());
    if (!optionExpiry) {
      const choices = getSuggestedExpiries();
      setOptionExpiry(choices[0]);
    }
  }, [selectedSymbol]);

  useEffect(() => {
    // Fetch option LTP when inputs are valid
    const fetchOpt = async () => {
      try {
        if (instrumentType !== 'OPT' || !optionStrike || !optionExpiry) {
          setOptionLtp(null);
          return;
        }
        const ts = buildNFOTradingsymbol(selectedSymbol.split(':')[1], optionExpiry, parseFloat(optionStrike), optionType);
        const q = await ZerodhaAPI.getOptionQuote([ts]);
        // Zerodha quote returns keyed by "NFO:<symbol>"; adapt if structure differs
        const key = `NFO:${ts}`;
        const ltp = q?.[key]?.last_price ?? q?.data?.[key]?.last_price ?? null;
        setOptionLtp(ltp);
      } catch (e) {
        setOptionLtp(null);
      }
    };
    fetchOpt();
  }, [instrumentType, optionType, optionStrike, optionExpiry, selectedSymbol]);

  const selectedQuote = quotes[selectedSymbol];

  useEffect(() => {
    // Build a small option chain around ATM
    const fetchChain = async () => {
      try {
        if (instrumentType !== 'OPT' || !selectedQuote || !optionExpiry) {
          setOptionChain([]);
          return;
        }
        setOptionChainLoading(true);
        const spot = selectedQuote.last_price;
        const step = 50; // default strike step
        const strikes: number[] = [];
        // 5 strikes below and above
        const atm = Math.round(spot / step) * step;
        for (let i = -5; i <= 5; i++) {
          strikes.push(atm + i * step);
        }
        const symbolsCE = strikes.map(s => buildNFOTradingsymbol(selectedSymbol.split(':')[1], optionExpiry, s, 'CALL'));
        const symbolsPE = strikes.map(s => buildNFOTradingsymbol(selectedSymbol.split(':')[1], optionExpiry, s, 'PUT'));
        const q = await ZerodhaAPI.getOptionQuote([...symbolsCE, ...symbolsPE]);
        const rows = strikes.map(s => {
          const ceKey = `NFO:${buildNFOTradingsymbol(selectedSymbol.split(':')[1], optionExpiry, s, 'CALL')}`;
          const peKey = `NFO:${buildNFOTradingsymbol(selectedSymbol.split(':')[1], optionExpiry, s, 'PUT')}`;
          const ce = q?.[ceKey]?.last_price ?? q?.data?.[ceKey]?.last_price ?? null;
          const pe = q?.[peKey]?.last_price ?? q?.data?.[peKey]?.last_price ?? null;
          return { strike: s, ceLtp: ce, peLtp: pe };
        });
        setOptionChain(rows);
      } catch (e) {
        setOptionChain([]);
      } finally {
        setOptionChainLoading(false);
      }
    };
    fetchChain();
  }, [instrumentType, optionExpiry, selectedQuote?.last_price, selectedSymbol]);

  const loadOrders = async () => {
    try {
      const ordersData = await ZerodhaAPI.getOrders();
      setOrders(ordersData);
    } catch (error) {
      console.error('Failed to load orders:', error);
    }
  };

  const loadPortfolioValue = async () => {
    try {
      const margins = await ZerodhaAPI.getMargins();
      const value = margins?.equity?.net ?? margins?.equity?.available?.live_balance ?? 0;
      setPortfolioValue(value);
    } catch (error) {
      console.error('Failed to load portfolio value:', error);
    }
  };

  const calculateRisk = async () => {
    if (!selectedSymbol || !quantity) return;

    const quote = quotes[selectedSymbol];
    if (!quote) return;

    const entryPrice = priceType === 'MARKET' ? quote.last_price : parseFloat(price);
    if (!entryPrice || isNaN(entryPrice)) return;

    try {
      // Get historical data for technical analysis
      const historicalData = await useTrading().getHistoricalData(selectedSymbol, 30);
      const analysis = PatternAnalysisService.analyzeStock(historicalData);
      
      const risk = RiskManagementService.calculateTradeRisk(
        selectedSymbol,
        entryPrice,
        portfolioValue,
        analysis.indicators
      );

      setTradeRisk(risk);

      // Auto-populate stop loss and take profit
      setStopLoss(risk.stopLossPrice.toFixed(2));
      setTakeProfit(risk.takeProfitPrice.toFixed(2));
    } catch (error) {
      console.error('Failed to calculate risk:', error);
    }
  };

  const validateTrade = () => {
    if (!selectedSymbol) {
      Alert.alert('Error', 'Please select a stock symbol');
      return false;
    }

    if (!quantity || parseInt(quantity) <= 0) {
      Alert.alert('Error', 'Please enter a valid quantity');
      return false;
    }

    if (priceType === 'LIMIT' && (!price || parseFloat(price) <= 0)) {
      Alert.alert('Error', 'Please enter a valid price');
      return false;
    }

    if (instrumentType === 'OPT') {
      if (!optionStrike || isNaN(parseFloat(optionStrike))) {
        Alert.alert('Error', 'Please enter a valid option strike');
        return false;
      }
      if (!optionExpiry || !/^\d{4}-\d{2}-\d{2}$/.test(optionExpiry)) {
        Alert.alert('Error', 'Please enter expiry as YYYY-MM-DD');
        return false;
      }
    }

    return true;
  };

  const executeTrade = async () => {
    if (!validateTrade() || !tradeRisk) return;

    const portfolioRisk = RiskManagementService.calculatePortfolioRisk(
      positions,
      portfolioValue,
      []
    );

    const tradeDecision = RiskManagementService.shouldExecuteTrade(
      tradeRisk,
      portfolioRisk
    );

    if (!tradeDecision.execute) {
      Alert.alert('Trade Rejected', tradeDecision.reason);
      return;
    }

    setDialogVisible(true);
  };

  const confirmTrade = async () => {
    setDialogVisible(false);
    setLoading(true);

    try {
      const qty = parseInt(quantity);
      if (isPaperTrading) {
        // Simulate order (equity or options label)
        const symbolForSim = instrumentType === 'OPT'
          ? `${selectedSymbol}-OPT-${optionType}-${parseFloat(optionStrike)}-${optionExpiry}`
          : selectedSymbol;

        // If options and market price, prefer chain LTP; otherwise fall back to underlying LTP or limit price
        let simPrice = parseFloat(price);
        if (priceType === 'MARKET') {
          if (instrumentType === 'OPT') {
            simPrice = optionLtp != null ? optionLtp : parseFloat(price) || 0;
          } else {
            simPrice = quotes[selectedSymbol]?.last_price || 0;
          }
        }

        placeSimulatedOrder({
          symbol: symbolForSim,
          side: orderType,
          priceType,
          price: simPrice,
          quantity: qty,
        });
        Alert.alert('Simulated', instrumentType === 'OPT' ? 'Simulated option trade recorded.' : 'Simulated stock trade recorded.');
      } else {
        const quote = quotes[selectedSymbol];
        const entryPrice = priceType === 'MARKET' ? quote.last_price : parseFloat(price);

        // Place main order
        if (orderType === 'BUY') {
          await ZerodhaAPI.placeBuyOrder(
            selectedSymbol.split(':')[1],
            qty,
            priceType === 'LIMIT' ? entryPrice : undefined,
            priceType
          );
        } else {
          await ZerodhaAPI.placeSellOrder(
            selectedSymbol.split(':')[1],
            qty,
            priceType === 'LIMIT' ? entryPrice : undefined,
            priceType
          );
        }

        // Place stop loss order if specified
        if (stopLoss) {
          await ZerodhaAPI.placeStopLossOrder(
            selectedSymbol.split(':')[1],
            qty,
            parseFloat(stopLoss),
            orderType === 'BUY' ? 'SELL' : 'BUY'
          );
        }

        // Place take profit order if specified
        if (takeProfit) {
          await ZerodhaAPI.placeTakeProfitOrder(
            selectedSymbol.split(':')[1],
            qty,
            parseFloat(takeProfit),
            orderType === 'BUY' ? 'SELL' : 'BUY'
          );
        }

        Alert.alert('Success', 'Trade executed successfully!');
        await Promise.all([loadOrders(), refreshPositions()]);
      }
      
      // Reset form
      setQuantity('');
      setPrice('');
      setStopLoss('');
      setTakeProfit('');
      setTradeRisk(null);

    } catch (error) {
      Alert.alert('Trade Failed', error instanceof Error ? error.message : 'Trade execution failed');
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (recommendation: string) => {
    switch (recommendation) {
      case 'low': return '#4CAF50';
      case 'medium': return '#FF9800';
      case 'high': return '#FF5722';
      case 'very_high': return '#F44336';
      default: return '#757575';
    }
  };

  const selectedQuote = quotes[selectedSymbol];

  return (
    <ScrollView style={styles.container}>
      {/* Stock Selection */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Select Instrument</Title>
          <View style={styles.symbolSelector}>
            {watchlist.map((symbol, index) => (
              <Chip
                key={index}
                selected={selectedSymbol === symbol}
                onPress={() => setSelectedSymbol(symbol)}
                style={styles.symbolChip}>
                {symbol.split(':')[1]}
              </Chip>
            ))}
          </View>
          
          {selectedQuote && (
            <View style={styles.quoteContainer}>
              <Text style={styles.quotePrice}>₹{selectedQuote.last_price}</Text>
              <Text style={[
                styles.quoteChange,
                {color: selectedQuote.change >= 0 ? '#4CAF50' : '#F44336'}
              ]}>
                {selectedQuote.change >= 0 ? '+' : ''}{selectedQuote.change_percent.toFixed(2)}%
              </Text>
            </View>
          )}

          {instrumentType === 'OPT' && optionStrike && optionExpiry ? (
            <View style={{marginTop: 8}}>
              <Text style={styles.label}>Options</Text>
              <Text style={{color: '#616161'}}>
                LTP: {optionLtp != null ? `₹${optionLtp.toFixed(2)}` : '—'}
              </Text>
              <Text style={{color: '#616161'}}>
                Theo: ₹{
                  (() => {
                    const spot = selectedQuote?.last_price || 0;
                    const strike = parseFloat(optionStrike) || 0;
                    const t = yearFraction(new Date(), new Date(optionExpiry + 'T00:00:00'));
                    const rate = parseFloat(riskFreeRate) || 0.06;
                    const vol = parseFloat(optionVol) || 0.25;
                    const theo = blackScholesPrice(spot, strike, Math.max(t, 0.0001), rate, vol, optionType === 'CALL' ? 'CALL' : 'PUT');
                    return theo.toFixed(2);
                  })()
                }
              </Text>

              {/* Option Chain */}
              <Divider style={{marginVertical: 8}} />
              <Text style={styles.label}>Option Chain (around ATM)</Text>
              {optionChainLoading ? (
                <Text style={{color: '#616161'}}>Loading…</Text>
              ) : (
                <DataTable>
                  <DataTable.Header>
                    <DataTable.Title numeric>Strike</DataTable.Title>
                    <DataTable.Title numeric>CE LTP</DataTable.Title>
                    <DataTable.Title numeric>PE LTP</DataTable.Title>
                    <DataTable.Title numeric>CE Theo</DataTable.Title>
                    <DataTable.Title numeric>PE Theo</DataTable.Title>
                  </DataTable.Header>
                  {optionChain.map((row, idx) => {
                    const t = yearFraction(new Date(), new Date(optionExpiry + 'T00:00:00'));
                    const rate = parseFloat(riskFreeRate) || 0.06;
                    const vol = parseFloat(optionVol) || 0.25;
                    const spot = selectedQuote?.last_price || 0;
                    const ceTheo = blackScholesPrice(spot, row.strike, Math.max(t, 0.0001), rate, vol, 'CALL');
                    const peTheo = blackScholesPrice(spot, row.strike, Math.max(t, 0.0001), rate, vol, 'PUT');
                    return (
                      <DataTable.Row key={idx}>
                        <DataTable.Cell numeric>
                          <TouchableOpacity onPress={() => { setOptionStrike(String(row.strike)); }}>
                            <Text>{row.strike}</Text>
                          </TouchableOpacity>
                        </DataTable.Cell>
                        <DataTable.Cell numeric>
                          <TouchableOpacity onPress={() => { setOptionStrike(String(row.strike)); setOptionType('CALL'); }}>
                            <Text>{row.ceLtp != null ? `₹${row.ceLtp.toFixed(2)}` : '—'}</Text>
                          </TouchableOpacity>
                        </DataTable.Cell>
                        <DataTable.Cell numeric>
                          <TouchableOpacity onPress={() => { setOptionStrike(String(row.strike)); setOptionType('PUT'); }}>
                            <Text>{row.peLtp != null ? `₹${row.peLtp.toFixed(2)}` : '—'}</Text>
                          </TouchableOpacity>
                        </DataTable.Cell>
                        <DataTable.Cell numeric>₹{ceTheo.toFixed(2)}</DataTable.Cell>
                        <DataTable.Cell numeric>₹{peTheo.toFixed(2)}</DataTable.Cell>
                      </DataTable.Row>
                    );
                  })}
                </DataTable>
              )}
            </View>
          ) : null}

          <Divider style={{marginVertical: 12}} />
          <Text style={styles.label}>Instrument Type</Text>
          <View style={styles.radioRow}>
            <View style={styles.radioOption}>
              <RadioButton value="EQ" status={instrumentType === 'EQ' ? 'checked' : 'unchecked'} onPress={() => setInstrumentType('EQ')} />
              <Text>Equity</Text>
            </View>
            <View style={styles.radioOption}>
              <RadioButton value="OPT" status={instrumentType === 'OPT' ? 'checked' : 'unchecked'} onPress={() => setInstrumentType('OPT')} />
              <Text>Options (Simulation)</Text>
            </View>
          </View>

          {instrumentType === 'OPT' && (
            <View>
              <View style={styles.radioRow}>
                <View style={styles.radioOption}>
                  <RadioButton value="CALL" status={optionType === 'CALL' ? 'checked' : 'unchecked'} onPress={() => setOptionType('CALL')} />
                  <Text>Call</Text>
                </View>
                <View style={styles.radioOption}>
                  <RadioButton value="PUT" status={optionType === 'PUT' ? 'checked' : 'unchecked'} onPress={() => setOptionType('PUT')} />
                  <Text>Put</Text>
                </View>
              </View>
              <TextInput
                label="Strike"
                value={optionStrike}
                onChangeText={setOptionStrike}
                keyboardType="numeric"
                style={styles.input}
              />
              {/* Expiry selector */}
              <View style={styles.radioRow}>
                {expiryChoices.map((exp) => (
                  <View key={exp} style={styles.radioOption}>
                    <RadioButton
                      value={exp}
                      status={optionExpiry === exp ? 'checked' : 'unchecked'}
                      onPress={() => setOptionExpiry(exp)}
                    />
                    <Text>{exp}</Text>
                  </View>
                ))}
              </View>
              <View style={{flexDirection: 'row', gap: 12}}>
                <View style={{flex: 1}}>
                  <TextInput
                    label="IV (e.g., 0.25)"
                    value={optionVol}
                    onChangeText={setOptionVol}
                    keyboardType="decimal-pad"
                    style={styles.input}
                  />
                </View>
                <View style={{flex: 1}}>
                  <TextInput
                    label="Rate (e.g., 0.06)"
                    value={riskFreeRate}
                    onChangeText={setRiskFreeRate}
                    keyboardType="decimal-pad"
                    style={styles.input}
                  />
                </View>
              </View>
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Order Form */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Place Order</Title>
          
          {/* Order Type */}
          <View style={styles.radioGroup}>
            <Text style={styles.label}>Order Type</Text>
            <View style={styles.radioRow}>
              <View style={styles.radioOption}>
                <RadioButton
                  value="BUY"
                  status={orderType === 'BUY' ? 'checked' : 'unchecked'}
                  onPress={() => setOrderType('BUY')}
                />
                <Text>Buy</Text>
              </View>
              <View style={styles.radioOption}>
                <RadioButton
                  value="SELL"
                  status={orderType === 'SELL' ? 'checked' : 'unchecked'}
                  onPress={() => setOrderType('SELL')}
                />
                <Text>Sell</Text>
              </View>
            </View>
          </View>

          {/* Price Type */}
          <View style={styles.radioGroup}>
            <Text style={styles.label}>Price Type</Text>
            <View style={styles.radioRow}>
              <View style={styles.radioOption}>
                <RadioButton
                  value="MARKET"
                  status={priceType === 'MARKET' ? 'checked' : 'unchecked'}
                  onPress={() => setPriceType('MARKET')}
                />
                <Text>Market</Text>
              </View>
              <View style={styles.radioOption}>
                <RadioButton
                  value="LIMIT"
                  status={priceType === 'LIMIT' ? 'checked' : 'unchecked'}
                  onPress={() => setPriceType('LIMIT')}
                />
                <Text>Limit</Text>
              </View>
            </View>
          </View>

          {/* Quantity */}
          <TextInput
            label="Quantity"
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="numeric"
            style={styles.input}
          />

          {/* Price (if LIMIT) */}
          {priceType === 'LIMIT' && (
            <TextInput
              label="Price"
              value={price}
              onChangeText={setPrice}
              keyboardType="numeric"
              style={styles.input}
            />
          )}

          {/* Stop Loss */}
          <TextInput
            label="Stop Loss (Optional)"
            value={stopLoss}
            onChangeText={setStopLoss}
            keyboardType="numeric"
            style={styles.input}
          />

          {/* Take Profit */}
          <TextInput
            label="Take Profit (Optional)"
            value={takeProfit}
            onChangeText={setTakeProfit}
            keyboardType="numeric"
            style={styles.input}
          />
        </Card.Content>
      </Card>

      {/* Risk Analysis */}
      {tradeRisk && (
        <Card style={styles.card}>
          <Card.Content>
            <Title>Risk Analysis</Title>
            
            <View style={styles.riskRow}>
              <Text style={styles.riskLabel}>Risk Level</Text>
              <Chip
                style={[
                  styles.riskChip,
                  {backgroundColor: getRiskColor(tradeRisk.recommendation)}
                ]}
                textStyle={{color: 'white'}}>
                {tradeRisk.recommendation.toUpperCase()}
              </Chip>
            </View>

            <View style={styles.riskDetails}>
              <View style={styles.riskItem}>
                <Text style={styles.riskLabel}>Risk Amount</Text>
                <Text style={styles.riskValue}>₹{tradeRisk.riskAmount.toFixed(2)}</Text>
              </View>
              <View style={styles.riskItem}>
                <Text style={styles.riskLabel}>Reward Amount</Text>
                <Text style={styles.riskValue}>₹{tradeRisk.rewardAmount.toFixed(2)}</Text>
              </View>
              <View style={styles.riskItem}>
                <Text style={styles.riskLabel}>Risk:Reward</Text>
                <Text style={styles.riskValue}>1:{tradeRisk.riskRewardRatio.toFixed(2)}</Text>
              </View>
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Execute Button */}
      <Button
        mode="contained"
        onPress={executeTrade}
        loading={loading}
        disabled={!tradeRisk || loading}
        style={styles.executeButton}
        contentStyle={styles.executeButtonContent}>
        Execute Trade
      </Button>

      {/* Paper trading toggle */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Mode</Title>
          <View style={styles.radioRow}>
            <View style={styles.radioOption}>
              <RadioButton
                value="paper"
                status={isPaperTrading ? 'checked' : 'unchecked'}
                onPress={() => setPaperTrading(true)}
              />
              <Text>Paper Trading</Text>
            </View>
            <View style={styles.radioOption}>
              <RadioButton
                value="live"
                status={!isPaperTrading ? 'checked' : 'unchecked'}
                onPress={() => setPaperTrading(false)}
              />
              <Text>Live</Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Simulated Positions & Orders */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Simulated Positions</Title>
          <DataTable>
            <DataTable.Header>
              <DataTable.Title>Symbol</DataTable.Title>
              <DataTable.Title numeric>Qty</DataTable.Title>
              <DataTable.Title numeric>Avg Price</DataTable.Title>
              <DataTable.Title numeric>Unrealized PnL</DataTable.Title>
            </DataTable.Header>
            {simulatedPositions.map((p, idx) => (
              <DataTable.Row key={idx}>
                <DataTable.Cell>{p.symbol.includes(':') ? p.symbol.split(':')[1] : p.symbol}</DataTable.Cell>
                <DataTable.Cell numeric>{p.quantity}</DataTable.Cell>
                <DataTable.Cell numeric>₹{p.avgPrice.toFixed(2)}</DataTable.Cell>
                <DataTable.Cell numeric>₹{getSimulatedPnL(p.symbol).toFixed(2)}</DataTable.Cell>
              </DataTable.Row>
            ))}
          </DataTable>
          <Divider style={{marginVertical: 8}} />
          <Title>Simulated Orders</Title>
          <DataTable>
            <DataTable.Header>
              <DataTable.Title>Symbol</DataTable.Title>
              <DataTable.Title>Side</DataTable.Title>
              <DataTable.Title>Type</DataTable.Title>
              <DataTable.Title numeric>Price</DataTable.Title>
              <DataTable.Title numeric>Qty</DataTable.Title>
            </DataTable.Header>
            {simulatedOrders.slice(0, 10).map((o, idx) => (
              <DataTable.Row key={idx}>
                <DataTable.Cell>{o.symbol.includes(':') ? o.symbol.split(':')[1] : o.symbol}</DataTable.Cell>
                <DataTable.Cell>{o.side}</DataTable.Cell>
                <DataTable.Cell>{o.priceType}</DataTable.Cell>
                <DataTable.Cell numeric>{o.price != null ? `₹${o.price.toFixed(2)}` : '—'}</DataTable.Cell>
                <DataTable.Cell numeric>{o.quantity}</DataTable.Cell>
              </DataTable.Row>
            ))}
          </DataTable>
        </Card.Content>
      </Card>

      {/* Recent Orders */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Recent Orders</Title>
          <DataTable>
            <DataTable.Header>
              <DataTable.Title>Symbol</DataTable.Title>
              <DataTable.Title>Type</DataTable.Title>
              <DataTable.Title numeric>Qty</DataTable.Title>
              <DataTable.Title>Status</DataTable.Title>
            </DataTable.Header>
            {orders.slice(0, 5).map((order, index) => (
              <DataTable.Row key={index}>
                <DataTable.Cell>{order.tradingsymbol}</DataTable.Cell>
                <DataTable.Cell>{order.transaction_type}</DataTable.Cell>
                <DataTable.Cell numeric>{order.quantity}</DataTable.Cell>
                <DataTable.Cell>
                  <Chip
                    style={[
                      styles.statusChip,
                      {backgroundColor: order.status === 'COMPLETE' ? '#4CAF50' : '#FF9800'}
                    ]}
                    textStyle={{color: 'white', fontSize: 10}}>
                    {order.status}
                  </Chip>
                </DataTable.Cell>
              </DataTable.Row>
            ))}
          </DataTable>
        </Card.Content>
      </Card>

      {/* Confirmation Dialog */}
      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>Confirm Trade</Dialog.Title>
          <Dialog.Content>
            <Paragraph>
              {orderType} {quantity} shares of {selectedSymbol.split(':')[1]} 
              {priceType === 'LIMIT' ? ` at ₹${price}` : ' at market price'}
            </Paragraph>
            {tradeRisk && (
              <Paragraph style={{marginTop: 12}}>
                Risk: ₹{tradeRisk.riskAmount.toFixed(2)} | 
                Reward: ₹{tradeRisk.rewardAmount.toFixed(2)} | 
                R:R = 1:{tradeRisk.riskRewardRatio.toFixed(2)}
              </Paragraph>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Cancel</Button>
            <Button onPress={confirmTrade}>Confirm</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  card: {
    marginBottom: 16,
    elevation: 4,
  },
  symbolSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },
  symbolChip: {
    margin: 4,
  },
  quoteContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
  },
  quotePrice: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  quoteChange: {
    fontSize: 16,
    fontWeight: '600',
  },
  radioGroup: {
    marginVertical: 12,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  radioRow: {
    flexDirection: 'row',
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 24,
  },
  input: {
    marginVertical: 8,
  },
  riskRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  riskLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  riskChip: {
    elevation: 0,
  },
  riskDetails: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  riskItem: {
    alignItems: 'center',
  },
  riskValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 4,
  },
  executeButton: {
    marginVertical: 16,
  },
  executeButtonContent: {
    height: 50,
  },
  statusChip: {
    elevation: 0,
  },
});

export default TradingScreen;
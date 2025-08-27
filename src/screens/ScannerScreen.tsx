import React, {useEffect, useState} from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Text,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {
  Card,
  Title,
  Chip,
  FAB,
  DataTable,
  Button,
  Portal,
  Dialog,
  List,
  Divider,
  ProgressBar,
  Badge,
  TextInput,
  Switch,
} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import StockScannerService, { ScanResult, ScanCriteria } from '../services/StockScanner';
import { SCANNER_CONFIG, UI_CONFIG } from '../constants/AppConstants';

const ScannerScreen = ({navigation}: any) => {
  const [scanResults, setScanResults] = useState<ScanResult[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<string>('');
  const [scanDialogVisible, setScanDialogVisible] = useState(false);
  const [presetDialogVisible, setPresetDialogVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [criteria, setCriteria] = useState<ScanCriteria>({
    minPrice: SCANNER_CONFIG.scanCriteria.minPrice,
    maxPrice: SCANNER_CONFIG.scanCriteria.maxPrice,
    minVolume: SCANNER_CONFIG.scanCriteria.minVolume,
    priceChangeMin: SCANNER_CONFIG.scanCriteria.priceChange.minIncrease,
    priceChangeMax: SCANNER_CONFIG.scanCriteria.priceChange.maxIncrease,
    rsiMin: SCANNER_CONFIG.scanCriteria.rsiRange.min,
    rsiMax: SCANNER_CONFIG.scanCriteria.rsiRange.max,
    requireMacdPositive: SCANNER_CONFIG.scanCriteria.macdPositive,
    requireAboveSMA: SCANNER_CONFIG.scanCriteria.aboveSMA,
    maxResults: SCANNER_CONFIG.settings.maxResults,
  });
  const [patternsText, setPatternsText] = useState('');

  useEffect(() => {
    loadLatestResults();
  }, []);

  const loadLatestResults = () => {
    const results = StockScannerService.getLatestResults();
    setScanResults(results);
  };

  const runQuickScan = async () => {
    setIsScanning(true);
    setScanProgress(0);
    
    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setScanProgress(prev => Math.min(prev + 10, 90));
      }, 500);

      const results = await StockScannerService.scanDefaultWatchlists();
      
      clearInterval(progressInterval);
      setScanProgress(100);
      
      setScanResults(results);
      
      if (results.length === 0) {
        Alert.alert('Scan Complete', 'No stocks met the current scan criteria.');
      } else {
        Alert.alert('Scan Complete', `Found ${results.length} matching stocks.`);
      }
      
    } catch (error) {
      Alert.alert('Scan Error', 'Failed to complete stock scan. Please try again.');
      console.error('Scan error:', error);
    } finally {
      setIsScanning(false);
      setScanProgress(0);
    }
  };

  const runPresetScan = async (presetName: string) => {
    setIsScanning(true);
    setScanProgress(0);
    setPresetDialogVisible(false);
    
    try {
      const progressInterval = setInterval(() => {
        setScanProgress(prev => Math.min(prev + 15, 85));
      }, 400);

      const results = await StockScannerService.runPresetScan(presetName);
      
      clearInterval(progressInterval);
      setScanProgress(100);
      
      setScanResults(results);
      setSelectedPreset(presetName);
      
      Alert.alert('Scan Complete', `${presetName}: Found ${results.length} matching stocks.`);
      
    } catch (error) {
      Alert.alert('Scan Error', `Failed to run ${presetName} scan. Please try again.`);
      console.error('Preset scan error:', error);
    } finally {
      setIsScanning(false);
      setScanProgress(0);
    }
  };

  const runCustomScan = async () => {
    const parsedCriteria: ScanCriteria = {
      ...criteria,
      patterns: patternsText
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0),
    };

    setIsScanning(true);
    setScanProgress(0);
    setScanDialogVisible(false);

    try {
      const progressInterval = setInterval(() => {
        setScanProgress((prev) => Math.min(prev + 12, 88));
      }, 400);

      const results = await StockScannerService.scanDefaultWatchlists(parsedCriteria);

      clearInterval(progressInterval);
      setScanProgress(100);

      setScanResults(results);
      setSelectedPreset('');

      if (results.length === 0) {
        Alert.alert('Scan Complete', 'No stocks met the custom scan criteria.');
      } else {
        Alert.alert('Scan Complete', `Found ${results.length} matching stocks.`);
      }
    } catch (error) {
      Alert.alert('Scan Error', 'Failed to complete custom scan. Please try again.');
      console.error('Custom scan error:', error);
    } finally {
      setIsScanning(false);
      setScanProgress(0);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await runQuickScan();
    setRefreshing(false);
  };

  const getRecommendationColor = (recommendation: string) => {
    switch (recommendation) {
      case 'BUY': return UI_CONFIG.colors.bullish;
      case 'SELL': return UI_CONFIG.colors.bearish;
      default: return UI_CONFIG.colors.neutral;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return UI_CONFIG.colors.bullish;
    if (score >= 60) return UI_CONFIG.colors.neutral;
    return UI_CONFIG.colors.bearish;
  };

  const viewStockDetail = (result: ScanResult) => {
    navigation.navigate('StockDetail', {
      symbol: result.symbol,
      scanResult: result,
    });
  };

  const addToWatchlist = (symbol: string) => {
    // This would call the trading context method
    Alert.alert('Added', `${symbol} added to watchlist`);
  };

  const quickTrade = (result: ScanResult) => {
    navigation.navigate('Trading', {
      symbol: result.symbol,
      recommendation: result.recommendation,
      scanData: result,
    });
  };

  const presets = StockScannerService.getPresets();

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        
        {/* Scan Controls */}
        <Card style={styles.card}>
          <Card.Content>
            <Title>Stock Scanner</Title>
            <Text style={styles.subtitle}>
              Find trading opportunities with AI-powered analysis
            </Text>

            {/* Scan Progress */}
            {isScanning && (
              <View style={styles.progressContainer}>
                <Text style={styles.progressText}>Scanning stocks...</Text>
                <ProgressBar 
                  progress={scanProgress / 100} 
                  color={UI_CONFIG.colors.primary}
                  style={styles.progressBar}
                />
              </View>
            )}

            {/* Scan Buttons */}
            <View style={styles.buttonContainer}>
              <Button
                mode="contained"
                onPress={runQuickScan}
                disabled={isScanning}
                icon="search"
                style={styles.scanButton}>
                Quick Scan
              </Button>
              
              <Button
                mode="outlined"
                onPress={() => setPresetDialogVisible(true)}
                disabled={isScanning}
                icon="tune"
                style={styles.scanButton}>
                Preset Scans
              </Button>
            </View>

            {/* Current Preset */}
            {selectedPreset && (
              <View style={styles.presetInfo}>
                <Text style={styles.presetLabel}>Current Preset:</Text>
                <Chip style={styles.presetChip}>{selectedPreset}</Chip>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Scan Summary */}
        {scanResults.length > 0 && (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.summaryHeader}>
                <Title>Scan Results</Title>
                <Badge style={styles.resultBadge}>{scanResults.length}</Badge>
              </View>
              
              <View style={styles.summaryStats}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Strong Buy</Text>
                  <Text style={[styles.statValue, {color: UI_CONFIG.colors.bullish}]}>
                    {scanResults.filter(r => r.recommendation === 'BUY' && r.scanScore >= 80).length}
                  </Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Buy</Text>
                  <Text style={[styles.statValue, {color: UI_CONFIG.colors.bullish}]}>
                    {scanResults.filter(r => r.recommendation === 'BUY' && r.scanScore < 80).length}
                  </Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Hold</Text>
                  <Text style={[styles.statValue, {color: UI_CONFIG.colors.neutral}]}>
                    {scanResults.filter(r => r.recommendation === 'HOLD').length}
                  </Text>
                </View>
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Results Table */}
        {scanResults.length > 0 && (
          <Card style={styles.card}>
            <Card.Content>
              <DataTable>
                <DataTable.Header>
                  <DataTable.Title>Stock</DataTable.Title>
                  <DataTable.Title numeric>Score</DataTable.Title>
                  <DataTable.Title numeric>Change%</DataTable.Title>
                  <DataTable.Title>Signal</DataTable.Title>
                  <DataTable.Title>Action</DataTable.Title>
                </DataTable.Header>

                {scanResults.slice(0, 20).map((result, index) => (
                  <DataTable.Row key={index}>
                    <DataTable.Cell>
                      <TouchableOpacity onPress={() => viewStockDetail(result)}>
                        <View>
                          <Text style={styles.stockSymbol}>{result.name}</Text>
                          <Text style={styles.stockPrice}>₹{result.lastPrice.toFixed(2)}</Text>
                        </View>
                      </TouchableOpacity>
                    </DataTable.Cell>
                    
                    <DataTable.Cell numeric>
                      <Chip
                        style={[styles.scoreChip, {backgroundColor: getScoreColor(result.scanScore)}]}
                        textStyle={{color: 'white', fontSize: 12}}>
                        {result.scanScore}
                      </Chip>
                    </DataTable.Cell>
                    
                    <DataTable.Cell numeric>
                      <Text style={[
                        styles.changeText,
                        {color: result.changePercent >= 0 ? UI_CONFIG.colors.bullish : UI_CONFIG.colors.bearish}
                      ]}>
                        {result.changePercent >= 0 ? '+' : ''}{result.changePercent.toFixed(2)}%
                      </Text>
                    </DataTable.Cell>
                    
                    <DataTable.Cell>
                      <Chip
                        style={[styles.recommendationChip, {backgroundColor: getRecommendationColor(result.recommendation)}]}
                        textStyle={{color: 'white', fontSize: 10}}>
                        {result.recommendation}
                      </Chip>
                    </DataTable.Cell>
                    
                    <DataTable.Cell>
                      <TouchableOpacity onPress={() => quickTrade(result)}>
                        <Icon name="trending-up" size={24} color={UI_CONFIG.colors.primary} />
                      </TouchableOpacity>
                    </DataTable.Cell>
                  </DataTable.Row>
                ))}
              </DataTable>

              {scanResults.length > 20 && (
                <View style={styles.moreResults}>
                  <Text style={styles.moreText}>
                    Showing top 20 results. {scanResults.length - 20} more available.
                  </Text>
                </View>
              )}
            </Card.Content>
          </Card>
        )}

        {/* Top Opportunities */}
        {scanResults.length > 0 && (
          <Card style={styles.card}>
            <Card.Content>
              <Title>Top Opportunities</Title>
              {scanResults.slice(0, 5).map((result, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.opportunityItem}
                  onPress={() => viewStockDetail(result)}>
                  
                  <View style={styles.opportunityHeader}>
                    <View>
                      <Text style={styles.opportunitySymbol}>{result.name}</Text>
                      <Text style={styles.opportunityPrice}>₹{result.lastPrice.toFixed(2)}</Text>
                    </View>
                    
                    <View style={styles.opportunityMetrics}>
                      <Chip
                        style={[styles.scoreChip, {backgroundColor: getScoreColor(result.scanScore)}]}
                        textStyle={{color: 'white', fontSize: 12}}>
                        {result.scanScore}
                      </Chip>
                      <Text style={[
                        styles.opportunityChange,
                        {color: result.changePercent >= 0 ? UI_CONFIG.colors.bullish : UI_CONFIG.colors.bearish}
                      ]}>
                        {result.changePercent >= 0 ? '+' : ''}{result.changePercent.toFixed(2)}%
                      </Text>
                    </View>
                  </View>

                  <View style={styles.opportunityReasons}>
                    {result.scanReason.slice(0, 2).map((reason, idx) => (
                      <Chip key={idx} style={styles.reasonChip} textStyle={{fontSize: 10}}>
                        {reason}
                      </Chip>
                    ))}
                  </View>

                  <View style={styles.opportunityActions}>
                    <Button
                      mode="outlined"
                      onPress={() => addToWatchlist(result.symbol)}
                      compact
                      icon="bookmark-outline">
                      Watch
                    </Button>
                    <Button
                      mode="contained"
                      onPress={() => quickTrade(result)}
                      compact
                      style={styles.tradeButton}
                      icon="trending-up">
                      Trade
                    </Button>
                  </View>
                </TouchableOpacity>
              ))}
            </Card.Content>
          </Card>
        )}

        {/* Empty State */}
        {scanResults.length === 0 && !isScanning && (
          <Card style={styles.card}>
            <Card.Content style={styles.emptyState}>
              <Icon name="search" size={64} color="#ccc" />
              <Title style={{color: '#ccc', marginTop: 16}}>No Scan Results</Title>
              <Text style={{color: '#ccc', textAlign: 'center', marginTop: 8}}>
                Run a scan to find trading opportunities
              </Text>
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      {/* FAB for custom scan */}
      <FAB
        style={styles.fab}
        icon="tune"
        label="Custom"
        onPress={() => setScanDialogVisible(true)}
      />

      {/* Preset Selection Dialog */}
      <Portal>
        <Dialog visible={presetDialogVisible} onDismiss={() => setPresetDialogVisible(false)}>
          <Dialog.Title>Choose Scan Preset</Dialog.Title>
          <Dialog.ScrollArea style={styles.dialogScrollArea}>
            <ScrollView>
              {Object.keys(presets).map((presetName, index) => (
                <List.Item
                  key={index}
                  title={presetName}
                  description={`Scan for ${presetName.toLowerCase()} opportunities`}
                  left={(props) => <List.Icon {...props} icon="search" />}
                  onPress={() => runPresetScan(presetName)}
                />
              ))}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setPresetDialogVisible(false)}>Cancel</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Custom Scan Dialog */}
      <Portal>
        <Dialog visible={scanDialogVisible} onDismiss={() => setScanDialogVisible(false)}>
          <Dialog.Title>Custom Scan</Dialog.Title>
          <Dialog.ScrollArea style={styles.dialogScrollArea}>
            <ScrollView>
              <TextInput
                label="Min Price"
                keyboardType="numeric"
                value={String(criteria.minPrice ?? '')}
                onChangeText={(t) => setCriteria({ ...criteria, minPrice: parseFloat(t) || 0 })}
                style={{ marginBottom: 8 }}
              />
              <TextInput
                label="Max Price"
                keyboardType="numeric"
                value={String(criteria.maxPrice ?? '')}
                onChangeText={(t) => setCriteria({ ...criteria, maxPrice: parseFloat(t) || 0 })}
                style={{ marginBottom: 8 }}
              />
              <TextInput
                label="Min Volume"
                keyboardType="numeric"
                value={String(criteria.minVolume ?? '')}
                onChangeText={(t) => setCriteria({ ...criteria, minVolume: parseFloat(t) || 0 })}
                style={{ marginBottom: 8 }}
              />
              <TextInput
                label="Min Price Change %"
                keyboardType="numeric"
                value={String(criteria.priceChangeMin ?? '')}
                onChangeText={(t) => setCriteria({ ...criteria, priceChangeMin: parseFloat(t) || 0 })}
                style={{ marginBottom: 8 }}
              />
              <TextInput
                label="Max Price Change %"
                keyboardType="numeric"
                value={String(criteria.priceChangeMax ?? '')}
                onChangeText={(t) => setCriteria({ ...criteria, priceChangeMax: parseFloat(t) || 0 })}
                style={{ marginBottom: 8 }}
              />
              <TextInput
                label="RSI Min"
                keyboardType="numeric"
                value={String(criteria.rsiMin ?? '')}
                onChangeText={(t) => setCriteria({ ...criteria, rsiMin: parseFloat(t) || 0 })}
                style={{ marginBottom: 8 }}
              />
              <TextInput
                label="RSI Max"
                keyboardType="numeric"
                value={String(criteria.rsiMax ?? '')}
                onChangeText={(t) => setCriteria({ ...criteria, rsiMax: parseFloat(t) || 0 })}
                style={{ marginBottom: 8 }}
              />

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 8 }}>
                <Text>Require MACD positive</Text>
                <Switch
                  value={!!criteria.requireMacdPositive}
                  onValueChange={(v) => setCriteria({ ...criteria, requireMacdPositive: v })}
                />
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 8 }}>
                <Text>Require price above SMA20</Text>
                <Switch
                  value={!!criteria.requireAboveSMA}
                  onValueChange={(v) => setCriteria({ ...criteria, requireAboveSMA: v })}
                />
              </View>

              <TextInput
                label="Max Results"
                keyboardType="numeric"
                value={String(criteria.maxResults ?? '')}
                onChangeText={(t) => setCriteria({ ...criteria, maxResults: Math.max(1, parseInt(t || '0', 10)) })}
                style={{ marginBottom: 8 }}
              />

              <TextInput
                label="Patterns (comma-separated)"
                value={patternsText}
                onChangeText={setPatternsText}
                placeholder="e.g., Bullish Engulfing, Hammer"
                style={{ marginBottom: 8 }}
              />
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setScanDialogVisible(false)}>Cancel</Button>
            <Button mode="contained" onPress={runCustomScan} disabled={isScanning}>Run</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
  },
  card: {
    margin: 16,
    marginBottom: 8,
    borderRadius: 12,
    overflow: 'hidden',
  },
  subtitle: {
    color: '#757575',
    marginBottom: 16,
  },
  progressContainer: {
    marginVertical: 16,
  },
  progressText: {
    textAlign: 'center',
    marginBottom: 8,
    color: '#757575',
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
  },
  scanButton: {
    flex: 1,
    marginHorizontal: 8,
  },
  presetInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  presetLabel: {
    marginRight: 8,
    color: '#757575',
  },
  presetChip: {
    backgroundColor: '#E3F2FD',
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultBadge: {
    backgroundColor: UI_CONFIG.colors.primary,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#757575',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 4,
  },
  stockSymbol: {
    fontWeight: '600',
    fontSize: 14,
  },
  stockPrice: {
    fontSize: 12,
    color: '#757575',
  },
  scoreChip: {
    elevation: 0,
  },
  changeText: {
    fontWeight: '600',
  },
  recommendationChip: {
    elevation: 0,
  },
  moreResults: {
    paddingTop: 16,
    alignItems: 'center',
  },
  moreText: {
    color: '#757575',
    fontStyle: 'italic',
  },
  opportunityItem: {
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    marginVertical: 8,
  },
  opportunityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  opportunitySymbol: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  opportunityPrice: {
    fontSize: 14,
    color: '#757575',
  },
  opportunityMetrics: {
    alignItems: 'flex-end',
  },
  opportunityChange: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  opportunityReasons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  reasonChip: {
    marginRight: 4,
    marginBottom: 4,
    backgroundColor: '#f0f0f0',
    elevation: 0,
  },
  opportunityActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tradeButton: {
    backgroundColor: UI_CONFIG.colors.primary,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: UI_CONFIG.colors.primary,
  },
  dialogScrollArea: {
    maxHeight: 400,
  },
});

export default ScannerScreen;
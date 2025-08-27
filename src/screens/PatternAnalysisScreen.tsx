import React, {useEffect, useState} from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import {
  Card,
  Title,
  Searchbar,
  Chip,
  DataTable,
  Button,
  Portal,
  Modal,
} from 'react-native-paper';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import {LineChart} from 'react-native-chart-kit';
import {useTrading} from '../context/TradingContext';
import PatternAnalysisService, {PatternResult, TechnicalIndicators} from '../services/PatternAnalysis';
import DateTimePickerModal from "react-native-modal-datetime-picker";
import moment from 'moment';

const screenWidth = Dimensions.get('window').width;

const PatternAnalysisScreen = ({navigation}: any) => {
  const {watchlist, quotes, getHistoricalData} = useTrading();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSymbol, setSelectedSymbol] = useState(watchlist[0] || '');
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [historicalData, setHistoricalData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPattern, setSelectedPattern] = useState<PatternResult | null>(null);

  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState('start'); // 'start' or 'end'
  const [startDate, setStartDate] = useState(moment().subtract(60, 'days').toDate());
  const [endDate, setEndDate] = useState(moment().toDate());

  useEffect(() => {
    if (selectedSymbol) {
      analyzeStock();
    }
  }, [selectedSymbol, startDate, endDate]);

  const showDatePicker = (mode: 'start' | 'end') => {
    setDatePickerMode(mode);
    setDatePickerVisibility(true);
  };

  const hideDatePicker = () => {
    setDatePickerVisibility(false);
  };

  const handleConfirmDate = (date: Date) => {
    if (datePickerMode === 'start') {
      setStartDate(date);
    } else {
      setEndDate(date);
    }
    hideDatePicker();
  };

  const analyzeStock = async () => {
    if (!selectedSymbol) return;

    setLoading(true);
    try {
      const formattedStartDate = moment(startDate).format('YYYY-MM-DD');
      const formattedEndDate = moment(endDate).format('YYYY-MM-DD');

      const data = await getHistoricalData(selectedSymbol, formattedStartDate, formattedEndDate);
      setHistoricalData(data);

      if (data.length > 0) {
        const analysis = PatternAnalysisService.analyzeStock(data);
        setAnalysisResult(analysis);
      }
    } catch (error) {
      console.error('Failed to analyze stock:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPatternColor = (type: string) => {
    switch (type) {
      case 'bullish': return '#4CAF50';
      case 'bearish': return '#F44336';
      default: return '#FF9800';
    }
  };

  const getRecommendationIcon = (recommendation: string) => {
    switch (recommendation) {
      case 'buy': return 'trending-up';
      case 'sell': return 'trending-down';
      default: return 'remove';
    }
  };

  const prepareChartData = () => {
    if (!historicalData || historicalData.length === 0) return null;

    const last30Days = historicalData.slice(-30);
    
    return {
      labels: last30Days.map((_, index) => {
        if (index % 5 === 0) return (index + 1).toString();
        return '';
      }),
      datasets: [{
        data: last30Days.map(d => d.close),
        color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
        strokeWidth: 2,
      }],
    };
  };

  const showPatternDetail = (pattern: PatternResult) => {
    setSelectedPattern(pattern);
    setModalVisible(true);
  };

  const filteredWatchlist = watchlist.filter(symbol =>
    symbol.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const chartData = prepareChartData();

  return (
    <ScrollView style={styles.container}>
      {/* Stock Search */}
      <Card style={styles.card}>
        <Card.Content>
          <Searchbar
            placeholder="Search stocks..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchbar}
          />
          
          <View style={styles.symbolSelector}>
            {filteredWatchlist.slice(0, 10).map((symbol, index) => (
              <Chip
                key={index}
                selected={selectedSymbol === symbol}
                onPress={() => setSelectedSymbol(symbol)}
                style={styles.symbolChip}>
                {symbol.split(':')[1]}
              </Chip>
            ))}
          </View>
        </Card.Content>
      </Card>

      {/* Date Range Selection */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Select Date Range</Title>
          <View style={styles.dateRangeContainer}>
            <Button mode="outlined" onPress={() => showDatePicker('start')} style={styles.dateButton}>
              Start Date: {moment(startDate).format('YYYY-MM-DD')}
            </Button>
            <Button mode="outlined" onPress={() => showDatePicker('end')} style={styles.dateButton}>
              End Date: {moment(endDate).format('YYYY-MM-DD')}
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Current Price */}
      {quotes[selectedSymbol] && (
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.priceContainer}>
              <View>
                <Title>{selectedSymbol.split(':')[1]}</Title>
                <Text style={styles.price}>₹{quotes[selectedSymbol].last_price}</Text>
              </View>
              <View style={styles.priceChange}>
                <Text style={[
                  styles.changeText,
                  {color: quotes[selectedSymbol].change >= 0 ? '#4CAF50' : '#F44336'}
                ]}>
                  {quotes[selectedSymbol].change >= 0 ? '+' : ''}
                  {quotes[selectedSymbol].change_percent.toFixed(2)}%
                </Text>
                <Text style={styles.volumeText}>
                  Vol: {quotes[selectedSymbol].volume.toLocaleString()}
                </Text>
              </View>
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Chart */}
      {chartData && (
        <Card style={styles.card}>
          <Card.Content>
            <Title>Price Chart</Title>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <LineChart
                data={chartData}
                width={Math.max(screenWidth - 64, 400)}
                height={220}
                chartConfig={{
                  backgroundColor: '#ffffff',
                  backgroundGradientFrom: '#ffffff',
                  backgroundGradientTo: '#ffffff',
                  decimalPlaces: 2,
                  color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                  style: {
                    borderRadius: 16,
                  },
                  propsForDots: {
                    r: '3',
                    strokeWidth: '2',
                    stroke: '#2196F3',
                  },
                }}
                bezier
                style={styles.chart}
              />
            </ScrollView>
          </Card.Content>
        </Card>
      )}

      {/* Analysis Results */}
      {analysisResult && (
        <>
          {/* Overall Recommendation */}
          <Card style={styles.card}>
            <Card.Content>
              <Title>AI Recommendation</Title>
              <View style={styles.recommendationContainer}>
                <View style={styles.recommendation}>
                  <Icon
                    name={getRecommendationIcon(analysisResult.recommendation)}
                    size={32}
                    color={getPatternColor(
                      analysisResult.recommendation === 'buy' ? 'bullish' :
                      analysisResult.recommendation === 'sell' ? 'bearish' : 'neutral'
                    )}
                  />
                  <Text style={[
                    styles.recommendationText,
                    {color: getPatternColor(
                      analysisResult.recommendation === 'buy' ? 'bullish' :
                      analysisResult.recommendation === 'sell' ? 'bearish' : 'neutral'
                    )}
                  ]}>
                    {analysisResult.recommendation.toUpperCase()}
                  </Text>
                </View>
                <View style={styles.confidence}>
                  <Text style={styles.confidenceLabel}>Confidence</Text>
                  <Text style={styles.confidenceValue}>
                    {analysisResult.confidence}%
                  </Text>
                </View>
              </View>
            </Card.Content>
          </Card>

          {/* Technical Indicators */}
          <Card style={styles.card}>
            <Card.Content>
              <Title>Technical Indicators</Title>
              <DataTable>
                <DataTable.Row>
                  <DataTable.Cell>RSI</DataTable.Cell>
                  <DataTable.Cell numeric>
                    {analysisResult.indicators.rsi.toFixed(2)}
                  </DataTable.Cell>
                  <DataTable.Cell>
                    <Chip
                      style={[styles.indicatorChip, {
                        backgroundColor: analysisResult.indicators.rsi > 70 ? '#F44336' :
                                        analysisResult.indicators.rsi < 30 ? '#4CAF50' : '#FF9800'
                      }]}
                      textStyle={{color: 'white', fontSize: 10}}>
                      {analysisResult.indicators.rsi > 70 ? 'Overbought' :
                       analysisResult.indicators.rsi < 30 ? 'Oversold' : 'Neutral'}
                    </Chip>
                  </DataTable.Cell>
                </DataTable.Row>

                <DataTable.Row>
                  <DataTable.Cell>MACD</DataTable.Cell>
                  <DataTable.Cell numeric>
                    {analysisResult.indicators.macd.macd.toFixed(2)}
                  </DataTable.Cell>
                  <DataTable.Cell>
                    <Chip
                      style={[styles.indicatorChip, {
                        backgroundColor: analysisResult.indicators.macd.macd > analysisResult.indicators.macd.signal 
                                        ? '#4CAF50' : '#F44336'
                      }]}
                      textStyle={{color: 'white', fontSize: 10}}>
                      {analysisResult.indicators.macd.macd > analysisResult.indicators.macd.signal ? 'Bullish' : 'Bearish'}
                    </Chip>
                  </DataTable.Cell>
                </DataTable.Row>

                <DataTable.Row>
                  <DataTable.Cell>SMA 20</DataTable.Cell>
                  <DataTable.Cell numeric>
                    ₹{analysisResult.indicators.movingAverages.sma20.toFixed(2)}
                  </DataTable.Cell>
                  <DataTable.Cell>
                    <Chip
                      style={[styles.indicatorChip, {
                        backgroundColor: quotes[selectedSymbol]?.last_price > analysisResult.indicators.movingAverages.sma20
                                        ? '#4CAF50' : '#F44336'
                      }]}
                      textStyle={{color: 'white', fontSize: 10}}>
                      {quotes[selectedSymbol]?.last_price > analysisResult.indicators.movingAverages.sma20 ? 'Above' : 'Below'}
                    </Chip>
                  </DataTable.Cell>
                </DataTable.Row>
              </DataTable>
            </Card.Content>
          </Card>

          {/* Detected Patterns */}
          {analysisResult.patterns.length > 0 && (
            <Card style={styles.card}>
              <Card.Content>
                <Title>Detected Patterns</Title>
                {analysisResult.patterns.map((pattern: PatternResult, index: number) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.patternItem}
                    onPress={() => showPatternDetail(pattern)}>
                    <View style={styles.patternHeader}>
                      <Text style={styles.patternName}>{pattern.name}</Text>
                      <Chip
                        style={[styles.patternChip, {backgroundColor: getPatternColor(pattern.type)}]}
                        textStyle={{color: 'white'}}>
                        {pattern.type}
                      </Chip>
                    </View>
                    <Text style={styles.patternDescription}>{pattern.description}</Text>
                    <View style={styles.patternFooter}>
                      <Text style={styles.patternConfidence}>
                        Confidence: {pattern.confidence}%
                      </Text>
                      <Icon
                        name={getRecommendationIcon(pattern.recommendation)}
                        size={20}
                        color={getPatternColor(pattern.type)}
                      />
                    </View>
                  </TouchableOpacity>
                ))}
              </Card.Content>
            </Card>
          )}

          {/* Pattern Analysis Details */}
          <Card style={styles.card}>
            <Card.Content>
              <Title>Pattern Analysis Details</Title>
              <Text style={styles.detailTitle}>Patterns Detected:</Text>
              <Text>Doji, Hammer, Engulfing (Bullish/Bearish), Head and Shoulders, Triangle (Ascending/Descending)</Text>
              <Text style={styles.detailTitle}>Data Range:</Text>
              <Text>The analysis is based on data from {moment(startDate).format('YYYY-MM-DD')} to {moment(endDate).format('YYYY-MM-DD')}.</Text>
              <Text style={styles.detailTitle}>Recommendation Logic:</Text>
              <Text>The recommendation is based on a voting system of bullish and bearish signals from technical indicators and detected patterns. For example, a bullish pattern or an oversold RSI would count as a bullish signal.</Text>
              <Text style={styles.detailTitle}>Confidence Score:</Text>
              <Text>The confidence score is calculated based on the difference between the number of bullish and bearish signals. A score of less than 50 is bearish, and a score of more than 50 is bullish.</Text>
            </Card.Content>
          </Card>
          <Card style={styles.card}>
            <Card.Content>
              <Title>Actions</Title>
              <View style={styles.actionButtons}>
                <Button
                  mode="contained"
                  onPress={() => navigation.navigate('Trading', {
                    symbol: selectedSymbol,
                    recommendation: analysisResult.recommendation,
                  })}
                  style={styles.actionButton}
                  icon="trending-up">
                  Trade Now
                </Button>
                
                <Button
                  mode="outlined"
                  onPress={() => navigation.navigate('StockDetail', {
                    symbol: selectedSymbol,
                  })}
                  style={styles.actionButton}
                  icon="chart-line">
                  Detailed Analysis
                </Button>
              </View>
            </Card.Content>
          </Card>
        </>
      )}

      {loading && (
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.loadingContainer}>
              <Text>Analyzing {selectedSymbol.split(':')[1]}...</Text>
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Pattern Detail Modal */}
      <Portal>
        <Modal
          visible={modalVisible}
          onDismiss={() => setModalVisible(false)}
          contentContainerStyle={styles.modalContent}>
          {selectedPattern && (
            <Card>
              <Card.Content>
                <Title>{selectedPattern.name}</Title>
                <Chip
                  style={[styles.patternChip, {backgroundColor: getPatternColor(selectedPattern.type)}]}
                  textStyle={{color: 'white'}}>
                  {selectedPattern.type}
                </Chip>
                
                <Text style={styles.modalDescription}>
                  {selectedPattern.description}
                </Text>
                
                <View style={styles.modalDetails}>
                  <Text>Confidence: {selectedPattern.confidence}%</Text>
                  <Text>Recommendation: {selectedPattern.recommendation.toUpperCase()}</Text>
                  {selectedPattern.targetPrice && (
                    <Text>Target Price: ₹{selectedPattern.targetPrice.toFixed(2)}</Text>
                  )}
                  {selectedPattern.stopLoss && (
                    <Text>Stop Loss: ₹{selectedPattern.stopLoss.toFixed(2)}</Text>
                  )}
                </View>
                
                <Button
                  mode="contained"
                  onPress={() => setModalVisible(false)}
                  style={styles.closeButton}>
                  Close
                </Button>
              </Card.Content>
            </Card>
          )}
        </Modal>
      </Portal>

      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode="date"
        onConfirm={handleConfirmDate}
        onCancel={hideDatePicker}
        date={datePickerMode === 'start' ? startDate : endDate}
      />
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
  searchbar: {
    marginBottom: 16,
  },
  symbolSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  symbolChip: {
    margin: 4,
  },
  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  priceChange: {
    alignItems: 'flex-end',
  },
  changeText: {
    fontSize: 18,
    fontWeight: '600',
  },
  volumeText: {
    fontSize: 12,
    color: '#757575',
    marginTop: 4,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  recommendationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  recommendation: {
    alignItems: 'center',
  },
  recommendationText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 8,
  },
  confidence: {
    alignItems: 'center',
  },
  confidenceLabel: {
    fontSize: 14,
    color: '#757575',
  },
  confidenceValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  indicatorChip: {
    elevation: 0,
  },
  patternItem: {
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    marginVertical: 8,
  },
  patternHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  patternName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  patternChip: {
    elevation: 0,
  },
  patternDescription: {
    marginVertical: 8,
    color: '#757575',
  },
  patternFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  patternConfidence: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  modalContent: {
    margin: 20,
  },
  modalDescription: {
    marginVertical: 16,
    fontSize: 16,
  },
  modalDetails: {
    marginVertical: 16,
  },
  closeButton: {
    marginTop: 16,
  },
  dateRangeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  dateButton: {
    flex: 1,
    marginHorizontal: 5,
  },
});

export default PatternAnalysisScreen;
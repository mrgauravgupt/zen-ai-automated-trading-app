import React, {useEffect, useState} from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import {Card, Title, Chip, Button, FAB} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {LineChart} from 'react-native-chart-kit';
import {useTrading} from '../context/TradingContext';
import PatternAnalysisService from '../services/PatternAnalysis';
import NewsService, {NewsItem} from '../services/NewsService';

const screenWidth = Dimensions.get('window').width;

const StockDetailScreen = ({route, navigation}: any) => {
  const {symbol} = route.params;
  const {quotes, getHistoricalData, addToWatchlist, watchlist} = useTrading();
  const [historicalData, setHistoricalData] = useState<any[]>([]);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [timeframe, setTimeframe] = useState('1M'); // 1D, 1W, 1M, 3M, 1Y
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStockData();
    loadStockNews();
    
    // Set navigation title
    navigation.setOptions({
      title: symbol.split(':')[1],
    });
  }, [symbol, timeframe]);

  const loadStockData = async () => {
    setLoading(true);
    try {
      const days = getTimeframeDays(timeframe);
      const data = await getHistoricalData(symbol, days);
      setHistoricalData(data);

      if (data.length > 0) {
        const analysis = PatternAnalysisService.analyzeStock(data);
        setAnalysisResult(analysis);
      }
    } catch (error) {
      console.error('Failed to load stock data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStockNews = async () => {
    try {
      const stockNews = await NewsService.getStockNews(symbol.split(':')[1], 20);
      setNews(stockNews);
    } catch (error) {
      console.error('Failed to load stock news:', error);
    }
  };

  const getTimeframeDays = (timeframe: string) => {
    switch (timeframe) {
      case '1D': return 1;
      case '1W': return 7;
      case '1M': return 30;
      case '3M': return 90;
      case '1Y': return 365;
      default: return 30;
    }
  };

  const prepareChartData = () => {
    if (!historicalData || historicalData.length === 0) return null;

    const dataPoints = historicalData.length > 100 
      ? historicalData.slice(-100) 
      : historicalData;

    return {
      labels: dataPoints.map((_, index) => {
        if (index % Math.ceil(dataPoints.length / 6) === 0) {
          const date = new Date(dataPoints[index].timestamp);
          return `${date.getDate()}/${date.getMonth() + 1}`;
        }
        return '';
      }),
      datasets: [{
        data: dataPoints.map(d => d.close),
        color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
        strokeWidth: 2,
      }],
    };
  };

  const getPatternColor = (type: string) => {
    switch (type) {
      case 'bullish': return '#4CAF50';
      case 'bearish': return '#F44336';
      default: return '#FF9800';
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return '#4CAF50';
      case 'negative': return '#F44336';
      default: return '#FF9800';
    }
  };

  const addToWatchlistHandler = () => {
    addToWatchlist(symbol);
  };

  const isInWatchlist = watchlist.includes(symbol);
  const quote = quotes[symbol];
  const chartData = prepareChartData();

  if (loading && !quote) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading stock data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView>
        {/* Stock Price Header */}
        {quote && (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.priceHeader}>
                <View>
                  <Title>{symbol.split(':')[1]}</Title>
                  <Text style={styles.exchange}>{symbol.split(':')[0]}</Text>
                </View>
                <View style={styles.priceInfo}>
                  <Text style={styles.price}>₹{quote.last_price}</Text>
                  <Text style={[
                    styles.change,
                    {color: quote.change >= 0 ? '#4CAF50' : '#F44336'}
                  ]}>
                    {quote.change >= 0 ? '+' : ''}{quote.change.toFixed(2)} 
                    ({quote.change_percent.toFixed(2)}%)
                  </Text>
                </View>
              </View>

              <View style={styles.ohlcContainer}>
                <View style={styles.ohlcItem}>
                  <Text style={styles.ohlcLabel}>Open</Text>
                  <Text style={styles.ohlcValue}>₹{quote.ohlc.open}</Text>
                </View>
                <View style={styles.ohlcItem}>
                  <Text style={styles.ohlcLabel}>High</Text>
                  <Text style={styles.ohlcValue}>₹{quote.ohlc.high}</Text>
                </View>
                <View style={styles.ohlcItem}>
                  <Text style={styles.ohlcLabel}>Low</Text>
                  <Text style={styles.ohlcValue}>₹{quote.ohlc.low}</Text>
                </View>
                <View style={styles.ohlcItem}>
                  <Text style={styles.ohlcLabel}>Volume</Text>
                  <Text style={styles.ohlcValue}>{quote.volume.toLocaleString()}</Text>
                </View>
              </View>

              {!isInWatchlist && (
                <Button
                  mode="outlined"
                  onPress={addToWatchlistHandler}
                  style={styles.watchlistButton}
                  icon="bookmark-outline">
                  Add to Watchlist
                </Button>
              )}
            </Card.Content>
          </Card>
        )}

        {/* Chart */}
        {chartData && (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.chartHeader}>
                <Title>Price Chart</Title>
                <View style={styles.timeframeSelector}>
                  {['1D', '1W', '1M', '3M', '1Y'].map((tf) => (
                    <TouchableOpacity
                      key={tf}
                      onPress={() => setTimeframe(tf)}
                      style={[
                        styles.timeframeButton,
                        timeframe === tf && styles.activeTimeframe
                      ]}>
                      <Text style={[
                        styles.timeframeText,
                        timeframe === tf && styles.activeTimeframeText
                      ]}>
                        {tf}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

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
            {/* Recommendation */}
            <Card style={styles.card}>
              <Card.Content>
                <Title>AI Analysis</Title>
                <View style={styles.recommendationContainer}>
                  <View style={styles.recommendation}>
                    <Icon
                      name={
                        analysisResult.recommendation === 'buy' ? 'trending-up' :
                        analysisResult.recommendation === 'sell' ? 'trending-down' : 'remove'
                      }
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

            {/* Technical Indicators Summary */}
            <Card style={styles.card}>
              <Card.Content>
                <Title>Technical Indicators</Title>
                <View style={styles.indicatorsContainer}>
                  <View style={styles.indicatorItem}>
                    <Text style={styles.indicatorLabel}>RSI</Text>
                    <Text style={styles.indicatorValue}>
                      {analysisResult.indicators.rsi.toFixed(2)}
                    </Text>
                    <Chip
                      style={[styles.indicatorChip, {
                        backgroundColor: analysisResult.indicators.rsi > 70 ? '#F44336' :
                                        analysisResult.indicators.rsi < 30 ? '#4CAF50' : '#FF9800'
                      }]}
                      textStyle={{color: 'white', fontSize: 10}}>
                      {analysisResult.indicators.rsi > 70 ? 'Overbought' :
                       analysisResult.indicators.rsi < 30 ? 'Oversold' : 'Neutral'}
                    </Chip>
                  </View>

                  <View style={styles.indicatorItem}>
                    <Text style={styles.indicatorLabel}>MACD</Text>
                    <Text style={styles.indicatorValue}>
                      {analysisResult.indicators.macd.macd.toFixed(2)}
                    </Text>
                    <Chip
                      style={[styles.indicatorChip, {
                        backgroundColor: analysisResult.indicators.macd.macd > analysisResult.indicators.macd.signal 
                                        ? '#4CAF50' : '#F44336'
                      }]}
                      textStyle={{color: 'white', fontSize: 10}}>
                      {analysisResult.indicators.macd.macd > analysisResult.indicators.macd.signal ? 'Bullish' : 'Bearish'}
                    </Chip>
                  </View>
                </View>

                <View style={styles.movingAverages}>
                  <Text style={styles.maTitle}>Moving Averages</Text>
                  <View style={styles.maContainer}>
                    <View style={styles.maItem}>
                      <Text style={styles.maLabel}>SMA 20</Text>
                      <Text style={styles.maValue}>₹{analysisResult.indicators.movingAverages.sma20.toFixed(2)}</Text>
                    </View>
                    <View style={styles.maItem}>
                      <Text style={styles.maLabel}>SMA 50</Text>
                      <Text style={styles.maValue}>₹{analysisResult.indicators.movingAverages.sma50.toFixed(2)}</Text>
                    </View>
                  </View>
                </View>
              </Card.Content>
            </Card>

            {/* Detected Patterns */}
            {analysisResult.patterns.length > 0 && (
              <Card style={styles.card}>
                <Card.Content>
                  <Title>Detected Patterns</Title>
                  {analysisResult.patterns.map((pattern: any, index: number) => (
                    <View key={index} style={styles.patternItem}>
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
                        <Text style={[
                          styles.patternRecommendation,
                          {color: getPatternColor(pattern.type)}
                        ]}>
                          {pattern.recommendation.toUpperCase()}
                        </Text>
                      </View>
                    </View>
                  ))}
                </Card.Content>
              </Card>
            )}
          </>
        )}

        {/* Recent News */}
        {news.length > 0 && (
          <Card style={styles.card}>
            <Card.Content>
              <Title>Recent News</Title>
              {news.slice(0, 5).map((item, index) => (
                <TouchableOpacity key={index} style={styles.newsItem}>
                  <View style={styles.newsHeader}>
                    <Text style={styles.newsTitle} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <Chip
                      style={[
                        styles.sentimentChip,
                        {backgroundColor: getSentimentColor(item.sentiment)}
                      ]}
                      textStyle={{color: 'white', fontSize: 10}}>
                      {item.sentiment}
                    </Chip>
                  </View>
                  <Text style={styles.newsSummary} numberOfLines={3}>
                    {item.summary}
                  </Text>
                  <Text style={styles.newsSource}>
                    {item.source} • {new Date(item.publishedAt).toLocaleDateString()}
                  </Text>
                </TouchableOpacity>
              ))}
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      {/* Trade FAB */}
      <FAB
        style={styles.fab}
        icon="trending-up"
        label="Trade"
        onPress={() => navigation.navigate('Trading', {
          symbol,
          recommendation: analysisResult?.recommendation,
        })}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    margin: 16,
    marginBottom: 8,
    borderRadius: 12,
    overflow: 'hidden',
  },
  priceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  exchange: {
    color: '#757575',
    fontSize: 14,
  },
  priceInfo: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  change: {
    fontSize: 16,
    fontWeight: '600',
  },
  ohlcContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  ohlcItem: {
    alignItems: 'center',
  },
  ohlcLabel: {
    fontSize: 12,
    color: '#757575',
  },
  ohlcValue: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  watchlistButton: {
    marginTop: 16,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  timeframeSelector: {
    flexDirection: 'row',
  },
  timeframeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginLeft: 4,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
  },
  activeTimeframe: {
    backgroundColor: '#2196F3',
  },
  timeframeText: {
    fontSize: 12,
    color: '#757575',
  },
  activeTimeframeText: {
    color: 'white',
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
  indicatorsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
  },
  indicatorItem: {
    alignItems: 'center',
  },
  indicatorLabel: {
    fontSize: 14,
    color: '#757575',
  },
  indicatorValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginVertical: 4,
  },
  indicatorChip: {
    elevation: 0,
  },
  movingAverages: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  maTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  maContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  maItem: {
    alignItems: 'center',
  },
  maLabel: {
    fontSize: 12,
    color: '#757575',
  },
  maValue: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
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
  patternRecommendation: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  newsItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  newsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  newsTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  sentimentChip: {
    elevation: 0,
  },
  newsSummary: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 8,
  },
  newsSource: {
    fontSize: 12,
    color: '#9E9E9E',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#2196F3',
  },
});

export default StockDetailScreen;
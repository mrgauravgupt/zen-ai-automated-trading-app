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
import {Card, Title, Paragraph, Chip, DataTable} from 'react-native-paper';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import {useTrading} from '../context/TradingContext';
import {useAuth} from '../context/AuthContext';
import NewsService, {NewsItem, SentimentAnalysis} from '../services/NewsService';
import RiskManagementService, {PortfolioRisk} from '../services/RiskManagement';
import ZerodhaAPI from '../services/ZerodhaAPI';

const DashboardScreen = ({navigation}: any) => {
  const {positions, watchlist, quotes, loading, refreshPositions} = useTrading();
  const {user} = useAuth();
  const [news, setNews] = useState<NewsItem[]>([]);
  const [sentiment, setSentiment] = useState<SentimentAnalysis | null>(null);
  const [portfolioRisk, setPortfolioRisk] = useState<PortfolioRisk | null>(null);
  const [margins, setMargins] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [newsData, sentimentData, marginsData] = await Promise.all([
        NewsService.getMarketNews(10),
        NewsService.getMarketSentiment(watchlist),
        ZerodhaAPI.getMargins(),
      ]);

      setNews(newsData);
      setSentiment(sentimentData);
      setMargins(marginsData);

      // Calculate portfolio risk
      if (positions.length > 0 && marginsData) {
        const portfolioValue = marginsData.equity?.net || 100000; // Default value
        const risk = RiskManagementService.calculatePortfolioRisk(
          positions,
          portfolioValue,
          []
        );
        setPortfolioRisk(risk);
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshPositions(), loadDashboardData()]);
    setRefreshing(false);
  };

  const calculatePortfolioValue = () => {
    if (!margins) return 0;
    return margins.equity?.net || 0;
  };

  const calculateTotalPnL = () => {
    return positions.reduce((sum, pos) => sum + pos.pnl, 0);
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'bullish': return '#4CAF50';
      case 'bearish': return '#F44336';
      default: return '#FF9800';
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low': return '#4CAF50';
      case 'medium': return '#FF9800';
      case 'high': return '#FF5722';
      case 'critical': return '#F44336';
      default: return '#757575';
    }
  };

  const navigateToStockDetail = (symbol: string) => {
    navigation.navigate('StockDetail', {symbol});
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }>
      
      {/* Portfolio Overview */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Portfolio Overview</Title>
          <View style={styles.portfolioRow}>
            <View style={styles.portfolioItem}>
              <Text style={styles.portfolioLabel}>Total Value</Text>
              <Text style={styles.portfolioValue}>
                ₹{calculatePortfolioValue().toLocaleString()}
              </Text>
            </View>
            <View style={styles.portfolioItem}>
              <Text style={styles.portfolioLabel}>P&L</Text>
              <Text style={[
                styles.portfolioValue,
                {color: calculateTotalPnL() >= 0 ? '#4CAF50' : '#F44336'}
              ]}>
                ₹{calculateTotalPnL().toLocaleString()}
              </Text>
            </View>
          </View>
          
          {portfolioRisk && (
            <View style={styles.riskContainer}>
              <Text style={styles.riskLabel}>Risk Level</Text>
              <Chip
                style={[styles.riskChip, {backgroundColor: getRiskColor(portfolioRisk.riskLevel)}]}
                textStyle={{color: 'white'}}>
                {portfolioRisk.riskLevel.toUpperCase()}
              </Chip>
            </View>
          )}
          
          {portfolioRisk?.alerts && portfolioRisk.alerts.length > 0 && (
            <View style={styles.alertsContainer}>
              {portfolioRisk.alerts.map((alert, index) => (
                <View key={index} style={styles.alert}>
                  <Icon name="warning" size={16} color="#FF9800" />
                  <Text style={styles.alertText}>{alert}</Text>
                </View>
              ))}
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Market Sentiment */}
      {sentiment && (
        <Card style={styles.card}>
          <Card.Content>
            <Title>Market Sentiment</Title>
            <View style={styles.sentimentRow}>
              <Chip
                style={[styles.sentimentChip, {backgroundColor: getSentimentColor(sentiment.overall)}]}
                textStyle={{color: 'white'}}>
                {sentiment.overall.toUpperCase()}
              </Chip>
              <Text style={styles.sentimentScore}>
                Score: {sentiment.score > 0 ? '+' : ''}{sentiment.score}
              </Text>
            </View>
            
            <View style={styles.sentimentFactors}>
              <View style={styles.factor}>
                <Text>News: {sentiment.factors.news}</Text>
              </View>
              <View style={styles.factor}>
                <Text>Social: {sentiment.factors.social}</Text>
              </View>
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Active Positions */}
      {positions.length > 0 && (
        <Card style={styles.card}>
          <Card.Content>
            <Title>Active Positions</Title>
            <DataTable>
              <DataTable.Header>
                <DataTable.Title>Symbol</DataTable.Title>
                <DataTable.Title numeric>Qty</DataTable.Title>
                <DataTable.Title numeric>P&L</DataTable.Title>
              </DataTable.Header>
              {positions.slice(0, 5).map((position, index) => (
                <DataTable.Row 
                  key={index}
                  onPress={() => navigateToStockDetail(position.tradingsymbol)}>
                  <DataTable.Cell>{position.tradingsymbol}</DataTable.Cell>
                  <DataTable.Cell numeric>{position.quantity}</DataTable.Cell>
                  <DataTable.Cell 
                    numeric
                    textStyle={{color: position.pnl >= 0 ? '#4CAF50' : '#F44336'}}>
                    ₹{position.pnl.toLocaleString()}
                  </DataTable.Cell>
                </DataTable.Row>
              ))}
            </DataTable>
            
            {positions.length > 5 && (
              <TouchableOpacity 
                style={styles.viewAllButton}
                onPress={() => navigation.navigate('Portfolio')}>
                <Text style={styles.viewAllText}>View All Positions</Text>
              </TouchableOpacity>
            )}
          </Card.Content>
        </Card>
      )}

      {/* Watchlist */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Watchlist</Title>
          {watchlist.slice(0, 5).map((symbol, index) => {
            const quote = quotes[symbol];
            return (
              <TouchableOpacity
                key={index}
                style={styles.watchlistItem}
                onPress={() => navigateToStockDetail(symbol)}>
                <View style={styles.watchlistLeft}>
                  <Text style={styles.symbolText}>{symbol.split(':')[1]}</Text>
                  {quote && (
                    <Text style={styles.priceText}>₹{quote.last_price}</Text>
                  )}
                </View>
                {quote && (
                  <View style={styles.watchlistRight}>
                    <Text style={[
                      styles.changeText,
                      {color: quote.change >= 0 ? '#4CAF50' : '#F44336'}
                    ]}>
                      {quote.change >= 0 ? '+' : ''}{quote.change_percent.toFixed(2)}%
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
          
          <TouchableOpacity 
            style={styles.viewAllButton}
            onPress={() => navigation.navigate('Analysis')}>
            <Text style={styles.viewAllText}>Analyze Stocks</Text>
          </TouchableOpacity>
        </Card.Content>
      </Card>

      {/* Market News */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Market News</Title>
          {news.slice(0, 3).map((item, index) => (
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
              <Paragraph numberOfLines={2}>{item.summary}</Paragraph>
              <Text style={styles.newsSource}>
                {item.source} • {new Date(item.publishedAt).toLocaleDateString()}
              </Text>
            </TouchableOpacity>
          ))}
        </Card.Content>
      </Card>

      {/* Quick Actions */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Quick Actions</Title>
          <View style={styles.quickActions}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('Trading')}>
              <Icon name="trending-up" size={24} color="#2196F3" />
              <Text style={styles.actionText}>Trade</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('Analysis')}>
              <Icon name="analytics" size={24} color="#2196F3" />
              <Text style={styles.actionText}>Analyze</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('Portfolio')}>
              <Icon name="account-balance-wallet" size={24} color="#2196F3" />
              <Text style={styles.actionText}>Portfolio</Text>
            </TouchableOpacity>
          </View>
        </Card.Content>
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
    padding: 16,
  },
  card: {
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  portfolioRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
  },
  portfolioItem: {
    alignItems: 'center',
  },
  portfolioLabel: {
    fontSize: 14,
    color: '#757575',
  },
  portfolioValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 4,
  },
  riskContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    justifyContent: 'space-between',
  },
  riskLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  riskChip: {
    elevation: 0,
  },
  alertsContainer: {
    marginTop: 12,
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  alertText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#FF9800',
  },
  sentimentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  sentimentChip: {
    elevation: 0,
  },
  sentimentScore: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  sentimentFactors: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
  },
  factor: {
    alignItems: 'center',
  },
  watchlistItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  watchlistLeft: {
    flex: 1,
  },
  watchlistRight: {
    alignItems: 'flex-end',
  },
  symbolText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  priceText: {
    fontSize: 14,
    color: '#757575',
  },
  changeText: {
    fontSize: 14,
    fontWeight: '600',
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
  newsSource: {
    fontSize: 12,
    color: '#757575',
    marginTop: 8,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
  },
  actionButton: {
    alignItems: 'center',
    padding: 16,
  },
  actionText: {
    marginTop: 8,
    fontSize: 14,
    color: '#2196F3',
    fontWeight: '600',
  },
  viewAllButton: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 8,
  },
  viewAllText: {
    color: '#2196F3',
    fontWeight: '600',
  },
});

export default DashboardScreen;
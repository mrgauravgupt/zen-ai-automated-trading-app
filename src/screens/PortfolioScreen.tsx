import React, {useEffect, useState} from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Text,
  TouchableOpacity,
} from 'react-native';
import {Card, Title, DataTable, Chip, FAB, Portal, Dialog, Button} from 'react-native-paper';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import {useTrading} from '../context/TradingContext';
import {useAuth} from '../context/AuthContext';
import ZerodhaAPI from '../services/ZerodhaAPI';
import RiskManagementService from '../services/RiskManagement';

const PortfolioScreen = ({navigation}: any) => {
  const {positions, refreshPositions, quotes} = useTrading();
  const {user} = useAuth();
  const [holdings, setHoldings] = useState<any[]>([]);
  const [margins, setMargins] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<any>(null);

  useEffect(() => {
    loadPortfolioData();
  }, []);

  const loadPortfolioData = async () => {
    try {
      const [holdingsData, marginsData, ordersData] = await Promise.all([
        ZerodhaAPI.getHoldings(),
        ZerodhaAPI.getMargins(),
        ZerodhaAPI.getOrders(),
      ]);

      setHoldings(holdingsData);
      setMargins(marginsData);
      setOrders(ordersData.filter((order: any) => order.status === 'OPEN' || order.status === 'TRIGGER PENDING'));
    } catch (error) {
      console.error('Failed to load portfolio data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshPositions(), loadPortfolioData()]);
    setRefreshing(false);
  };

  const calculatePortfolioValue = () => {
    if (!margins) return 0;
    return margins.equity?.net || 0;
  };

  const calculateTotalPnL = () => {
    const positionsPnL = positions.reduce((sum, pos) => sum + pos.pnl, 0);
    const holdingsPnL = holdings.reduce((sum, holding) => sum + (holding.pnl || 0), 0);
    return positionsPnL + holdingsPnL;
  };

  const calculateDayChange = () => {
    return positions.reduce((sum, pos) => sum + (pos.m2m || 0), 0);
  };

  const getPositionColor = (pnl: number) => {
    return pnl >= 0 ? '#4CAF50' : '#F44336';
  };

  const showPositionDetails = (position: any) => {
    setSelectedPosition(position);
    setDialogVisible(true);
  };

  const closePosition = async () => {
    if (!selectedPosition) return;

    try {
      const transactionType = selectedPosition.quantity > 0 ? 'SELL' : 'BUY';
      await ZerodhaAPI.placeOrder({
        tradingsymbol: selectedPosition.tradingsymbol,
        exchange: selectedPosition.exchange,
        transaction_type: transactionType,
        order_type: 'MARKET',
        quantity: Math.abs(selectedPosition.quantity),
        product: selectedPosition.product,
        validity: 'DAY',
      });

      setDialogVisible(false);
      await refreshPositions();
    } catch (error) {
      console.error('Failed to close position:', error);
    }
  };

  const portfolioValue = calculatePortfolioValue();
  const totalPnL = calculateTotalPnL();
  const dayChange = calculateDayChange();

  // Calculate portfolio risk
  const portfolioRisk = RiskManagementService.calculatePortfolioRisk(
    positions,
    portfolioValue,
    []
  );

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low': return '#4CAF50';
      case 'medium': return '#FF9800';
      case 'high': return '#FF5722';
      case 'critical': return '#F44336';
      default: return '#757575';
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        
        {/* Portfolio Summary */}
        <Card style={styles.card}>
          <Card.Content>
            <Title>Portfolio Summary</Title>
            
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Total Value</Text>
                <Text style={styles.summaryValue}>
                  ₹{portfolioValue.toLocaleString()}
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Total P&L</Text>
                <Text style={[
                  styles.summaryValue,
                  {color: getPositionColor(totalPnL)}
                ]}>
                  ₹{totalPnL.toLocaleString()}
                </Text>
              </View>
            </View>

            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Day Change</Text>
                <Text style={[
                  styles.summaryValue,
                  {color: getPositionColor(dayChange)}
                ]}>
                  ₹{dayChange.toLocaleString()}
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Risk Level</Text>
                <Chip
                  style={[styles.riskChip, {backgroundColor: getRiskColor(portfolioRisk.riskLevel)}]}
                  textStyle={{color: 'white'}}>
                  {portfolioRisk.riskLevel.toUpperCase()}
                </Chip>
              </View>
            </View>

            {margins && (
              <View style={styles.marginInfo}>
                <View style={styles.marginItem}>
                  <Text style={styles.marginLabel}>Available Margin</Text>
                  <Text style={styles.marginValue}>
                    ₹{(margins.equity?.available?.live_balance || 0).toLocaleString()}
                  </Text>
                </View>
                <View style={styles.marginItem}>
                  <Text style={styles.marginLabel}>Used Margin</Text>
                  <Text style={styles.marginValue}>
                    ₹{(margins.equity?.utilised?.debits || 0).toLocaleString()}
                  </Text>
                </View>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Risk Alerts */}
        {portfolioRisk.alerts.length > 0 && (
          <Card style={styles.card}>
            <Card.Content>
              <Title style={{color: '#FF9800'}}>Risk Alerts</Title>
              {portfolioRisk.alerts.map((alert, index) => (
                <View key={index} style={styles.alert}>
                  <Icon name="warning" size={20} color="#FF9800" />
                  <Text style={styles.alertText}>{alert}</Text>
                </View>
              ))}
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
                  <DataTable.Title>Action</DataTable.Title>
                </DataTable.Header>
                {positions.map((position, index) => (
                  <DataTable.Row key={index}>
                    <DataTable.Cell>
                      <TouchableOpacity onPress={() => showPositionDetails(position)}>
                        <Text style={styles.symbolText}>{position.tradingsymbol}</Text>
                      </TouchableOpacity>
                    </DataTable.Cell>
                    <DataTable.Cell numeric>
                      <Text style={{color: position.quantity > 0 ? '#4CAF50' : '#F44336'}}>
                        {position.quantity}
                      </Text>
                    </DataTable.Cell>
                    <DataTable.Cell numeric>
                      <Text style={{color: getPositionColor(position.pnl)}}>
                        ₹{position.pnl.toLocaleString()}
                      </Text>
                    </DataTable.Cell>
                    <DataTable.Cell>
                      <TouchableOpacity onPress={() => showPositionDetails(position)}>
                        <Icon name="more-vert" size={20} color="#2196F3" />
                      </TouchableOpacity>
                    </DataTable.Cell>
                  </DataTable.Row>
                ))}
              </DataTable>
            </Card.Content>
          </Card>
        )}

        {/* Holdings */}
        {holdings.length > 0 && (
          <Card style={styles.card}>
            <Card.Content>
              <Title>Holdings</Title>
              <DataTable>
                <DataTable.Header>
                  <DataTable.Title>Symbol</DataTable.Title>
                  <DataTable.Title numeric>Qty</DataTable.Title>
                  <DataTable.Title numeric>Avg Price</DataTable.Title>
                  <DataTable.Title numeric>LTP</DataTable.Title>
                  <DataTable.Title numeric>P&L</DataTable.Title>
                </DataTable.Header>
                {holdings.map((holding, index) => {
                  const quote = quotes[`NSE:${holding.tradingsymbol}`];
                  const currentPrice = quote?.last_price || holding.last_price;
                  const pnl = (currentPrice - holding.average_price) * holding.quantity;
                  
                  return (
                    <DataTable.Row key={index}>
                      <DataTable.Cell>
                        <TouchableOpacity onPress={() => navigation.navigate('StockDetail', {
                          symbol: `NSE:${holding.tradingsymbol}`
                        })}>
                          <Text style={styles.symbolText}>{holding.tradingsymbol}</Text>
                        </TouchableOpacity>
                      </DataTable.Cell>
                      <DataTable.Cell numeric>{holding.quantity}</DataTable.Cell>
                      <DataTable.Cell numeric>₹{holding.average_price.toFixed(2)}</DataTable.Cell>
                      <DataTable.Cell numeric>₹{currentPrice.toFixed(2)}</DataTable.Cell>
                      <DataTable.Cell numeric>
                        <Text style={{color: getPositionColor(pnl)}}>
                          ₹{pnl.toLocaleString()}
                        </Text>
                      </DataTable.Cell>
                    </DataTable.Row>
                  );
                })}
              </DataTable>
            </Card.Content>
          </Card>
        )}

        {/* Pending Orders */}
        {orders.length > 0 && (
          <Card style={styles.card}>
            <Card.Content>
              <Title>Pending Orders</Title>
              <DataTable>
                <DataTable.Header>
                  <DataTable.Title>Symbol</DataTable.Title>
                  <DataTable.Title>Type</DataTable.Title>
                  <DataTable.Title numeric>Qty</DataTable.Title>
                  <DataTable.Title numeric>Price</DataTable.Title>
                  <DataTable.Title>Status</DataTable.Title>
                </DataTable.Header>
                {orders.map((order, index) => (
                  <DataTable.Row key={index}>
                    <DataTable.Cell>{order.tradingsymbol}</DataTable.Cell>
                    <DataTable.Cell>
                      <Chip
                        style={[styles.typeChip, {
                          backgroundColor: order.transaction_type === 'BUY' ? '#4CAF50' : '#F44336'
                        }]}
                        textStyle={{color: 'white', fontSize: 10}}>
                        {order.transaction_type}
                      </Chip>
                    </DataTable.Cell>
                    <DataTable.Cell numeric>{order.quantity}</DataTable.Cell>
                    <DataTable.Cell numeric>
                      {order.price ? `₹${order.price}` : 'Market'}
                    </DataTable.Cell>
                    <DataTable.Cell>
                      <Chip
                        style={[styles.statusChip, {
                          backgroundColor: order.status === 'OPEN' ? '#FF9800' : '#2196F3'
                        }]}
                        textStyle={{color: 'white', fontSize: 10}}>
                        {order.status}
                      </Chip>
                    </DataTable.Cell>
                  </DataTable.Row>
                ))}
              </DataTable>
            </Card.Content>
          </Card>
        )}

        {/* Empty State */}
        {positions.length === 0 && holdings.length === 0 && (
          <Card style={styles.card}>
            <Card.Content style={styles.emptyState}>
              <Icon name="account-balance-wallet" size={64} color="#ccc" />
              <Title style={{color: '#ccc', marginTop: 16}}>No Positions</Title>
              <Text style={{color: '#ccc', textAlign: 'center', marginTop: 8}}>
                Start trading to see your positions and holdings here
              </Text>
              <Button
                mode="contained"
                onPress={() => navigation.navigate('Trading')}
                style={{marginTop: 16}}>
                Start Trading
              </Button>
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      {/* FAB for quick trade */}
      <FAB
        style={styles.fab}
        icon="trending-up"
        onPress={() => navigation.navigate('Trading')}
      />

      {/* Position Details Dialog */}
      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>Position Details</Dialog.Title>
          <Dialog.Content>
            {selectedPosition && (
              <View>
                <Text style={styles.dialogText}>
                  Symbol: {selectedPosition.tradingsymbol}
                </Text>
                <Text style={styles.dialogText}>
                  Quantity: {selectedPosition.quantity}
                </Text>
                <Text style={styles.dialogText}>
                  Average Price: ₹{selectedPosition.average_price.toFixed(2)}
                </Text>
                <Text style={styles.dialogText}>
                  Current Price: ₹{selectedPosition.last_price.toFixed(2)}
                </Text>
                <Text style={[
                  styles.dialogText,
                  {color: getPositionColor(selectedPosition.pnl)}
                ]}>
                  P&L: ₹{selectedPosition.pnl.toLocaleString()}
                </Text>
              </View>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Cancel</Button>
            <Button onPress={closePosition} textColor="#F44336">
              Close Position
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  card: {
    margin: 16,
    marginBottom: 8,
    elevation: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 16,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#757575',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 4,
  },
  riskChip: {
    elevation: 0,
    marginTop: 4,
  },
  marginInfo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  marginItem: {
    alignItems: 'center',
  },
  marginLabel: {
    fontSize: 12,
    color: '#757575',
  },
  marginValue: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  alertText: {
    marginLeft: 8,
    color: '#FF9800',
  },
  symbolText: {
    color: '#2196F3',
    fontWeight: '600',
  },
  typeChip: {
    elevation: 0,
  },
  statusChip: {
    elevation: 0,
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
    backgroundColor: '#2196F3',
  },
  dialogText: {
    fontSize: 16,
    marginVertical: 4,
  },
});

export default PortfolioScreen;
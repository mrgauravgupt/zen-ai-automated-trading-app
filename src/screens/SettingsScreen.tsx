import React, {useState, useEffect} from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Alert,
  Switch,
  Text,
  Share,
} from 'react-native';
import {
  Card,
  Title,
  List,
  Divider,
  TextInput,
  Button,
  Dialog,
  Portal,
  Paragraph,
} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useAuth} from '../context/AuthContext';
import RiskManagementService from '../services/RiskManagement';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ZerodhaAPI from '../services/ZerodhaAPI';
import StockScannerService from '../services/StockScanner';
import { useTrading } from '../context/TradingContext';
import BreezeAPI from '../services/BreezeAPI';

const ProviderSelector = () => {
  const { marketDataProvider, setMarketDataProvider } = useTrading();
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
      <Button
        mode={marketDataProvider === 'zerodha' ? 'contained' : 'outlined'}
        onPress={() => setMarketDataProvider('zerodha')}
      >Zerodha</Button>
      <Button
        mode={marketDataProvider === 'free' ? 'contained' : 'outlined'}
        onPress={() => setMarketDataProvider('free')}
      >Free (Yahoo)</Button>
      <Button
        mode={marketDataProvider === 'breeze' ? 'contained' : 'outlined'}
        onPress={() => setMarketDataProvider('breeze')}
      >Breeze</Button>
    </View>
  );
};

const BreezeCredentialsForm = () => {
  const [appKey, setAppKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem('breeze_credentials');
        if (stored) {
          const parsed = JSON.parse(stored);
          setAppKey(parsed.appKey || '');
          setSecretKey(parsed.secretKey || '');
          setAccessToken(parsed.accessToken || '');
        }
      } catch {}
    })();
  }, []);

  const save = async () => {
    try {
      setLoading(true);
      await BreezeAPI.setCredentials({ appKey, secretKey, accessToken });
      Alert.alert('Saved', 'Breeze credentials saved');
    } catch (e) {
      Alert.alert('Error', 'Failed to save Breeze credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View>
      <List.Subheader>Breeze Credentials</List.Subheader>
      <TextInput label="App Key" value={appKey} onChangeText={setAppKey} style={styles.input} />
      <TextInput label="Secret Key" value={secretKey} onChangeText={setSecretKey} secureTextEntry style={styles.input} />
      <TextInput label="Access Token" value={accessToken} onChangeText={setAccessToken} secureTextEntry style={styles.input} />
      <Button mode="contained" onPress={save} loading={loading} disabled={loading}>Save Breeze</Button>
    </View>
  );
};

const SettingsScreen = ({navigation}: any) => {
  const {logout, user} = useAuth();
  const [riskParams, setRiskParams] = useState(RiskManagementService.getRiskParameters());
  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [biometric, setBiometric] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [logoutDialogVisible, setLogoutDialogVisible] = useState(false);
  const [autoTradingEnabled, setAutoTradingEnabled] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const value = await AsyncStorage.getItem('auto_trading_enabled');
        if (value !== null) {
          setAutoTradingEnabled(value === 'true');
        }
      } catch (e) {
        // ignore
      }
    })();
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      navigation.replace('Login');
    } catch (error) {
      Alert.alert('Error', 'Failed to logout');
    }
  };

  const saveRiskParameters = () => {
    try {
      RiskManagementService.setRiskParameters(riskParams);
      Alert.alert('Success', 'Risk parameters updated successfully');
      setDialogVisible(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to update risk parameters');
    }
  };

  const generateRiskReport = () => {
    const report = RiskManagementService.generateRiskReport([], 500000);
    Alert.alert('Risk Report', report);
  };

  const handleAutoTradingToggle = async (nextValue: boolean) => {
    if (nextValue) {
      Alert.alert(
        'Enable Auto Trading?',
        'Auto trading will attempt to place orders based on signals. Keep this disabled unless you fully understand the risks. Proceed?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Enable', style: 'default', onPress: async () => {
              try {
                await AsyncStorage.setItem('auto_trading_enabled', 'true');
                setAutoTradingEnabled(true);
              } catch {}
            } },
        ]
      );
    } else {
      try {
        await AsyncStorage.setItem('auto_trading_enabled', 'false');
      } catch {}
      setAutoTradingEnabled(false);
    }
  };

  const toCsv = (rows: any[], headers: string[]): string => {
    const escape = (val: any) => {
      if (val === null || val === undefined) return '';
      const s = String(val);
      if (s.includes(',') || s.includes('\n') || s.includes('"')) {
        return '"' + s.replace(/"/g, '""') + '"';
      }
      return s;
    };
    const lines = [headers.join(',')];
    for (const row of rows) {
      const line = headers.map(h => escape((row as any)[h])).join(',');
      lines.push(line);
    }
    return lines.join('\n');
  };

  const exportData = async () => {
    try {
      const scanResults = StockScannerService.getLatestResults();

      const scanHeaders = [
        'symbol','name','exchange','lastPrice','changePercent','rsi','macd','sma20','scanScore','recommendation','timestamp'
      ];
      const scanRows = scanResults.map(r => ({
        symbol: r.symbol,
        name: r.name,
        exchange: r.exchange,
        lastPrice: r.lastPrice,
        changePercent: r.changePercent,
        rsi: r.rsi,
        macd: r.macd,
        sma20: r.sma20,
        scanScore: r.scanScore,
        recommendation: r.recommendation,
        timestamp: new Date(r.timestamp).toISOString(),
      }));

      let csv = '# Scanner Results\n' + toCsv(scanRows, scanHeaders) + '\n\n';

      // Try to include positions and holdings if available
      try {
        const positions = await ZerodhaAPI.getPositions();
        const posHeaders = [
          'tradingsymbol','exchange','quantity','average_price','last_price','pnl','product'
        ];
        const posRows = (positions.net || []).map(p => ({
          tradingsymbol: p.tradingsymbol,
          exchange: p.exchange,
          quantity: p.quantity,
          average_price: p.average_price,
          last_price: p.last_price,
          pnl: p.pnl,
          product: p.product,
        }));
        csv += '# Positions\n' + toCsv(posRows, posHeaders) + '\n\n';
      } catch (e) {
        csv += '# Positions\nUnavailable (not authenticated)\n\n';
      }

      try {
        const holdings = await ZerodhaAPI.getHoldings();
        const hHeaders = [
          'tradingsymbol','exchange','quantity','average_price','last_price','pnl'
        ];
        const hRows = (holdings || []).map((h: any) => ({
          tradingsymbol: h.tradingsymbol,
          exchange: h.exchange,
          quantity: h.quantity,
          average_price: h.average_price,
          last_price: h.last_price,
          pnl: h.pnl,
        }));
        csv += '# Holdings\n' + toCsv(hRows, hHeaders) + '\n\n';
      } catch (e) {
        csv += '# Holdings\nUnavailable (not authenticated)\n\n';
      }

      await Share.share({
        title: 'AI Trader Data Export',
        message: csv,
      });
    } catch (error) {
      Alert.alert('Export Failed', 'Could not export data.');
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* Profile Section */}
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.profileHeader}>
            <Icon name="account-circle" size={64} color="#2196F3" />
            <View style={styles.profileInfo}>
              <Title>{user?.user_name || 'Trading User'}</Title>
              <Text style={styles.profileDetail}>{user?.email || 'user@example.com'}</Text>
              <Text style={styles.profileDetail}>Member ID: {user?.user_id || 'DEMO123'}</Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Trading Settings */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>Trading Settings</Title>
          
          <List.Item
            title="Risk Management"
            description="Configure stop loss, position size limits"
            left={(props) => <List.Icon {...props} icon="security" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => setDialogVisible(true)}
          />
          
          <Divider />
          
          <List.Item
            title="Auto Trading"
            description="Enable automated trading based on AI signals"
            left={(props) => <List.Icon {...props} icon="smart-toy" />}
            right={() => (
              <Switch
                value={autoTradingEnabled}
                onValueChange={handleAutoTradingToggle}
              />
            )}
          />
          
          <Divider />
          
          <List.Item
            title="Risk Report"
            description="Generate detailed risk analysis report"
            left={(props) => <List.Icon {...props} icon="assessment" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={generateRiskReport}
          />
        </Card.Content>
      </Card>

      {/* App Settings */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>App Settings</Title>

          {/* Market Data Provider */}
          <List.Subheader>Market Data Source</List.Subheader>
          <ProviderSelector />
          
          <Divider />

          {/* Breeze Credentials */}
          <BreezeCredentialsForm />
          
          <Divider />
          
          <List.Item
            title="Notifications"
            description="Receive alerts for trading signals and market updates"
            left={(props) => <List.Icon {...props} icon="notifications" />}
            right={() => (
              <Switch
                value={notifications}
                onValueChange={setNotifications}
              />
            )}
          />
          
          <Divider />
          
          <List.Item
            title="Dark Mode"
            description="Use dark theme for better viewing experience"
            left={(props) => <List.Icon {...props} icon="dark-mode" />}
            right={() => (
              <Switch
                value={darkMode}
                onValueChange={setDarkMode}
              />
            )}
          />
          
          <Divider />
          
          <List.Item
            title="Biometric Security"
            description="Use fingerprint or face ID for app access"
            left={(props) => <List.Icon {...props} icon="fingerprint" />}
            right={() => (
              <Switch
                value={biometric}
                onValueChange={setBiometric}
              />
            )}
          />
          
          <Divider />
          
          <List.Item
            title="Data Export"
            description="Export trading history and portfolio data"
            left={(props) => <List.Icon {...props} icon="file-download" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={exportData}
          />
        </Card.Content>
      </Card>

      {/* About & Support */}
      <Card style={styles.card}>
        <Card.Content>
          <Title>About & Support</Title>
          
          <List.Item
            title="Help & FAQ"
            description="Get help with using the app"
            left={(props) => <List.Icon {...props} icon="help" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => Alert.alert('Help', 'For support, please contact us at support@aitrader.com')}
          />
          
          <Divider />
          
          <List.Item
            title="Privacy Policy"
            description="Read our privacy policy"
            left={(props) => <List.Icon {...props} icon="privacy-tip" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
          />
          
          <Divider />
          
          <List.Item
            title="Terms of Service"
            description="Read terms and conditions"
            left={(props) => <List.Icon {...props} icon="description" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
          />
          
          <Divider />
          
          <List.Item
            title="App Version"
            description="Version 1.0.0 (Build 1)"
            left={(props) => <List.Icon {...props} icon="info" />}
          />
        </Card.Content>
      </Card>

      {/* Logout */}
      <Card style={styles.card}>
        <Card.Content>
          <Button
            mode="outlined"
            onPress={() => setLogoutDialogVisible(true)}
            icon="logout"
            textColor="#F44336"
            style={styles.logoutButton}>
            Logout
          </Button>
        </Card.Content>
      </Card>

      {/* Risk Settings Dialog */}
      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>Risk Management Settings</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Max Position Size (%)"
              value={riskParams.maxPositionSize.toString()}
              onChangeText={(text) => setRiskParams({
                ...riskParams,
                maxPositionSize: parseFloat(text) || 0
              })}
              keyboardType="numeric"
              style={styles.input}
            />
            
            <TextInput
              label="Stop Loss (%)"
              value={riskParams.stopLossPercentage.toString()}
              onChangeText={(text) => setRiskParams({
                ...riskParams,
                stopLossPercentage: parseFloat(text) || 0
              })}
              keyboardType="numeric"
              style={styles.input}
            />
            
            <TextInput
              label="Take Profit (%)"
              value={riskParams.takeProfitPercentage.toString()}
              onChangeText={(text) => setRiskParams({
                ...riskParams,
                takeProfitPercentage: parseFloat(text) || 0
              })}
              keyboardType="numeric"
              style={styles.input}
            />
            
            <TextInput
              label="Max Daily Loss (%)"
              value={riskParams.maxDailyLoss.toString()}
              onChangeText={(text) => setRiskParams({
                ...riskParams,
                maxDailyLoss: parseFloat(text) || 0
              })}
              keyboardType="numeric"
              style={styles.input}
            />
            
            <TextInput
              label="Max Drawdown (%)"
              value={riskParams.maxDrawdown.toString()}
              onChangeText={(text) => setRiskParams({
                ...riskParams,
                maxDrawdown: parseFloat(text) || 0
              })}
              keyboardType="numeric"
              style={styles.input}
            />
            
            <TextInput
              label="Min Risk-Reward Ratio"
              value={riskParams.riskRewardRatio.toString()}
              onChangeText={(text) => setRiskParams({
                ...riskParams,
                riskRewardRatio: parseFloat(text) || 0
              })}
              keyboardType="numeric"
              style={styles.input}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Cancel</Button>
            <Button onPress={saveRiskParameters}>Save</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Logout Confirmation Dialog */}
      <Portal>
        <Dialog visible={logoutDialogVisible} onDismiss={() => setLogoutDialogVisible(false)}>
          <Dialog.Title>Logout</Dialog.Title>
          <Dialog.Content>
            <Paragraph>Are you sure you want to logout?</Paragraph>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setLogoutDialogVisible(false)}>Cancel</Button>
            <Button onPress={handleLogout} textColor="#F44336">Logout</Button>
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
  },
  card: {
    margin: 16,
    marginBottom: 8,
    elevation: 4,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileInfo: {
    marginLeft: 16,
    flex: 1,
  },
  profileDetail: {
    color: '#757575',
    fontSize: 14,
  },
  input: {
    marginVertical: 8,
  },
  logoutButton: {
    borderColor: '#F44336',
  },
});

export default SettingsScreen;
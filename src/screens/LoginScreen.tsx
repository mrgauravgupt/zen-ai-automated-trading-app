import React, {useState, useEffect} from 'react';
import {
  View,
  StyleSheet,
  Image,
  Alert,
  TouchableOpacity,
  Linking,
  Text,
} from 'react-native';
import {
  Card,
  Title,
  TextInput,
  Button,
  Paragraph,
  Divider,
} from 'react-native-paper';
import { MaterialIcons as Icon } from '@expo/vector-icons';
import {useAuth} from '../context/AuthContext';

const LoginScreen = ({navigation}: any) => {
  const {login, isAuthenticated, loading} = useAuth();
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigation.replace('Main');
    }
  }, [isAuthenticated]);

  const handleLogin = async () => {
    if (!apiKey || !apiSecret || !accessToken) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoginLoading(true);
    try {
      await login({
        apiKey,
        apiSecret,
        accessToken,
      });
      navigation.replace('Main');
    } catch (error) {
      Alert.alert('Login Failed', error instanceof Error ? error.message : 'Invalid credentials');
    } finally {
      setLoginLoading(false);
    }
  };

  const openZerodhaSetup = () => {
    Linking.openURL('https://kite.trade/docs/connect/v3/');
  };

  const openZerodhaConsole = () => {
    Linking.openURL('https://developers.kite.trade/');
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Title>Loading...</Title>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Logo and Title */}
      <View style={styles.header}>
        <Icon name="trending-up" size={64} color="#2196F3" />
        <Title style={styles.title}>AI Trader</Title>
        <Paragraph style={styles.subtitle}>
          Advanced Stock Trading with Pattern Analysis
        </Paragraph>
      </View>

      {/* Login Form */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Login with Zerodha</Title>
          
          <TextInput
            label="API Key"
            value={apiKey}
            onChangeText={setApiKey}
            style={styles.input}
            left={<TextInput.Icon icon="key" />}
          />

          <TextInput
            label="API Secret"
            value={apiSecret}
            onChangeText={setApiSecret}
            secureTextEntry
            style={styles.input}
            left={<TextInput.Icon icon="lock" />}
          />

          <TextInput
            label="Access Token"
            value={accessToken}
            onChangeText={setAccessToken}
            style={styles.input}
            left={<TextInput.Icon icon="vpn-key" />}
          />

          <Button
            mode="contained"
            onPress={handleLogin}
            loading={loginLoading}
            disabled={loginLoading}
            style={styles.loginButton}
            contentStyle={styles.loginButtonContent}>
            Login
          </Button>

          <Button
            mode="outlined"
            onPress={() => navigation.navigate('Demo')}
            style={styles.loginButton}>
            Try Demo
          </Button>
        </Card.Content>
      </Card>

      {/* Help Section */}
      <Card style={styles.helpCard}>
        <Card.Content>
          <Title style={styles.helpTitle}>Need Help Setting Up?</Title>
          
          <TouchableOpacity 
            style={styles.helpItem}
            onPress={openZerodhaConsole}>
            <Icon name="developer-board" size={24} color="#2196F3" />
            <View style={styles.helpText}>
              <Text style={styles.helpItemTitle}>Get API Credentials</Text>
              <Text style={styles.helpItemSubtitle}>
                Visit Zerodha Developer Console to create API app
              </Text>
            </View>
            <Icon name="open-in-new" size={20} color="#757575" />
          </TouchableOpacity>

          <Divider style={styles.divider} />

          <TouchableOpacity 
            style={styles.helpItem}
            onPress={openZerodhaSetup}>
            <Icon name="help" size={24} color="#2196F3" />
            <View style={styles.helpText}>
              <Text style={styles.helpItemTitle}>API Documentation</Text>
              <Text style={styles.helpItemSubtitle}>
                Learn how to generate access tokens
              </Text>
            </View>
            <Icon name="open-in-new" size={20} color="#757575" />
          </TouchableOpacity>
        </Card.Content>
      </Card>

      {/* Features Preview */}
      <Card style={styles.featuresCard}>
        <Card.Content>
          <Title style={styles.featuresTitle}>App Features</Title>
          
          <View style={styles.feature}>
            <Icon name="analytics" size={20} color="#4CAF50" />
            <Text style={styles.featureText}>Advanced Pattern Analysis</Text>
          </View>
          
          <View style={styles.feature}>
            <Icon name="security" size={20} color="#4CAF50" />
            <Text style={styles.featureText}>Risk Management & Stop Loss</Text>
          </View>
          
          <View style={styles.feature}>
            <Icon name="newspaper" size={20} color="#4CAF50" />
            <Text style={styles.featureText}>Market News & Sentiment Analysis</Text>
          </View>
          
          <View style={styles.feature}>
            <Icon name="auto-awesome" size={20} color="#4CAF50" />
            <Text style={styles.featureText}>AI-Powered Trading Recommendations</Text>
          </View>
        </Card.Content>
      </Card>

      {/* Disclaimer */}
      <View style={styles.disclaimer}>
        <Paragraph style={styles.disclaimerText}>
          ⚠️ Trading in stocks involves risk. Please trade responsibly and never risk more than you can afford to lose.
        </Paragraph>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginVertical: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2196F3',
    marginTop: 16,
  },
  subtitle: {
    textAlign: 'center',
    color: '#757575',
    marginTop: 8,
  },
  card: {
    marginBottom: 16,
    elevation: 4,
  },
  cardTitle: {
    textAlign: 'center',
    marginBottom: 16,
    color: '#333',
  },
  input: {
    marginVertical: 8,
  },
  loginButton: {
    marginTop: 24,
  },
  loginButtonContent: {
    height: 50,
  },
  helpCard: {
    marginBottom: 16,
    elevation: 4,
  },
  helpTitle: {
    marginBottom: 16,
    color: '#333',
  },
  helpItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  helpText: {
    flex: 1,
    marginLeft: 16,
  },
  helpItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  helpItemSubtitle: {
    fontSize: 14,
    color: '#757575',
    marginTop: 2,
  },
  divider: {
    marginVertical: 8,
  },
  featuresCard: {
    marginBottom: 16,
    elevation: 4,
  },
  featuresTitle: {
    marginBottom: 16,
    color: '#333',
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
  },
  featureText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#333',
  },
  disclaimer: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#FFF3E0',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFB74D',
  },
  disclaimerText: {
    textAlign: 'center',
    color: '#E65100',
    fontSize: 14,
  },
});

export default LoginScreen;
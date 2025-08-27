import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createStackNavigator} from '@react-navigation/stack';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import {Provider as PaperProvider} from 'react-native-paper';
import AppTheme from './src/theme';

// Screens
import DashboardScreen from './src/screens/DashboardScreen';
import PatternAnalysisScreen from './src/screens/PatternAnalysisScreen';
import TradingScreen from './src/screens/TradingScreen';
import PortfolioScreen from './src/screens/PortfolioScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import LoginScreen from './src/screens/LoginScreen';
import StockDetailScreen from './src/screens/StockDetailScreen';
import ScannerScreen from './src/screens/ScannerScreen';
import DemoPatternOrderScreen from './src/screens/DemoPatternOrderScreen';
import AutoTraderScreen from './src/screens/AutoTraderScreen';

// Context
import {AuthProvider} from './src/context/AuthContext';
import {TradingProvider} from './src/context/TradingContext';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        tabBarIcon: ({focused, color, size}) => {
          let iconName = 'dashboard';

          if (route.name === 'Dashboard') {
            iconName = focused ? 'dashboard' : 'dashboard';
          } else if (route.name === 'Analysis') {
            iconName = focused ? 'analytics' : 'analytics';
          } else if (route.name === 'Trading') {
            iconName = focused ? 'trending-up' : 'trending-up';
          } else if (route.name === 'Scanner') {
            iconName = focused ? 'search' : 'search';
          } else if (route.name === 'Portfolio') {
            iconName = focused ? 'account-balance-wallet' : 'account-balance-wallet';
          } else if (route.name === 'Demo') {
            iconName = focused ? 'test-tube' : 'test-tube';
          } else if (route.name === 'AutoTrader') {
            iconName = focused ? 'robot' : 'robot';
          } else if (route.name === 'Settings') {
            iconName = focused ? 'settings' : 'settings';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#2196F3',
        tabBarInactiveTintColor: 'gray',
      })}>
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Analysis" component={PatternAnalysisScreen} />
      <Tab.Screen name="Trading" component={TradingScreen} />
      <Tab.Screen name="Scanner" component={ScannerScreen} />
      <Tab.Screen name="Portfolio" component={PortfolioScreen} />
      <Tab.Screen name="AutoTrader" component={AutoTraderScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

function AppStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Login" component={LoginScreen} options={{headerShown: false}} />
      <Stack.Screen name="Main" component={MainTabs} options={{headerShown: false}} />
      <Stack.Screen name="StockDetail" component={StockDetailScreen} />
      <Stack.Screen name="Demo" component={DemoPatternOrderScreen} />
    </Stack.Navigator>
  );
}

function App(): JSX.Element {
  return (
    <PaperProvider theme={AppTheme}>
      <AuthProvider>
        <TradingProvider>
          <NavigationContainer>
            <AppStack />
          </NavigationContainer>
        </TradingProvider>
      </AuthProvider>
    </PaperProvider>
  );
}

export default App;
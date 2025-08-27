# AI Trader - Advanced Stock Trading App

A comprehensive React Native mobile application for stock trading with advanced pattern analysis, risk management, and Zerodha API integration.

## Features

### 🤖 AI-Powered Analysis
- Advanced stock pattern recognition (Head & Shoulders, Triangles, Candlestick patterns)
- Technical indicators (RSI, MACD, Moving Averages, Bollinger Bands, ATR)
- Market sentiment analysis from news sources
- AI-driven trading recommendations

### 📈 Trading Capabilities  
- Real-time stock quotes and charts
- Place BUY/SELL orders with MARKET/LIMIT types
- Automated stop-loss and take-profit orders
- Risk-reward ratio calculation
- Portfolio position tracking

### 🛡️ Risk Management
- Position size optimization
- Dynamic stop-loss based on ATR
- Portfolio risk assessment
- Daily loss limits and drawdown protection
- Real-time risk alerts

### 📰 Market Intelligence
- Real-time market news integration
- Sentiment analysis of news articles
- Stock-specific news filtering
- Market overview with sentiment indicators

### 📱 User Experience
- Clean, intuitive mobile interface
- Real-time data updates via WebSocket
- Comprehensive portfolio dashboard
- Detailed stock analysis screens
- Customizable watchlists

## Tech Stack

- **Frontend**: React Native, TypeScript
- **Navigation**: React Navigation v6
- **UI Components**: React Native Paper, React Native Elements
- **Charts**: React Native Chart Kit
- **Data Storage**: AsyncStorage
- **API Integration**: Zerodha Kite API
- **Real-time Data**: WebSocket

## Prerequisites

Before setting up the app, ensure you have:

1. **React Native Development Environment**
   - Node.js (v14 or higher)
   - React Native CLI
   - Android Studio (for Android development)
   - Xcode (for iOS development, macOS only)

2. **Zerodha Account & API Access**
   - Active Zerodha trading account
   - Kite Connect API subscription
   - API credentials (API Key, Secret, Access Token)

## Installation

### 1. Clone Repository
```bash
git clone <repository-url>
cd AiTrader
```

### 2. Install Dependencies
```bash
npm install
# or
yarn install
```

### 3. iOS Setup (macOS only)
```bash
cd ios && pod install
```

### 4. Android Setup
Ensure Android SDK is configured and emulator/device is connected.

## Zerodha API Setup

### 1. Create Kite Connect App
1. Visit [Zerodha Developer Console](https://developers.kite.trade/)
2. Login with your Zerodha credentials
3. Create a new app
4. Note down your API Key and Secret

### 2. Generate Access Token
1. Follow Zerodha's authentication flow
2. Generate access token using your API credentials
3. Store the access token securely

### 3. Configure API Keys
The app will prompt you to enter your Zerodha credentials on first login:
- **API Key**: Your Kite Connect API key
- **API Secret**: Your Kite Connect API secret  
- **Access Token**: Your generated access token

## Running the App

### Development Mode

**Android:**
```bash
npm run android
# or
yarn android
```

**iOS:**
```bash
npm run ios
# or
yarn ios
```

### Start Metro Bundler
```bash
npm start
# or
yarn start
```

## Configuration

### Risk Management Parameters
Default risk parameters can be modified in the Settings screen:
- Maximum position size: 10% of portfolio
- Stop loss percentage: 2%
- Take profit percentage: 6%
- Maximum daily loss: 5%
- Maximum drawdown: 15%
- Minimum risk-reward ratio: 1:2

### News API Configuration
To enable news functionality, update the API key in `src/services/NewsService.ts`:
```typescript
private apiKey = 'your-news-api-key'; // Replace with actual API key
```

## App Structure

```
src/
├── components/          # Reusable UI components
├── context/            # React Context for state management
│   ├── AuthContext.tsx     # Authentication state
│   └── TradingContext.tsx  # Trading data state
├── screens/            # App screens
│   ├── DashboardScreen.tsx    # Portfolio overview
│   ├── PatternAnalysisScreen.tsx # Stock analysis
│   ├── TradingScreen.tsx      # Order placement
│   ├── PortfolioScreen.tsx    # Positions & holdings
│   ├── StockDetailScreen.tsx  # Individual stock details
│   ├── LoginScreen.tsx        # Authentication
│   └── SettingsScreen.tsx     # App settings
└── services/           # API and business logic
    ├── ZerodhaAPI.ts         # Zerodha API integration
    ├── PatternAnalysis.ts    # Technical analysis engine
    ├── NewsService.ts        # News and sentiment analysis
    └── RiskManagement.ts     # Risk calculation and management
```

## Key Features Explained

### Pattern Analysis Engine
The app includes a comprehensive pattern analysis system that:
- Detects candlestick patterns (Doji, Hammer, Engulfing)
- Identifies chart patterns (Head & Shoulders, Triangles)
- Calculates technical indicators
- Provides confidence-based recommendations

### Risk Management System
Advanced risk management features:
- Position size calculation based on portfolio percentage
- Dynamic stop-loss using Average True Range (ATR)
- Portfolio-level risk assessment
- Real-time alerts for risk breaches

### Real-time Data Integration
- WebSocket connection for live quotes
- Automatic position updates
- Real-time P&L calculation
- Live market sentiment updates

## Trading Workflow

1. **Login** with Zerodha credentials
2. **Dashboard** shows portfolio overview and market sentiment
3. **Analysis** screen for pattern recognition and stock research
4. **Trading** screen for order placement with risk calculation
5. **Portfolio** screen for position monitoring
6. **Risk Management** alerts and automated stop-losses

## Security & Compliance

- Secure storage of API credentials
- Local data encryption using AsyncStorage
- Risk limits to prevent excessive losses
- Compliance with Zerodha API guidelines

## Limitations & Disclaimers

⚠️ **Important Notice:**
- This is a demo/educational application
- Test thoroughly before live trading
- Past performance doesn't guarantee future results
- Trading involves risk of financial loss
- Use proper risk management at all times

### Known Limitations:
- Requires active internet connection
- Limited to Zerodha API functionality
- News sentiment analysis is basic
- Pattern recognition is simplified for demonstration

## Support & Development

### Getting Help
- Check the built-in Help & FAQ in Settings
- Review Zerodha API documentation
- Contact support at: support@example.com

### Contributing
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Changelog

### Version 1.0.0 (Initial Release)
- Complete trading app with Zerodha integration
- Pattern analysis and technical indicators
- Risk management system
- News and sentiment analysis
- Portfolio management
- Mobile-first responsive design

---

**Disclaimer:** This software is for educational and demonstration purposes. Always conduct your own research and consult with financial advisors before making investment decisions. Trading in stocks involves risk and you could lose money.
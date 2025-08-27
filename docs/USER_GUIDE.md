# AI Trader - User Guide

## Table of Contents
1. [Getting Started](#getting-started)
2. [App Overview](#app-overview)
3. [Screen by Screen Guide](#screen-by-screen-guide)
4. [Features & Functionality](#features--functionality)
5. [Trading Strategies](#trading-strategies)
6. [Risk Management](#risk-management)
7. [Troubleshooting](#troubleshooting)
8. [Best Practices](#best-practices)

---

## Getting Started

### Prerequisites
- Android 6.0+ or iOS 11.0+ device
- Active internet connection
- Zerodha trading account
- Zerodha Kite Connect API access

### First Time Setup

#### Step 1: Install the App
```bash
# For development/testing
npm install
npm run android  # For Android
npm run ios      # For iOS
```

#### Step 2: Zerodha API Setup
1. Visit [Zerodha Developer Console](https://developers.kite.trade/)
2. Login with your Zerodha credentials
3. Create a new app:
   - App Name: "AI Trader" (or your preferred name)
   - App Type: "Web"
   - Redirect URL: Use any valid URL (e.g., https://127.0.0.1:8080)
4. Note down your **API Key** and **API Secret**

#### Step 3: Generate Access Token
1. Use Zerodha's login flow to get an access token
2. Visit: `https://kite.trade/connect/login?api_key=YOUR_API_KEY`
3. Login and authorize the app
4. Extract the access token from the redirect URL

#### Step 4: First Login
1. Open the AI Trader app
2. Enter your Zerodha credentials:
   - **User ID**: Your Zerodha client ID
   - **Password**: Your Zerodha password
   - **API Key**: From Developer Console
   - **Access Token**: From authorization flow
3. Tap "Login"

---

## App Overview

### Navigation Structure
The app uses a bottom tab navigation with 6 main screens:

- **Dashboard** 🏠 - Portfolio overview and market sentiment
- **Analysis** 📊 - AI-powered stock pattern analysis
- **Trading** 📈 - Place orders and manage trades
- **Scanner** 🔍 - Find trading opportunities (NEW!)
- **Portfolio** 💼 - View positions and holdings
- **Settings** ⚙️ - App configuration and risk management

---

## Screen by Screen Guide

### 1. Dashboard Screen 🏠

**Purpose**: Get a complete overview of your trading activity and market conditions.

**Key Features**:
- **Portfolio Summary**: Total value, P&L, day change
- **Market Sentiment**: AI-analyzed market mood with news integration
- **Quick Stats**: Active positions, day's top gainers/losers
- **Recent Activity**: Latest trades and orders
- **News Feed**: Market news with sentiment analysis

**How to Use**:
1. View your portfolio performance at the top
2. Check market sentiment indicator (Bullish/Bearish/Neutral)
3. Review recent news and their sentiment impact
4. Use quick action buttons to navigate to trading or analysis
5. Pull down to refresh data

**Pro Tips**:
- The sentiment indicator combines news analysis with technical indicators
- Green indicators suggest bullish conditions, red suggests bearish
- News sentiment affects individual stock recommendations

---

### 2. Analysis Screen 📊

**Purpose**: Get AI-powered technical analysis and trading recommendations for any stock.

**Key Features**:
- **Stock Search**: Search and select from your watchlist
- **Price Charts**: Interactive price charts with multiple timeframes
- **AI Recommendations**: BUY/SELL/HOLD signals with confidence scores
- **Technical Indicators**: RSI, MACD, Moving Averages, Bollinger Bands
- **Pattern Detection**: Candlestick and chart patterns
- **Recent News**: Stock-specific news with sentiment

**How to Use**:
1. **Search Stocks**: Use the search bar or select from watchlist chips
2. **View Chart**: Analyze price movement and patterns
3. **Check AI Recommendation**: 
   - Green = BUY signal
   - Red = SELL signal  
   - Orange = HOLD/Neutral
4. **Review Technical Indicators**:
   - RSI: Overbought (>70), Oversold (<30)
   - MACD: Bullish (above signal), Bearish (below signal)
   - Moving Averages: Price above/below trend lines
5. **Identify Patterns**: Review detected patterns and their confidence
6. **Read News**: Check recent news and sentiment impact

**Understanding Indicators**:
- **RSI (Relative Strength Index)**: Momentum indicator
  - Above 70: Potentially overbought (consider selling)
  - Below 30: Potentially oversold (consider buying)
- **MACD**: Trend following momentum indicator
  - MACD above Signal: Bullish momentum
  - MACD below Signal: Bearish momentum
- **Moving Averages**: Trend direction
  - Price above SMA20: Short-term uptrend
  - Price below SMA20: Short-term downtrend

**Pro Tips**:
- Use multiple timeframes for better analysis
- Don't rely on single indicators - look for confluence
- Higher confidence scores (80%+) are more reliable
- Combine technical analysis with fundamental news

---

### 3. Trading Screen 📈

**Purpose**: Execute trades with AI assistance and risk management.

**Key Features**:
- **Order Placement**: Market and Limit orders
- **Risk Calculator**: Automatic position sizing
- **Stop Loss/Take Profit**: Automated risk management
- **Order Preview**: Review before execution
- **Quick Trade**: One-tap trading from analysis recommendations

**How to Use**:
1. **Select Stock**: Choose from watchlist or search
2. **Choose Order Type**:
   - **Market**: Execute immediately at current price
   - **Limit**: Set specific buy/sell price
3. **Set Quantity**: 
   - Use "Auto Size" for AI-recommended position sizing
   - Or enter manual quantity
4. **Risk Management**:
   - Set Stop Loss percentage (default 2%)
   - Set Take Profit percentage (default 6%)
5. **Review & Execute**: Check order details and confirm

**Order Types Explained**:
- **Market Order**: Executes immediately at best available price
  - Use when you want quick execution
  - Price may vary slightly from displayed quote
- **Limit Order**: Executes only at specified price or better
  - Use when price precision matters
  - May not execute if price doesn't reach limit

**Position Sizing**:
- **Conservative**: 5% of portfolio per trade
- **Moderate**: 10% of portfolio per trade
- **Aggressive**: 15% of portfolio per trade

**Pro Tips**:
- Always set stop losses to limit downside risk
- Use limit orders during volatile periods
- Review risk-reward ratio before trading
- Start with smaller positions while learning

---

### 4. Scanner Screen 🔍 ⭐ NEW!

**Purpose**: Discover trading opportunities using AI-powered stock scanning.

**Key Features**:
- **Quick Scan**: Scan popular indices (Nifty 50, Bank Nifty, etc.)
- **Preset Scans**: Pre-configured strategies for different trading styles
- **Custom Filters**: Create your own scanning criteria
- **Real-time Results**: Live scoring and ranking of opportunities
- **Detailed Analysis**: Each result includes patterns, indicators, and reasoning

**Available Preset Scans**:

1. **Momentum Breakout**
   - High volume (2x average)
   - Price movement 3-15%
   - Above 20-day moving average
   - RSI between 40-80

2. **Oversold Bounce**  
   - RSI between 20-35
   - Recent price decline
   - Good for contrarian plays

3. **Pattern Breakout**
   - Specific chart patterns detected
   - Bullish formations
   - Above moving averages

4. **High Volume**
   - Unusual volume spikes (3x+)
   - Indicates institutional activity
   - Price movement confirmation

5. **Small Cap Growth**
   - Price range ₹50-500
   - Strong growth momentum
   - Above average volume

**How to Use the Scanner**:

1. **Quick Scan**: 
   - Tap "Quick Scan" for immediate results
   - Scans top liquid stocks from major indices

2. **Preset Scans**:
   - Tap "Preset Scans"
   - Choose strategy that matches your trading style
   - Review results and pick opportunities

3. **Understanding Results**:
   - **Scan Score**: Overall opportunity rating (0-100)
     - 80+: Strong opportunity
     - 60-79: Good opportunity  
     - Below 60: Filtered out
   - **Recommendation**: BUY/SELL/HOLD based on analysis
   - **Scan Reasons**: Why the stock was flagged
   - **Technical Metrics**: Key indicators at a glance

4. **Taking Action**:
   - Tap stock symbol for detailed analysis
   - Use "Trade" button for quick order placement
   - Add to watchlist for monitoring

**Pro Tips**:
- Run scans during market hours for best results
- Focus on stocks with scores above 70
- Verify scanner results with detailed analysis
- Scanner updates automatically every 5 minutes

---

### 5. Portfolio Screen 💼

**Purpose**: Monitor your positions, holdings, and overall portfolio performance.

**Key Features**:
- **Portfolio Summary**: Total value, P&L, risk assessment
- **Active Positions**: Intraday and swing positions
- **Holdings**: Long-term investments
- **Pending Orders**: Open buy/sell orders
- **Risk Metrics**: Real-time risk level monitoring

**How to Use**:
1. **Monitor Performance**: 
   - Check total portfolio value and daily changes
   - Review individual position P&L
2. **Risk Assessment**:
   - Monitor risk level indicator (Low/Medium/High/Critical)
   - Review risk alerts if any
3. **Position Management**:
   - Tap positions to view details
   - Close positions directly from the screen
4. **Order Management**:
   - Review pending orders
   - Cancel orders if needed

**Risk Level Indicators**:
- 🟢 **Low Risk**: Well-diversified, within limits
- 🟡 **Medium Risk**: Moderate concentration, monitor closely  
- 🟠 **High Risk**: High concentration or volatility
- 🔴 **Critical Risk**: Immediate attention required

**Pro Tips**:
- Regularly review risk alerts
- Don't ignore stop-loss recommendations
- Diversify across sectors and stocks
- Monitor margin utilization

---

### 6. Settings Screen ⚙️

**Purpose**: Configure app behavior, risk parameters, and account settings.

**Key Sections**:

#### Trading Settings
- **Risk Management**: Configure stop loss, position sizes, daily loss limits
- **Auto Trading**: Enable/disable automated signal execution (coming soon)
- **Risk Report**: Generate detailed portfolio risk analysis

#### App Settings  
- **Notifications**: Toggle alerts for trades, patterns, news
- **Dark Mode**: Switch UI theme
- **Biometric Security**: Enable fingerprint/face ID protection
- **Data Export**: Export trading history and portfolio data

#### Risk Management Configuration
Access via Trading Settings → Risk Management:

- **Max Position Size**: Maximum % of portfolio per trade (default 10%)
- **Stop Loss %**: Automatic stop loss percentage (default 2%)
- **Take Profit %**: Automatic profit booking percentage (default 6%)
- **Max Daily Loss**: Maximum loss per day as % of portfolio (default 5%)
- **Max Drawdown**: Maximum portfolio decline from peak (default 15%)
- **Min Risk-Reward**: Minimum profit/loss ratio for trades (default 1:2)

**How to Configure Risk Settings**:
1. Go to Settings → Trading Settings → Risk Management
2. Adjust parameters based on your risk tolerance:
   - **Conservative**: Lower percentages (5%, 1%, 3%)
   - **Moderate**: Default settings (10%, 2%, 6%)
   - **Aggressive**: Higher percentages (15%, 3%, 9%)
3. Tap "Save" to apply changes

---

## Features & Functionality

### AI-Powered Analysis Engine

The app's AI system combines multiple analysis techniques:

1. **Technical Pattern Recognition**:
   - Candlestick patterns (Doji, Hammer, Engulfing)
   - Chart formations (Head & Shoulders, Triangles)
   - Support and resistance levels

2. **Technical Indicators**:
   - RSI for momentum
   - MACD for trend following
   - Moving averages for trend direction
   - Bollinger Bands for volatility
   - ATR for risk measurement

3. **Market Sentiment Analysis**:
   - Real-time news processing
   - Sentiment scoring of articles
   - Impact assessment on stock prices

4. **Risk Assessment**:
   - Portfolio diversification analysis
   - Position sizing recommendations
   - Dynamic stop loss calculations

### Real-Time Data Integration

- **WebSocket Connections**: Live price updates
- **News Feeds**: Real-time market news
- **Order Updates**: Instant execution notifications
- **Position Tracking**: Live P&L calculations

---

## Trading Strategies

### 1. Momentum Trading
**Best For**: Intraday traders, trend followers

**Process**:
1. Use Scanner → Momentum Breakout preset
2. Look for scores above 75
3. Confirm with volume surge (2x+ average)
4. Enter on breakout with tight stop loss

**Risk Management**:
- Stop Loss: 1-2% below entry
- Take Profit: 3-6% above entry
- Max position size: 10% of portfolio

### 2. Mean Reversion
**Best For**: Swing traders, contrarian investors

**Process**:
1. Use Scanner → Oversold Bounce preset
2. Look for RSI below 30 with positive news
3. Wait for bounce confirmation
4. Enter with wider stops

**Risk Management**:
- Stop Loss: 3-5% below entry
- Take Profit: 8-12% above entry
- Max position size: 5-8% of portfolio

### 3. Pattern Trading
**Best For**: Technical analysis enthusiasts

**Process**:
1. Use Analysis screen for detailed pattern study
2. Wait for confirmed breakouts
3. Use pattern-specific targets
4. Follow traditional pattern rules

**Risk Management**:
- Varies by pattern
- Use ATR-based stop losses
- Target pattern-measured moves

### 4. News-Based Trading
**Best For**: Fundamental-aware traders

**Process**:
1. Monitor Dashboard news sentiment
2. Look for high-impact positive/negative news
3. Combine with technical levels
4. Quick execution on news breaks

**Risk Management**:
- Tight stops (1-2%)
- Quick profit taking
- Smaller position sizes due to volatility

---

## Risk Management

### Core Principles

1. **Never Risk More Than You Can Afford to Lose**
   - Set maximum daily loss limits
   - Use position sizing rules
   - Diversify across stocks/sectors

2. **Always Use Stop Losses**
   - Every trade should have a predefined exit
   - Use trailing stops for winning positions
   - Don't move stops against your position

3. **Position Sizing is Key**
   - Larger conviction = larger position (within limits)
   - New strategies = smaller positions
   - Volatile stocks = smaller positions

4. **Diversification**
   - Maximum 20% in any single sector
   - Maximum 10% in any single stock
   - Spread risk across different strategies

### App-Assisted Risk Management

The app automatically helps with:

1. **Position Sizing Calculator**:
   - Suggests optimal trade size based on stop loss
   - Considers portfolio percentage limits
   - Adjusts for volatility (ATR-based)

2. **Risk Alerts**:
   - Portfolio concentration warnings
   - Drawdown limit alerts
   - Margin utilization notifications

3. **Automatic Stop Losses**:
   - Placed automatically with every trade
   - Adjusted based on volatility
   - Trail winners automatically

4. **Risk Reports**:
   - Daily risk assessment
   - Portfolio diversification analysis
   - Performance attribution

---

## Troubleshooting

### Common Issues & Solutions

#### 1. Login Problems
**Issue**: Can't login with Zerodha credentials

**Solutions**:
- Verify API Key and Access Token are correct
- Check if Kite Connect subscription is active
- Ensure access token hasn't expired
- Try logging out and back in to Kite web platform

#### 2. Data Not Loading
**Issue**: Quotes, charts, or analysis not updating

**Solutions**:
- Check internet connection
- Pull down to refresh manually  
- Restart the app
- Verify market hours (9:15 AM - 3:30 PM for Indian markets)

#### 3. Orders Not Placing
**Issue**: Trade execution fails

**Solutions**:
- Verify sufficient margin/balance
- Check if market is open
- Ensure stock symbol is valid
- Review order parameters (quantity, price)
- Check for circuit limits on the stock

#### 4. Analysis Not Working
**Issue**: Pattern analysis or indicators showing errors

**Solutions**:
- Ensure sufficient historical data (need at least 20 days)
- Check stock liquidity (very low-volume stocks may fail)
- Try with different stock or timeframe
- Update app to latest version

#### 5. Scanner No Results
**Issue**: Stock scanner returns empty results

**Solutions**:
- Adjust scan criteria (less restrictive)
- Try different market hours
- Check if any stocks meet the criteria manually
- Use preset scans instead of custom filters

### Getting Help

1. **In-App Help**: Settings → Help & FAQ
2. **Contact Support**: settings@aitrader.example.com
3. **Zerodha Issues**: Contact Zerodha support directly
4. **Technical Issues**: Check app logs in Settings → About

---

## Best Practices

### For New Users

1. **Start Small**:
   - Use paper trading feature first (if available)
   - Begin with very small position sizes
   - Focus on learning rather than profits

2. **Learn the Tools**:
   - Spend time understanding each indicator
   - Practice pattern recognition
   - Test different scanning strategies

3. **Develop Discipline**:
   - Always use stop losses
   - Don't override the risk management system
   - Keep a trading journal

### For Experienced Users

1. **Optimize Your Strategy**:
   - Backtest using historical data
   - Refine scanning criteria based on results
   - Adjust risk parameters for your style

2. **Stay Informed**:
   - Monitor news sentiment indicators
   - Combine multiple analysis methods
   - Keep up with market regime changes

3. **Risk Management**:
   - Regular portfolio reviews
   - Adjust position sizes based on market volatility
   - Don't become over-reliant on any single signal

### General Guidelines

1. **Market Hours Awareness**:
   - Pre-market: 9:00-9:15 AM (orders can be placed)
   - Regular session: 9:15 AM - 3:30 PM
   - Post-market: Limited activity

2. **News Impact**:
   - Major news can override technical signals
   - Earnings announcements create high volatility
   - Macro events affect entire market sentiment

3. **Technology Limitations**:
   - App depends on internet connectivity
   - API rate limits may cause delays during high-volume periods
   - Always have backup plan for order management

4. **Regulatory Compliance**:
   - Follow all applicable trading regulations
   - Maintain proper tax records
   - Understand margin requirements and restrictions

---

## Conclusion

The AI Trader app combines the power of artificial intelligence with professional-grade trading tools to help you make better trading decisions. Remember that trading involves risk, and no system can guarantee profits. Use the app's features to enhance your analysis and risk management, but always apply your own judgment and never trade with money you cannot afford to lose.

For the best results:
- Start conservatively and gradually increase your activity
- Use the risk management features consistently
- Combine AI insights with your own market knowledge
- Keep learning and adapting your strategies

Happy trading! 📈

---

*Disclaimer: This software is for educational and informational purposes. Past performance does not guarantee future results. Trading involves risk of financial loss. Always conduct your own research and consult with financial advisors before making investment decisions.*
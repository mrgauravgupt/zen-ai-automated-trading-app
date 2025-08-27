# AI Trader - Quick Start Guide

## ⚡ Get Started in 5 Minutes

### 1. Prerequisites Check ✅
- [ ] **Node.js 16+** installed
- [ ] **React Native CLI** installed  
- [ ] **Android Studio** or **Xcode** set up
- [ ] **Zerodha Trading Account** active
- [ ] **Kite Connect Subscription** purchased

### 2. Installation 📦
```bash
cd /Users/hexa/Desktop/AiTrader
npm install

# For iOS (macOS only)
cd ios && pod install && cd ..
```

### 3. Run the App 🚀
```bash
# Android
npm run android

# iOS
npm run ios

# Start Metro Bundler (if not auto-started)
npm start
```

### 4. First Login 🔐
1. Open the app
2. You have two options:
   - **Login with Zerodha**: Enter your Zerodha credentials to access all features.
   - **Try Demo**: Tap the "Try Demo" button to explore the app's features without a Zerodha account.

### 5. Quick Tour 🎯

#### Dashboard 🏠
- View portfolio summary
- Check market sentiment
- Read latest news

#### Analysis 📊  
- Search any stock (e.g., "RELIANCE")
- Get AI recommendation
- View technical indicators
- Spot patterns

#### Trading 📈
- Select stock to trade
- Choose BUY/SELL
- Set quantity (or use "Auto Size")
- Review risk parameters
- Execute order

#### Scanner 🔍 **[NEW!]**
- Tap "Quick Scan" 
- Review opportunities
- Check scan scores
- Select stocks to trade

#### Portfolio 💼
- Monitor live P&L
- Check risk level
- View all positions

#### Settings ⚙️
- Configure risk parameters
- Set up notifications
- Customize preferences

### 6. Demo Mode 🧪
- Explore the app's features with sample data.
- Test the pattern analysis and trading screens.
- No real money is involved.

---

## 🚨 Important First Steps

## 🚨 Important First Steps

### Configure Risk Management
1. Go to **Settings → Risk Management**
2. Set your comfort levels:
   - **Conservative**: 5% position, 1% stop loss
   - **Moderate**: 10% position, 2% stop loss  
   - **Aggressive**: 15% position, 3% stop loss

### Add Stocks to Watchlist
1. Go to **Analysis** screen
2. Search for stocks you're interested in
3. Tap the bookmark icon to add to watchlist

### Test with Small Amounts
- Start with small position sizes
- Use limit orders initially
- Always set stop losses
- Monitor risk indicators

---

## 🎯 Your First Trade

### Step 1: Find Opportunity
1. Go to **Scanner** screen
2. Tap **"Quick Scan"** or choose preset
3. Look for stocks with score **70+**
4. Tap on a result to analyze

### Step 2: Analyze
1. Review the **AI Recommendation**
2. Check **technical indicators**
3. Read **recent news** and sentiment
4. Confirm **support/resistance** levels

### Step 3: Execute
1. Tap **"Trade"** button
2. Choose **Market** or **Limit** order
3. Use **Auto Size** for position calculation
4. Set **Stop Loss** (default 2%)
5. Set **Take Profit** (default 6%)
6. Review and **Confirm**

### Step 4: Monitor
1. Go to **Portfolio** screen
2. Monitor live **P&L**
3. Watch **risk indicators**
4. Let stop loss/take profit work

---

## 📊 Understanding the Scanner

### Scan Scores Explained
- **80-100**: 🟢 **Strong Buy** - High confidence opportunities
- **60-79**: 🟡 **Moderate** - Good opportunities with some risk
- **40-59**: 🔴 **Weak** - Filtered out automatically
- **0-39**: ❌ **Poor** - Avoid these signals

### Best Preset Scans for Beginners
1. **Momentum Breakout** - For trending stocks
2. **Oversold Bounce** - For contrarian plays
3. **Pattern Breakout** - For technical patterns

### Reading Scan Results
- **Symbol**: Stock trading symbol
- **Score**: AI opportunity rating (0-100)
- **Change%**: Today's price movement
- **Signal**: BUY/SELL/HOLD recommendation
- **Reasons**: Why this stock was flagged

---

## 🛡️ Risk Management Basics

### Golden Rules
1. **Never risk more than 10%** of your portfolio on one trade
2. **Always use stop losses** - no exceptions
3. **Set profit targets** and stick to them
4. **Diversify across sectors** - don't concentrate
5. **Start small** and increase size with experience

### Understanding Risk Indicators
- 🟢 **Low Risk**: You're well-diversified and within limits
- 🟡 **Medium Risk**: Monitor closely, consider reducing exposure  
- 🟠 **High Risk**: Take action to reduce risk immediately
- 🔴 **Critical Risk**: Stop trading and reassess your positions

### Emergency Procedures
If you see **Critical Risk** warning:
1. **Stop placing new trades** immediately
2. **Review all open positions**
3. **Close losing positions** if necessary
4. **Reduce position sizes** for future trades
5. **Contact support** if needed

---

## 💡 Pro Tips for Success

### Market Hours Strategy
- **9:15-10:00 AM**: High volatility, use limit orders
- **10:00-11:00 AM**: Good for breakout trades
- **11:00-1:00 PM**: Moderate activity, trend following
- **1:00-2:30 PM**: Lower volume, range-bound
- **2:30-3:30 PM**: Closing rush, reversal patterns

### News Trading
- Check **Dashboard sentiment** before trading
- **Positive news** + **technical breakout** = Strong buy signal
- **Negative news** + **technical breakdown** = Strong sell signal
- **Mixed signals** = Wait for clarity

### Pattern Recognition
- **Higher confidence patterns (80%+)** are more reliable
- **Combine patterns** with volume and news for better accuracy
- **Don't chase patterns** - wait for proper entry points

### Portfolio Management
- Review **risk level** daily
- **Rebalance** when concentration gets too high
- **Book partial profits** on big winners
- **Cut losses quickly** on losers

---

## 🚨 Common Mistakes to Avoid

### Trading Mistakes
❌ Trading without stop losses
❌ Risking too much on single trades  
❌ Chasing stocks that already moved
❌ Ignoring risk warnings
❌ Trading against the trend

### Analysis Mistakes
❌ Relying on single indicators
❌ Ignoring news sentiment
❌ Using wrong timeframes
❌ Over-analyzing (analysis paralysis)
❌ Not confirming patterns

### Risk Management Mistakes
❌ Position sizes too large
❌ Not diversifying enough
❌ Moving stop losses against you
❌ Adding to losing positions
❌ Ignoring portfolio risk level

---

## 📞 Getting Help

### In-App Help
- **Settings → Help & FAQ**
- **Pattern explanations** in Analysis screen
- **Risk tooltips** throughout the app

### Documentation
- **Full User Guide**: `docs/USER_GUIDE.md`
- **Installation Guide**: `docs/INSTALLATION.md`
- **Feature Overview**: `docs/FEATURES.md`

### Support Contacts
- **Technical Issues**: techsupport@aitrader.example.com
- **Trading Questions**: trading@aitrader.example.com  
- **Zerodha API Issues**: Contact Zerodha support directly

### Community
- **User Forum**: forum.aitrader.example.com
- **Telegram Group**: @aitrader_community
- **YouTube Channel**: AI Trader Academy

---

## 🎯 30-Day Learning Path

### Week 1: Foundation
- [ ] Complete app setup and first login
- [ ] Understand all screens and basic features
- [ ] Configure risk management settings
- [ ] Practice with very small trades (₹1000 max)

### Week 2: Analysis Skills  
- [ ] Learn to read technical indicators
- [ ] Practice pattern recognition
- [ ] Understand scanner results
- [ ] Study correlation between news and price

### Week 3: Trading Practice
- [ ] Increase position sizes gradually
- [ ] Try different order types
- [ ] Test various scanner presets
- [ ] Track your win/loss ratio

### Week 4: Advanced Features
- [ ] Create custom scan filters
- [ ] Optimize risk parameters
- [ ] Use advanced chart features  
- [ ] Develop your trading style

---

## ✅ Quick Checklist Before Your First Real Trade

- [ ] Account funded with sufficient balance
- [ ] Risk parameters configured appropriately  
- [ ] Test order placement with small amounts
- [ ] Understand how to set stop losses
- [ ] Know how to monitor positions
- [ ] Have exit strategy planned
- [ ] Market is open and liquid
- [ ] No major news events expected
- [ ] Risk level shows "Low" or "Medium"
- [ ] Confident in your analysis

---

**🎉 You're ready to start your AI-powered trading journey!**

Remember: **Start small, trade smart, manage risk, and let the AI guide your decisions.**

*Good luck and happy trading! 📈*

---

*Disclaimer: Trading involves risk of loss. This software is for educational purposes. Always conduct your own research and never invest more than you can afford to lose.*
# AI Trader – Technical Design and Feature Workflows

This document provides a complete technical design for the AI Trader application, including:
- Architecture overview
- Navigation and screen ownership
- Per-feature technical design: files, classes, data flow, dependencies
- Workflow diagrams (Mermaid) for each functionality
- Where to find each feature in the UI (App path)

Note: Diagrams use Mermaid syntax, which many Markdown renderers support. If not rendered, view with a Mermaid-enabled viewer.


## 1) Architecture Overview

- Presentation Layer (React Native screens)
  - src/screens/*.tsx
- State and Context
  - src/context/AuthContext.tsx
  - src/context/TradingContext.tsx
- Domain/Services
  - src/services/ZerodhaAPI.ts
  - src/services/PatternAnalysis.ts
  - src/services/RiskManagement.ts
  - src/services/NewsService.ts
  - src/services/StockScanner.ts
- Configuration & Constants
  - src/constants/AppConstants.ts
- App Entry & Navigation
  - App.tsx, index.js

```mermaid
graph TD
  A[App.tsx] --> B[NavigationContainer]
  B --> C[Stack: Login -> Main Tabs -> StockDetail]
  C --> D[Tab: Dashboard]
  C --> E[Tab: Analysis]
  C --> F[Tab: Trading]
  C --> G[Tab: Scanner]
  C --> H[Tab: Portfolio]
  C --> I[Tab: Settings]

  subgraph Context
    J[AuthProvider/AuthContext]
    K[TradingProvider/TradingContext]
  end

  subgraph Services
    L[ZerodhaAPI]
    M[PatternAnalysisService]
    N[RiskManagementService]
    O[NewsService]
    P[StockScannerService]
  end

  D --> K
  E --> M
  F --> L
  F --> N
  G --> P
  H --> L
  H --> N
  D --> O
  D --> N

  K --> L
  P --> L
  P --> M
  D --> N
```


## 2) Navigation Map (Where in App)

- Root Stack (in App.tsx)
  - route "Login" -> src/screens/LoginScreen.tsx
  - route "Main" -> Bottom Tabs (MainTabs)
  - route "StockDetail" -> src/screens/StockDetailScreen.tsx

- Bottom Tabs (in App.tsx)
  - Dashboard -> src/screens/DashboardScreen.tsx
  - Analysis -> src/screens/PatternAnalysisScreen.tsx
  - Trading -> src/screens/TradingScreen.tsx
  - Scanner -> src/screens/ScannerScreen.tsx
  - Portfolio -> src/screens/PortfolioScreen.tsx
  - Settings -> src/screens/SettingsScreen.tsx


## 3) Authentication

- Files
  - src/context/AuthContext.tsx (AuthProvider, useAuth)
  - src/screens/LoginScreen.tsx (LoginScreen)
  - src/services/ZerodhaAPI.ts (ZerodhaAPI class: setCredentials, getCredentials, getProfile)

- Where in App: "Login" route (initial screen)

- Flow
```mermaid
sequenceDiagram
  participant UI as LoginScreen
  participant Auth as AuthContext
  participant API as ZerodhaAPI
  UI->>Auth: submit(credentials)
  Auth->>API: setCredentials(credentials)
  API-->>Auth: store in AsyncStorage
  Auth->>API: getProfile()
  API-->>Auth: user profile
  Auth-->>UI: setUser() & navigation.replace("Main")
```

- Notes
  - Credentials persisted in AsyncStorage under key 'zerodha_credentials'.
  - On app load, AuthContext attempts to hydrate user from stored credentials and loads profile.


## 4) Trading Context & Real-time Data

- Files
  - src/context/TradingContext.tsx (TradingProvider, useTrading)
  - src/services/ZerodhaAPI.ts

- Where in App: Used across tabs/screens (Dashboard, Trading, Portfolio, Stock Detail)

- Flow
```mermaid
sequenceDiagram
  participant UI as Any Screen
  participant TC as TradingContext
  participant API as ZerodhaAPI

  UI->>TC: useTrading()
  TC->>API: getPositions(), getQuote(watchlist)
  API-->>TC: positions, quotes
  TC->>API: connectWebSocket(onMessage)
  API-->>TC: (placeholder) live data events
  TC-->>UI: provide positions, quotes, historical data API wrappers
```

- Notes
  - WebSocket is a placeholder; real connection details for Kite should be implemented.


## 5) Dashboard (Portfolio Overview & Sentiment)

- Files
  - src/screens/DashboardScreen.tsx (DashboardScreen)
  - src/services/NewsService.ts (NewsService)
  - src/services/RiskManagement.ts (RiskManagementService)
  - src/services/ZerodhaAPI.ts (ZerodhaAPI)

- Where in App: Tab "Dashboard"

- Flow
```mermaid
sequenceDiagram
  participant UI as DashboardScreen
  participant API as ZerodhaAPI
  participant News as NewsService
  participant Risk as RiskManagement

  UI->>News: getMarketNews(10)
  News-->>UI: news[]
  UI->>News: getMarketSentiment(watchlist)
  News-->>UI: sentiment
  UI->>API: getMargins()
  API-->>UI: margins
  UI->>Risk: calculatePortfolioRisk(positions, portfolioValue)
  Risk-->>UI: riskScore/level
  UI-->>UI: render P&L, sentiment, risk widgets
```

- Notes
  - News API key is read from AppConstants; mock/empty fallback if missing.


## 6) Stock Scanner (Quick, Preset, Custom)

- Files
  - src/screens/ScannerScreen.tsx (ScannerScreen)
  - src/services/StockScanner.ts (StockScannerService class)
  - src/services/PatternAnalysis.ts (PatternAnalysisService)
  - src/constants/AppConstants.ts (SCANNER_CONFIG)

- Where in App: Tab "Scanner"

- Quick Scan Flow
```mermaid
sequenceDiagram
  participant UI as ScannerScreen
  participant SS as StockScannerService
  participant API as ZerodhaAPI
  participant PA as PatternAnalysis

  UI->>SS: scanDefaultWatchlists()
  SS->>API: getQuote(symbols)
  loop each symbol
    SS->>API: getHistoricalData(symbol, 60d)
    SS->>PA: analyzeStock(historical)
    PA-->>SS: indicators, patterns, confidence
    SS-->>SS: score, filters, aggregate ScanResult
  end
  SS-->>UI: ScanResult[] (sorted, limited)
```

- Preset Scan Flow
```mermaid
sequenceDiagram
  participant UI as ScannerScreen
  participant SS as StockScannerService
  UI->>SS: runPresetScan(presetName)
  SS->>SS: criteria = getPresets()[presetName]
  SS->>SS: scanDefaultWatchlists(criteria)
  SS-->>UI: ScanResult[]
```

- Custom Scan Flow
```mermaid
sequenceDiagram
  participant UI as ScannerScreen
  participant SS as StockScannerService
  UI->>SS: scanDefaultWatchlists(customCriteria)
  SS-->>UI: ScanResult[]
```

- Notes
  - Criteria include price/volume/RSI/MACD/SMA/patterns/maxResults.
  - Preset criteria bug was fixed so criteria are now applied.


## 7) Pattern Analysis

- Files
  - src/services/PatternAnalysis.ts (PatternAnalysisService; exports types CandlestickData, TechnicalIndicators, PatternResult)
  - Used by: PatternAnalysisScreen, Scanner, StockDetail, Trading

- Where in App: Tab "Analysis" (PatternAnalysisScreen) and internal analysis in other features.

- Flow
```mermaid
sequenceDiagram
  participant UI as PatternAnalysisScreen
  participant TC as TradingContext
  participant PA as PatternAnalysisService

  UI->>TC: getHistoricalData(symbol, days)
  TC-->>UI: candles[]
  UI->>PA: analyzeStock(candles)
  PA-->>UI: indicators, patterns, confidence
  UI-->>UI: render indicator values and pattern results
```


## 8) Trading (Order Placement)

- Files
  - src/screens/TradingScreen.tsx (TradingScreen)
  - src/services/ZerodhaAPI.ts (placeOrder, placeBuyOrder, placeSellOrder, SL/TP)
  - src/services/PatternAnalysis.ts (analysis to assist decisions)
  - src/services/RiskManagement.ts (calculateTradeRisk, shouldExecuteTrade)

- Where in App: Tab "Trading"

- Flow
```mermaid
sequenceDiagram
  participant UI as TradingScreen
  participant TC as TradingContext
  participant Risk as RiskManagement
  participant API as ZerodhaAPI

  UI->>TC: getHistoricalData(symbol, 30)
  TC-->>UI: candles[]
  UI->>Risk: calculateTradeRisk(symbol, indicators, portfolio)
  Risk-->>UI: TradeRisk
  UI->>Risk: shouldExecuteTrade(TradeRisk, params)
  Risk-->>UI: decision (boolean)
  alt decision == true
    UI->>API: placeBuyOrder/placeSellOrder(...)
    API-->>UI: orderId
    opt SL/TP configured
      UI->>API: placeStopLossOrder / placeTakeProfitOrder
      API-->>UI: ok
    end
  else
    UI-->>UI: show warning/do not execute
  end
```


## 9) Portfolio (Positions, Holdings, Orders)

- Files
  - src/screens/PortfolioScreen.tsx (PortfolioScreen)
  - src/services/ZerodhaAPI.ts (getPositions, getHoldings, getMargins, getOrders, placeOrder)
  - src/services/RiskManagement.ts (calculatePortfolioRisk)

- Where in App: Tab "Portfolio"

- Flow
```mermaid
sequenceDiagram
  participant UI as PortfolioScreen
  participant API as ZerodhaAPI
  participant Risk as RiskManagement

  UI->>API: getHoldings(), getMargins(), getOrders()
  API-->>UI: holdings, margins, orders
  UI->>API: getPositions()
  API-->>UI: positions(net, day)
  UI->>Risk: calculatePortfolioRisk(positions, value)
  Risk-->>UI: risk score/level
  opt place order from position
    UI->>API: placeOrder({...})
    API-->>UI: ok
  end
```


## 10) Settings (Risk Params, Auto-Trading, Data Export, Risk Report)

- Files
  - src/screens/SettingsScreen.tsx (SettingsScreen)
  - src/services/RiskManagement.ts (getRiskParameters, setRiskParameters, generateRiskReport)
  - src/services/ZerodhaAPI.ts (positions/holdings for export)
  - src/services/StockScanner.ts (latest scan results for export)

- Where in App: Tab "Settings"

- Risk Parameters Flow
```mermaid
sequenceDiagram
  participant UI as SettingsScreen
  participant Risk as RiskManagement
  UI->>Risk: getRiskParameters()
  UI-->>UI: edit inputs
  UI->>Risk: setRiskParameters(params)
  Risk-->>UI: ok
```

- Auto-Trading Toggle Flow
```mermaid
sequenceDiagram
  participant UI as SettingsScreen
  participant Store as AsyncStorage
  UI->>UI: toggle ON -> confirmation dialog
  alt confirm
    UI->>Store: setItem('auto_trading_enabled','true')
  else cancel
    UI-->>UI: keep disabled
  end
  UI->>Store: setItem('auto_trading_enabled','false') [when turning off]
```

- Data Export Flow (CSV via Share)
```mermaid
sequenceDiagram
  participant UI as SettingsScreen
  participant SS as StockScannerService
  participant API as ZerodhaAPI
  participant Share as System Share Sheet

  UI->>SS: getLatestResults()
  SS-->>UI: results
  UI->>API: getPositions() [try]
  API-->>UI: positions | error
  UI->>API: getHoldings() [try]
  API-->>UI: holdings | error
  UI-->>UI: build CSV text
  UI->>Share: Share.share({message: csv})
```

- Risk Report Flow
```mermaid
sequenceDiagram
  participant UI as SettingsScreen
  participant Risk as RiskManagement
  UI->>Risk: generateRiskReport(positions, portfolioValue)
  Risk-->>UI: text report
  UI-->>UI: show Alert
```


## 11) News and Sentiment

- Files
  - src/services/NewsService.ts (NewsService)
  - src/constants/AppConstants.ts (API_CONFIG.news)

- Where in App: Dashboard (market news, sentiment), StockDetail (stock news)

- Flow
```mermaid
sequenceDiagram
  participant UI as Dashboard/StockDetail
  participant News as NewsService
  UI->>News: getMarketNews() / getStockNews(symbol)
  alt apiKey missing
    News-->>UI: mock[] / []
  else apiKey present
    News-->>UI: articles[] mapped to NewsItem
  end
  UI->>News: getMarketSentiment(optional symbols)
  News-->>UI: SentimentAnalysis {overall, score, factors}
```


## 12) Risk Management (Core)

- Files
  - src/services/RiskManagement.ts (RiskManagementService)
  - src/constants/AppConstants.ts (RISK_MANAGEMENT, TECHNICAL_ANALYSIS)

- Responsibilities
  - Default risk params, thresholds
  - Trade risk computation
  - Portfolio risk computation
  - Decision helpers (shouldExecuteTrade)

- Consumers
  - TradingScreen, PortfolioScreen, SettingsScreen, DashboardScreen


## 13) Zerodha API Integration

- Files
  - src/services/ZerodhaAPI.ts (ZerodhaAPI class)

- Endpoints Covered
  - User: getProfile, getMargins
  - Quotes: getQuote, getOHLC, getHistoricalData
  - Orders: placeOrder, modifyOrder, cancelOrder
  - Portfolio: getPositions, getHoldings, getOrders
  - WebSocket: placeholder connect/subscribe/disconnect

- Notes
  - Authorization: `token ${apiKey}:${accessToken}`
  - Requires valid stored credentials (AuthContext provides)


## 14) Constants and Configuration

- File: src/constants/AppConstants.ts
  - APP_CONFIG: name, version, description
  - API_CONFIG: Kite, News (apiKey, baseUrl)
  - TRADING_CONFIG: default order types, websocket
  - RISK_MANAGEMENT: defaults, risk levels, ATR multipliers
  - TECHNICAL_ANALYSIS: indicator defaults
  - SCANNER_CONFIG: watchlists, scan criteria, settings (intervals, sort, alerts)
  - UI_CONFIG: colors, animations, chart
  - NOTIFICATION_CONFIG: types, defaults, priority
  - CACHE_CONFIG: keys, expiry, limits
  - ERROR_CONFIG: types/messages/retry
  - DEBUG_CONFIG: feature flags & logging (e.g., enablePaperTrading)


## 15) Error Handling & Messaging

- File: src/constants/AppConstants.ts (ERROR_CONFIG)
- Usage patterns
  - Service methods catch and log errors; some return safe fallbacks (mock news, empty arrays)
  - UI surfaces user-friendly alerts on failure (e.g., scans, exports, trading)


## 16) Caching

- File: src/constants/AppConstants.ts (CACHE_CONFIG)
- Keys and expiry for user data, watchlist, positions, quotes, risk params, scan results, news
- Note: Concrete cache storage hooks should be added as needed (AsyncStorage wrappers)


## 17) UI Configuration

- File: src/constants/AppConstants.ts (UI_CONFIG)
  - Colors used across BUY/SELL/HOLD, chips, charts
  - Layout metrics and animation timings


## 18) File & Class Catalog

- App Entry & Navigation
  - App.tsx: AppStack, MainTabs
  - index.js: registerRootComponent(App) [Expo]

- Context
  - src/context/AuthContext.tsx: AuthProvider, useAuth
  - src/context/TradingContext.tsx: TradingProvider, useTrading

- Screens (React Components)
  - src/screens/LoginScreen.tsx: LoginScreen
  - src/screens/DashboardScreen.tsx: DashboardScreen
  - src/screens/PatternAnalysisScreen.tsx: PatternAnalysisScreen
  - src/screens/TradingScreen.tsx: TradingScreen
  - src/screens/ScannerScreen.tsx: ScannerScreen
  - src/screens/PortfolioScreen.tsx: PortfolioScreen
  - src/screens/SettingsScreen.tsx: SettingsScreen
  - src/screens/StockDetailScreen.tsx: StockDetailScreen

- Services (Classes/Singletons)
  - src/services/ZerodhaAPI.ts: class ZerodhaAPI (default instance)
  - src/services/PatternAnalysis.ts: class PatternAnalysisService (default instance)
  - src/services/RiskManagement.ts: class RiskManagementService (default instance)
  - src/services/NewsService.ts: class NewsService (default instance)
  - src/services/StockScanner.ts: class StockScannerService (default instance)

- Constants
  - src/constants/AppConstants.ts: exported configuration objects


## 19) Web Support Notes (Expo)

- Entry file uses Expo registerRootComponent (index.js)
- Babel uses babel-preset-expo (babel.config.js)
- Web dependencies installed: react-native-web, react-dom, @expo/webpack-config
- If favicon missing error appears in web: add assets/favicon.png or remove web.favicon from app.json expo.web


## 20) Feature Index – Where in App

- Login: Stack route "Login"
- Dashboard: Tab "Dashboard"
- Pattern Analysis: Tab "Analysis"
- Trading: Tab "Trading"
- Stock Scanner: Tab "Scanner"
- Portfolio: Tab "Portfolio"
- Settings: Tab "Settings"
- Stock Detail: Stack route "StockDetail" (navigated from scanner/table items)


## 21) Known Gaps and Roadmap Alignment

- Auto Trading remains guarded; toggle only persists a flag. Actual signal execution loop should honor this flag.
- WebSocket is a placeholder; implement Kite Ticker connection for quotes.
- Paper trading mode flagged in DEBUG_CONFIG; provide complete mock broker (order lifecycle, P&L) for full parity.
- Docs vs. UI alignment: Data Export implemented; ensure documentation lists current state.

---

This document maps each feature to its owning files, class names, and the location in the app’s navigation, along with end-to-end workflow diagrams for development and QA reference.

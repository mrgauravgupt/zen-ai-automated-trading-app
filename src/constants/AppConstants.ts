// App Configuration Constants
export const APP_CONFIG = {
  name: 'AI Trader',
  version: '1.0.0',
  build: '1',
  description: 'Advanced AI-powered trading application',
};

// API Configuration
export const API_CONFIG = {
  // Zerodha Kite API
  kite: {
    baseUrl: 'https://api.kite.trade',
    websocketUrl: 'wss://ws.kite.trade',
    timeout: 30000,
    retryAttempts: 3,
    retryDelay: 1000,
  },
  
  // News API Configuration
  news: {
    baseUrl: 'https://newsapi.org/v2',
    apiKey: 'your-news-api-key-here', // Replace with actual API key
    timeout: 15000,
    articlesPerRequest: 20,
    maxArticlesPerStock: 10,
  },
};

// Trading Configuration
export const TRADING_CONFIG = {
  // Default order settings
  defaultOrderType: 'LIMIT' as const,
  defaultProductType: 'MIS' as const, // Intraday
  defaultValidity: 'DAY' as const,
  
  // Order size limits
  minOrderValue: 1,
  maxOrderValue: 10000000, // 1 Crore
  
  // Price precision
  pricePrecision: 2,
  quantityPrecision: 0,
  
  // WebSocket settings
  websocket: {
    reconnectInterval: 5000,
    maxReconnectAttempts: 10,
    heartbeatInterval: 30000,
  },
};

// Risk Management Parameters
export const RISK_MANAGEMENT = {
  // Default risk parameters
  default: {
    maxPositionSize: 10, // % of portfolio
    stopLossPercentage: 2, // % of entry price
    takeProfitPercentage: 6, // % of entry price
    maxDailyLoss: 5, // % of portfolio
    maxDrawdown: 15, // % of portfolio
    riskRewardRatio: 2, // Minimum risk:reward ratio
    maxOpenPositions: 10, // Maximum concurrent positions
    diversificationLimit: 20, // Max % in single sector
  },
  
  // Risk levels
  riskLevels: {
    LOW: { maxPositionSize: 5, stopLoss: 1, maxDailyLoss: 2 },
    MEDIUM: { maxPositionSize: 10, stopLoss: 2, maxDailyLoss: 5 },
    HIGH: { maxPositionSize: 20, stopLoss: 3, maxDailyLoss: 10 },
  },
  
  // ATR multipliers for dynamic stop loss
  atrMultiplier: {
    conservative: 1.5,
    moderate: 2.0,
    aggressive: 2.5,
  },
};

// Technical Analysis Parameters
export const TECHNICAL_ANALYSIS = {
  // Indicator periods
  indicators: {
    rsi: { period: 14, overbought: 70, oversold: 30 },
    macd: { fast: 12, slow: 26, signal: 9 },
    sma: { short: 20, long: 50 },
    ema: { fast: 12, slow: 26 },
    bollinger: { period: 20, stdDev: 2 },
    atr: { period: 14 },
    stochastic: { k: 14, d: 3, smooth: 3 },
  },
  
  // Pattern recognition settings
  patterns: {
    minCandlesForPattern: 3,
    maxCandlesForPattern: 50,
    dojiBodyThreshold: 0.1, // 10% of total range
    hammerShadowRatio: 2.0,
    engulfingMinSize: 1.1, // 10% larger than previous
  },
  
  // Chart settings
  chart: {
    maxDataPoints: 200,
    defaultTimeframe: '1D',
    timeframes: ['1D', '1W', '1M', '3M', '1Y'],
    refreshInterval: 60000, // 1 minute
  },
};

// Stock Scanner Configuration
export const SCANNER_CONFIG = {
  // Default scan lists
  defaultWatchlists: {
    nifty50: [
      'NSE:RELIANCE', 'NSE:TCS', 'NSE:HDFCBANK', 'NSE:INFY', 'NSE:HINDUNILVR',
      'NSE:ICICIBANK', 'NSE:HDFC', 'NSE:KOTAKBANK', 'NSE:BHARTIARTL', 'NSE:ITC',
      'NSE:SBIN', 'NSE:BAJFINANCE', 'NSE:LICI', 'NSE:LT', 'NSE:HCLTECH',
      'NSE:ASIANPAINT', 'NSE:AXISBANK', 'NSE:MARUTI', 'NSE:SUNPHARMA', 'NSE:WIPRO',
      'NSE:NESTLEIND', 'NSE:ULTRACEMCO', 'NSE:TITAN', 'NSE:ONGC', 'NSE:NTPC',
      'NSE:POWERGRID', 'NSE:M&M', 'NSE:TECHM', 'NSE:DIVISLAB', 'NSE:ADANIENT',
      'NSE:COALINDIA', 'NSE:TATASTEEL', 'NSE:HINDALCO', 'NSE:INDUSINDBK', 'NSE:CIPLA',
      'NSE:DRREDDY', 'NSE:GRASIM', 'NSE:BAJAJFINSV', 'NSE:JSWSTEEL', 'NSE:APOLLOHOSP',
      'NSE:HEROMOTOCO', 'NSE:TATACONSUM', 'NSE:EICHERMOT', 'NSE:BAJAJ-AUTO', 'NSE:UPL',
      'NSE:SBILIFE', 'NSE:BRITANNIA', 'NSE:ADANIPORTS', 'NSE:TATAMOTORS', 'NSE:BPCL'
    ],
    
    banknifty: [
      'NSE:HDFCBANK', 'NSE:ICICIBANK', 'NSE:KOTAKBANK', 'NSE:SBIN', 'NSE:AXISBANK',
      'NSE:INDUSINDBK', 'NSE:BAJFINANCE', 'NSE:BAJAJFINSV', 'NSE:PNB', 'NSE:BANKBARODA',
      'NSE:IDFCFIRSTB', 'NSE:FEDERALBNK'
    ],
    
    fno: [
      'NSE:AARTIIND', 'NSE:ABB', 'NSE:ABBOTINDIA', 'NSE:ABCAPITAL', 'NSE:ABFRL',
      'NSE:ACC', 'NSE:ADANIENT', 'NSE:ADANIPORTS', 'NSE:ALKEM', 'NSE:AMBUJACEM',
      'NSE:APOLLOHOSP', 'NSE:APOLLOTYRE', 'NSE:ASHOKLEY', 'NSE:ASIANPAINT', 'NSE:ASTRAL',
      'NSE:ATUL', 'NSE:AUBANK', 'NSE:AUROPHARMA', 'NSE:AXISBANK', 'NSE:BAJAJ-AUTO'
    ],
    
    smallcap: [
      'NSE:SUZLON', 'NSE:JPASSOCIAT', 'NSE:RPOWER', 'NSE:YESBANK', 'NSE:GMRINFRA',
      'NSE:IDBI', 'NSE:JETAIRWAYS', 'NSE:RCOM', 'NSE:PCJEWELLER', 'NSE:DHFL'
    ],
    
    midcap: [
      'NSE:GODREJCP', 'NSE:MCDOWELL-N', 'NSE:PIDILITIND', 'NSE:BIOCON', 'NSE:CADILAHC',
      'NSE:COLPAL', 'NSE:DABUR', 'NSE:LUPIN', 'NSE:MARICO', 'NSE:PAGEIND'
    ]
  },
  
  // Scanner criteria
  scanCriteria: {
    // Volume criteria
    minVolume: 100000,
    volumeIncrease: 1.5, // 50% above average
    
    // Price criteria
    minPrice: 10,
    maxPrice: 10000,
    priceChange: {
      minIncrease: 2, // 2% minimum gain
      maxIncrease: 20, // 20% maximum gain (avoid penny stock pumps)
    },
    
    // Technical criteria
    rsiRange: { min: 30, max: 70 }, // Avoid extreme overbought/oversold
    macdPositive: true, // MACD above signal line
    aboveSMA: true, // Price above 20-day SMA
    
    // Market cap criteria
    minMarketCap: 1000000000, // 1000 Cr minimum
  },
  
  // Scan settings
  settings: {
    scanInterval: 300000, // 5 minutes
    maxResults: 50,
    sortBy: 'volume' as const, // 'volume' | 'price_change' | 'rsi' | 'pattern_score'
    enableRealTimeAlerts: true,
    saveResults: true,
  }
};

// UI Configuration
export const UI_CONFIG = {
  // Colors
  colors: {
    primary: '#2196F3',
    secondary: '#1976D2',
    success: '#4CAF50',
    warning: '#FF9800',
    error: '#F44336',
    info: '#00BCD4',
    
    // Trading specific colors
    bullish: '#4CAF50',
    bearish: '#F44336',
    neutral: '#FF9800',
    
    // Background colors
    background: '#F5F5F5',
    surface: '#FFFFFF',
    cardBackground: '#FFFFFF',
    
    // Text colors
    textPrimary: '#212121',
    textSecondary: '#757575',
    textDisabled: '#BDBDBD',
  },
  
  // Animations
  animations: {
    duration: {
      short: 200,
      medium: 300,
      long: 500,
    },
    easing: 'ease-in-out',
  },
  
  // Chart configuration
  chart: {
    defaultHeight: 220,
    colors: {
      line: '#2196F3',
      area: 'rgba(33, 150, 243, 0.1)',
      grid: '#E0E0E0',
      text: '#757575',
    },
    strokeWidth: 2,
    pointRadius: 3,
  },
  
  // Layout
  layout: {
    padding: 16,
    margin: 8,
    borderRadius: 8,
    elevation: 4,
  },
};

// Notification Configuration
export const NOTIFICATION_CONFIG = {
  // Types of notifications
  types: {
    TRADE_EXECUTED: 'trade_executed',
    STOP_LOSS_HIT: 'stop_loss_hit',
    TAKE_PROFIT_HIT: 'take_profit_hit',
    RISK_ALERT: 'risk_alert',
    PATTERN_DETECTED: 'pattern_detected',
    NEWS_ALERT: 'news_alert',
    MARGIN_ALERT: 'margin_alert',
  },
  
  // Default settings
  defaultSettings: {
    enablePushNotifications: true,
    enableEmailNotifications: false,
    enableSMSNotifications: false,
    
    // Sound settings
    enableSound: true,
    soundVolume: 0.8,
    
    // Quiet hours
    quietHours: {
      enabled: false,
      start: '22:00',
      end: '08:00',
    },
  },
  
  // Priority levels
  priority: {
    LOW: 1,
    MEDIUM: 2,
    HIGH: 3,
    CRITICAL: 4,
  },
};

// Cache Configuration
export const CACHE_CONFIG = {
  // Cache keys
  keys: {
    USER_DATA: 'user_data',
    WATCHLIST: 'watchlist',
    POSITIONS: 'positions',
    QUOTES: 'quotes',
    RISK_PARAMS: 'risk_params',
    APP_SETTINGS: 'app_settings',
    SCAN_RESULTS: 'scan_results',
    NEWS_CACHE: 'news_cache',
  },
  
  // Expiry times (in milliseconds)
  expiry: {
    quotes: 60000, // 1 minute
    positions: 30000, // 30 seconds
    news: 900000, // 15 minutes
    analysis: 300000, // 5 minutes
    userPreferences: 86400000, // 24 hours
  },
  
  // Size limits
  maxSize: {
    quotes: 1000, // Maximum quotes to cache
    news: 200, // Maximum news items
    analysis: 50, // Maximum analysis results
  },
};

// Error Configuration
export const ERROR_CONFIG = {
  // Error types
  types: {
    NETWORK_ERROR: 'NETWORK_ERROR',
    API_ERROR: 'API_ERROR',
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    AUTHENTICATION_ERROR: 'AUTHENTICATION_ERROR',
    TRADING_ERROR: 'TRADING_ERROR',
    ANALYSIS_ERROR: 'ANALYSIS_ERROR',
  },
  
  // Error messages
  messages: {
    networkError: 'Network connection failed. Please check your internet connection.',
    apiError: 'Server error occurred. Please try again later.',
    validationError: 'Invalid input provided. Please check your data.',
    authError: 'Authentication failed. Please login again.',
    tradingError: 'Trading operation failed. Please try again.',
    analysisError: 'Analysis failed. Please try with different parameters.',
    insufficientFunds: 'Insufficient funds for this trade.',
    invalidSymbol: 'Invalid stock symbol provided.',
    marketClosed: 'Market is currently closed.',
    orderRejected: 'Order was rejected by the exchange.',
  },
  
  // Retry configuration
  retry: {
    maxAttempts: 3,
    baseDelay: 1000,
    maxDelay: 10000,
    backoffFactor: 2,
  },
};

// Development & Debug Configuration
export const DEBUG_CONFIG = {
  // Debug flags
  enableLogging: __DEV__,
  enableApiLogging: __DEV__,
  enablePerformanceLogging: __DEV__,
  enableCrashReporting: !__DEV__,
  
  // Mock data in development
  useMockData: false, // Set to true for testing without API
  mockDelay: 1000, // Simulated API delay
  
  // Log levels
  logLevel: __DEV__ ? 'DEBUG' : 'ERROR',
  
  // Feature flags
  features: {
    enableAdvancedPatterns: true,
    enableNewsAnalysis: true,
    enableAutoTrading: false, // Disabled by default for safety
    enablePaperTrading: true,
    enableRealTimeAlerts: true,
  },
};

// Export all constants
export default {
  APP_CONFIG,
  API_CONFIG,
  TRADING_CONFIG,
  RISK_MANAGEMENT,
  TECHNICAL_ANALYSIS,
  SCANNER_CONFIG,
  UI_CONFIG,
  NOTIFICATION_CONFIG,
  CACHE_CONFIG,
  ERROR_CONFIG,
  DEBUG_CONFIG,
};
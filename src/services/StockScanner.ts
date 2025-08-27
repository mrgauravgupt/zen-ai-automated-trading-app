import { SCANNER_CONFIG, TECHNICAL_ANALYSIS } from '../constants/AppConstants';
import ZerodhaAPI from './ZerodhaAPI';
import PatternAnalysisService, { CandlestickData, PatternResult, TechnicalIndicators } from './PatternAnalysis';

export interface ScanResult {
  symbol: string;
  name: string;
  exchange: string;
  lastPrice: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: number;
  
  // Technical indicators
  rsi: number;
  macd: number;
  sma20: number;
  priceVsSMA20: number;
  
  // Pattern information
  patterns: PatternResult[];
  patternScore: number; // Aggregate score
  
  // Scanner-specific data
  scanReason: string[]; // Why this stock was flagged
  scanScore: number; // Overall scan score (0-100)
  recommendation: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  
  // Risk metrics
  volatility: number;
  support: number;
  resistance: number;
  
  timestamp: number;
}

export interface ScanCriteria {
  minVolume?: number;
  volumeIncrease?: number;
  minPrice?: number;
  maxPrice?: number;
  priceChangeMin?: number;
  priceChangeMax?: number;
  rsiMin?: number;
  rsiMax?: number;
  requireMacdPositive?: boolean;
  requireAboveSMA?: boolean;
  minMarketCap?: number;
  patterns?: string[]; // Specific patterns to look for
  sectors?: string[]; // Specific sectors to scan
  maxResults?: number;
}

class StockScannerService {
  private scanResults: ScanResult[] = [];
  private isScanning: boolean = false;
  private scanInterval: NodeJS.Timeout | null = null;
  
  constructor() {
    this.startAutoScan();
  }

  /**
   * Start automatic scanning at configured intervals
   */
  startAutoScan() {
    if (this.scanInterval) {
      clearInterval(this.scanInterval);
    }

    if (SCANNER_CONFIG.settings.enableRealTimeAlerts) {
      this.scanInterval = setInterval(() => {
        this.scanDefaultWatchlists();
      }, SCANNER_CONFIG.settings.scanInterval);
    }
  }

  /**
   * Stop automatic scanning
   */
  stopAutoScan() {
    if (this.scanInterval) {
      clearInterval(this.scanInterval);
      this.scanInterval = null;
    }
  }

  /**
   * Scan all default watchlists
   */
  async scanDefaultWatchlists(criteria?: ScanCriteria): Promise<ScanResult[]> {
    const allSymbols = Object.values(SCANNER_CONFIG.defaultWatchlists).flat();
    const uniqueSymbols = [...new Set(allSymbols)];
    
    return this.scanStocks(uniqueSymbols, criteria);
  }

  /**
   * Scan specific watchlist
   */
  async scanWatchlist(watchlistName: keyof typeof SCANNER_CONFIG.defaultWatchlists): Promise<ScanResult[]> {
    const symbols = SCANNER_CONFIG.defaultWatchlists[watchlistName];
    return this.scanStocks(symbols);
  }

  /**
   * Scan custom list of stocks
   */
  async scanStocks(symbols: string[], criteria?: ScanCriteria): Promise<ScanResult[]> {
    if (this.isScanning) {
      throw new Error('Scanner is already running. Please wait for current scan to complete.');
    }

    this.isScanning = true;
    const results: ScanResult[] = [];

    try {
      console.log(`Starting scan of ${symbols.length} stocks...`);
      
      // Get quotes for all symbols
      const quotes = await ZerodhaAPI.getQuote(symbols);
      
      // Process each stock
      for (const symbol of symbols) {
        try {
          const quote = quotes[symbol];
          if (!quote) continue;

          // Apply basic filters first
          if (!this.passesBasicFilters(quote, criteria)) {
            continue;
          }

          // Get historical data for analysis
          const historicalData = await this.getHistoricalData(symbol, 60); // 60 days
          if (!historicalData || historicalData.length < 20) {
            continue;
          }

          // Perform technical analysis
          const analysis = PatternAnalysisService.analyzeStock(historicalData);
          
          // Calculate scan metrics
          const scanResult = this.calculateScanResult(symbol, quote, analysis, historicalData, criteria);
          
          // Apply advanced filters
          if (this.passesAdvancedFilters(scanResult, criteria)) {
            results.push(scanResult);
          }

        } catch (error) {
          console.error(`Error scanning ${symbol}:`, error);
          continue;
        }
      }

      // Sort results by scan score
      results.sort((a, b) => b.scanScore - a.scanScore);
      
      // Limit results
      const maxResults = criteria?.maxResults || SCANNER_CONFIG.settings.maxResults;
      const finalResults = results.slice(0, maxResults);
      
      this.scanResults = finalResults;
      console.log(`Scan completed. Found ${finalResults.length} matching stocks.`);
      
      return finalResults;

    } finally {
      this.isScanning = false;
    }
  }

  /**
   * Get latest scan results
   */
  getLatestResults(): ScanResult[] {
    return this.scanResults;
  }

  /**
   * Clear scan results
   */
  clearResults() {
    this.scanResults = [];
  }

  /**
   * Apply basic filters (price, volume, etc.)
   */
  private passesBasicFilters(quote: any, criteria?: ScanCriteria): boolean {
    const config = SCANNER_CONFIG.scanCriteria;
    
    // Price filters
    const minPrice = criteria?.minPrice || config.minPrice;
    const maxPrice = criteria?.maxPrice || config.maxPrice;
    if (quote.last_price < minPrice || quote.last_price > maxPrice) {
      return false;
    }

    // Volume filter
    const minVolume = criteria?.minVolume || config.minVolume;
    if (quote.volume < minVolume) {
      return false;
    }

    // Price change filter
    const changePercent = Math.abs(quote.change_percent);
    const minChange = criteria?.priceChangeMin || config.priceChange.minIncrease;
    const maxChange = criteria?.priceChangeMax || config.priceChange.maxIncrease;
    if (changePercent < minChange || changePercent > maxChange) {
      return false;
    }

    return true;
  }

  /**
   * Apply advanced filters (technical indicators, patterns)
   */
  private passesAdvancedFilters(scanResult: ScanResult, criteria?: ScanCriteria): boolean {
    const config = SCANNER_CONFIG.scanCriteria;
    
    // RSI filter
    const rsiMin = criteria?.rsiMin || config.rsiRange.min;
    const rsiMax = criteria?.rsiMax || config.rsiRange.max;
    if (scanResult.rsi < rsiMin || scanResult.rsi > rsiMax) {
      return false;
    }

    // MACD filter
    if ((criteria?.requireMacdPositive ?? config.macdPositive) && scanResult.macd <= 0) {
      return false;
    }

    // SMA filter
    if ((criteria?.requireAboveSMA ?? config.aboveSMA) && scanResult.priceVsSMA20 <= 0) {
      return false;
    }

    // Pattern filter
    if (criteria?.patterns && criteria.patterns.length > 0) {
      const hasRequiredPattern = scanResult.patterns.some(pattern => 
        criteria.patterns!.includes(pattern.name)
      );
      if (!hasRequiredPattern) {
        return false;
      }
    }

    // Minimum scan score
    if (scanResult.scanScore < 60) { // Only high-quality signals
      return false;
    }

    return true;
  }

  /**
   * Calculate comprehensive scan result
   */
  private calculateScanResult(
    symbol: string, 
    quote: any, 
    analysis: any, 
    historicalData: CandlestickData[],
    criteria?: ScanCriteria
  ): ScanResult {
    const reasons: string[] = [];
    let score = 0;

    // Price momentum score
    const changePercent = Math.abs(quote.change_percent);
    if (changePercent > 5) {
      reasons.push('Strong price movement');
      score += 20;
    } else if (changePercent > 2) {
      reasons.push('Good price movement');
      score += 10;
    }

    // Volume score
    const avgVolume = this.calculateAverageVolume(historicalData);
    const volumeRatio = quote.volume / avgVolume;
    if (volumeRatio > 2) {
      reasons.push('High volume surge');
      score += 25;
    } else if (volumeRatio > 1.5) {
      reasons.push('Above average volume');
      score += 15;
    }

    // RSI score
    const rsi = analysis.indicators.rsi;
    if (rsi > 30 && rsi < 70) {
      score += 15;
    }
    if (rsi < 35 && quote.change > 0) {
      reasons.push('Oversold bounce');
      score += 20;
    }

    // MACD score
    if (analysis.indicators.macd.macd > analysis.indicators.macd.signal) {
      reasons.push('MACD bullish crossover');
      score += 15;
    }

    // Moving average score
    const sma20 = analysis.indicators.movingAverages.sma20;
    const priceVsSMA = ((quote.last_price - sma20) / sma20) * 100;
    if (priceVsSMA > 0) {
      reasons.push('Above 20-day average');
      score += 10;
    }

    // Pattern score
    let patternScore = 0;
    analysis.patterns.forEach((pattern: PatternResult) => {
      if (pattern.type === 'bullish') {
        reasons.push(`${pattern.name} pattern detected`);
        patternScore += pattern.confidence;
      }
    });
    score += Math.min(patternScore / 10, 20); // Cap at 20 points

    // Volatility consideration
    const atr = analysis.indicators.atr;
    const volatility = (atr / quote.last_price) * 100;
    
    // Support and resistance levels
    const support = this.calculateSupport(historicalData);
    const resistance = this.calculateResistance(historicalData);

    return {
      symbol,
      name: symbol.split(':')[1],
      exchange: symbol.split(':')[0],
      lastPrice: quote.last_price,
      change: quote.change,
      changePercent: quote.change_percent,
      volume: quote.volume,
      marketCap: 0, // Would need additional API call
      
      rsi,
      macd: analysis.indicators.macd.macd - analysis.indicators.macd.signal,
      sma20,
      priceVsSMA20: priceVsSMA,
      
      patterns: analysis.patterns,
      patternScore,
      
      scanReason: reasons,
      scanScore: Math.min(score, 100),
      recommendation: score > 70 ? 'BUY' : score < 40 ? 'SELL' : 'HOLD',
      confidence: analysis.confidence,
      
      volatility,
      support,
      resistance,
      
      timestamp: Date.now(),
    };
  }

  /**
   * Get historical data for a symbol
   */
  private async getHistoricalData(symbol: string, days: number): Promise<CandlestickData[]> {
    try {
      // This would normally call your historical data API
      // For now, returning mock data structure
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - days);
      
      // Map to instrument token
      const { toInstrumentToken } = await import('./Instruments');
      const token = toInstrumentToken(symbol);
      if (!token) return [];

      return await ZerodhaAPI.getHistoricalData(
        token,
        'day',
        startDate.toISOString().split('T')[0],
        endDate.toISOString().split('T')[0]
      );
    } catch (error) {
      console.error(`Failed to get historical data for ${symbol}:`, error);
      return [];
    }
  }

  /**
   * Calculate average volume
   */
  private calculateAverageVolume(historicalData: CandlestickData[]): number {
    if (historicalData.length === 0) return 0;
    
    const volumes = historicalData.slice(-20).map(d => d.volume); // Last 20 days
    return volumes.reduce((sum, vol) => sum + vol, 0) / volumes.length;
  }

  /**
   * Calculate support level
   */
  private calculateSupport(historicalData: CandlestickData[]): number {
    if (historicalData.length === 0) return 0;
    
    const lows = historicalData.slice(-20).map(d => d.low);
    return Math.min(...lows);
  }

  /**
   * Calculate resistance level
   */
  private calculateResistance(historicalData: CandlestickData[]): number {
    if (historicalData.length === 0) return 0;
    
    const highs = historicalData.slice(-20).map(d => d.high);
    return Math.max(...highs);
  }

  /**
   * Get predefined scan presets
   */
  getPresets(): { [key: string]: ScanCriteria } {
    return {
      'Momentum Breakout': {
        minVolume: 500000,
        volumeIncrease: 2.0,
        priceChangeMin: 3,
        priceChangeMax: 15,
        requireAboveSMA: true,
        rsiMin: 40,
        rsiMax: 80,
        maxResults: 20,
      },
      
      'Oversold Bounce': {
        rsiMin: 20,
        rsiMax: 35,
        requireMacdPositive: false,
        priceChangeMin: 1,
        minVolume: 200000,
        maxResults: 15,
      },
      
      'Pattern Breakout': {
        patterns: ['Ascending Triangle', 'Bullish Engulfing', 'Hammer'],
        requireAboveSMA: true,
        minVolume: 300000,
        rsiMax: 75,
        maxResults: 25,
      },
      
      'High Volume': {
        volumeIncrease: 3.0,
        minVolume: 1000000,
        priceChangeMin: 2,
        maxResults: 30,
      },
      
      'Small Cap Growth': {
        minPrice: 50,
        maxPrice: 500,
        priceChangeMin: 5,
        volumeIncrease: 1.5,
        requireAboveSMA: true,
        maxResults: 20,
      }
    };
  }

  /**
   * Run preset scan
   */
  async runPresetScan(presetName: string): Promise<ScanResult[]> {
    const presets = this.getPresets();
    const criteria = presets[presetName];
    
    if (!criteria) {
      throw new Error(`Preset "${presetName}" not found`);
    }

    return this.scanDefaultWatchlists(criteria);
  }
}

export default new StockScannerService();
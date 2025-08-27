export interface CandlestickData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface PatternResult {
  name: string;
  type: 'bullish' | 'bearish' | 'neutral';
  confidence: number; // 0-100
  description: string;
  recommendation: 'buy' | 'sell' | 'hold';
  targetPrice?: number;
  stopLoss?: number;
}

export interface TechnicalIndicators {
  rsi: number;
  macd: {
    macd: number;
    signal: number;
    histogram: number;
  };
  movingAverages: {
    sma20: number;
    sma50: number;
    ema12: number;
    ema26: number;
  };
  bollinger: {
    upper: number;
    middle: number;
    lower: number;
  };
  stochastic: {
    k: number;
    d: number;
  };
  atr: number;
}

class PatternAnalysisService {
  
  // Technical Indicators Calculations
  
  calculateSMA(prices: number[], period: number): number[] {
    const sma = [];
    for (let i = period - 1; i < prices.length; i++) {
      const sum = prices.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      sma.push(sum / period);
    }
    return sma;
  }

  calculateEMA(prices: number[], period: number): number[] {
    const ema = [];
    const multiplier = 2 / (period + 1);
    ema[0] = prices[0];

    for (let i = 1; i < prices.length; i++) {
      ema[i] = (prices[i] - ema[i - 1]) * multiplier + ema[i - 1];
    }
    return ema;
  }

  calculateRSI(prices: number[], period = 14): number[] {
    const gains = [];
    const losses = [];
    const rsi = [];

    // Calculate price changes
    for (let i = 1; i < prices.length; i++) {
      const change = prices[i] - prices[i - 1];
      gains.push(change > 0 ? change : 0);
      losses.push(change < 0 ? Math.abs(change) : 0);
    }

    // Calculate RSI
    for (let i = period - 1; i < gains.length; i++) {
      const avgGain = gains.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period;
      const avgLoss = losses.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period;
      
      if (avgLoss === 0) {
        rsi.push(100);
      } else {
        const rs = avgGain / avgLoss;
        rsi.push(100 - (100 / (1 + rs)));
      }
    }

    return rsi;
  }

  calculateMACD(prices: number[], fastPeriod = 12, slowPeriod = 26, signalPeriod = 9) {
    const fastEMA = this.calculateEMA(prices, fastPeriod);
    const slowEMA = this.calculateEMA(prices, slowPeriod);
    
    const macdLine = [];
    for (let i = 0; i < Math.min(fastEMA.length, slowEMA.length); i++) {
      macdLine.push(fastEMA[i] - slowEMA[i]);
    }

    const signalLine = this.calculateEMA(macdLine, signalPeriod);
    const histogram = [];

    for (let i = 0; i < Math.min(macdLine.length, signalLine.length); i++) {
      histogram.push(macdLine[i] - signalLine[i]);
    }

    return {
      macd: macdLine,
      signal: signalLine,
      histogram: histogram,
    };
  }

  calculateBollingerBands(prices: number[], period = 20, stdDev = 2) {
    const sma = this.calculateSMA(prices, period);
    const bands = {
      upper: [] as number[],
      middle: [] as number[],
      lower: [] as number[],
    };

    for (let i = 0; i < sma.length; i++) {
      const slice = prices.slice(i, i + period);
      const mean = sma[i];
      const variance = slice.reduce((acc, price) => acc + Math.pow(price - mean, 2), 0) / period;
      const standardDeviation = Math.sqrt(variance);

      bands.middle.push(mean);
      bands.upper.push(mean + (stdDev * standardDeviation));
      bands.lower.push(mean - (stdDev * standardDeviation));
    }

    return bands;
  }

  calculateATR(data: CandlestickData[], period = 14): number[] {
    const trueRanges = [];
    
    for (let i = 1; i < data.length; i++) {
      const high = data[i].high;
      const low = data[i].low;
      const prevClose = data[i - 1].close;
      
      const tr1 = high - low;
      const tr2 = Math.abs(high - prevClose);
      const tr3 = Math.abs(low - prevClose);
      
      trueRanges.push(Math.max(tr1, tr2, tr3));
    }

    return this.calculateSMA(trueRanges, period);
  }

  // Pattern Recognition

  detectDoji(candle: CandlestickData): boolean {
    const bodySize = Math.abs(candle.close - candle.open);
    const totalRange = candle.high - candle.low;
    return bodySize <= totalRange * 0.1; // Body is less than 10% of total range
  }

  detectHammer(candle: CandlestickData): boolean {
    const bodySize = Math.abs(candle.close - candle.open);
    const upperShadow = candle.high - Math.max(candle.open, candle.close);
    const lowerShadow = Math.min(candle.open, candle.close) - candle.low;
    
    return lowerShadow > bodySize * 2 && upperShadow < bodySize * 0.5;
  }

  detectEngulfingPattern(prev: CandlestickData, current: CandlestickData): 'bullish' | 'bearish' | null {
    const prevBullish = prev.close > prev.open;
    const currentBullish = current.close > current.open;
    
    // Bullish engulfing
    if (!prevBullish && currentBullish && 
        current.open < prev.close && current.close > prev.open) {
      return 'bullish';
    }
    
    // Bearish engulfing
    if (prevBullish && !currentBullish && 
        current.open > prev.close && current.close < prev.open) {
      return 'bearish';
    }
    
    return null;
  }

  detectHeadAndShoulders(data: CandlestickData[]): PatternResult | null {
    if (data.length < 50) return null;

    // Simplified head and shoulders detection
    const highs = data.map(d => d.high);
    const recent = highs.slice(-50);
    
    // Find three peaks
    const peaks = [];
    for (let i = 5; i < recent.length - 5; i++) {
      if (recent[i] > recent[i-1] && recent[i] > recent[i+1] &&
          recent[i] > recent[i-2] && recent[i] > recent[i+2]) {
        peaks.push({index: i, value: recent[i]});
      }
    }

    if (peaks.length >= 3) {
      const [leftShoulder, head, rightShoulder] = peaks.slice(-3);
      
      if (head.value > leftShoulder.value && head.value > rightShoulder.value &&
          Math.abs(leftShoulder.value - rightShoulder.value) < head.value * 0.05) {
        
        const neckline = Math.min(leftShoulder.value, rightShoulder.value);
        
        return {
          name: 'Head and Shoulders',
          type: 'bearish',
          confidence: 75,
          description: 'Bearish reversal pattern detected',
          recommendation: 'sell',
          targetPrice: neckline * 0.95,
          stopLoss: head.value * 1.02,
        };
      }
    }

    return null;
  }

  detectTriangle(data: CandlestickData[]): PatternResult | null {
    if (data.length < 30) return null;

    const recent = data.slice(-30);
    const highs = recent.map(d => d.high);
    const lows = recent.map(d => d.low);

    // Calculate trend lines
    const firstHigh = Math.max(...highs.slice(0, 10));
    const lastHigh = Math.max(...highs.slice(-10));
    const firstLow = Math.min(...lows.slice(0, 10));
    const lastLow = Math.min(...lows.slice(-10));

    const highTrend = (lastHigh - firstHigh) / 20; // Slope
    const lowTrend = (lastLow - firstLow) / 20;

    // Ascending triangle
    if (Math.abs(highTrend) < 0.01 && lowTrend > 0) {
      return {
        name: 'Ascending Triangle',
        type: 'bullish',
        confidence: 70,
        description: 'Bullish continuation pattern',
        recommendation: 'buy',
      };
    }

    // Descending triangle
    if (Math.abs(lowTrend) < 0.01 && highTrend < 0) {
      return {
        name: 'Descending Triangle',
        type: 'bearish',
        confidence: 70,
        description: 'Bearish continuation pattern',
        recommendation: 'sell',
      };
    }

    return null;
  }

  // Main analysis function
  analyzeStock(data: CandlestickData[]): {
    patterns: PatternResult[];
    indicators: TechnicalIndicators;
    recommendation: 'buy' | 'sell' | 'hold';
    confidence: number;
  } {
    const patterns: PatternResult[] = [];
    const closePrices = data.map(d => d.close);

    // Pattern detection
    const headAndShoulders = this.detectHeadAndShoulders(data);
    if (headAndShoulders) patterns.push(headAndShoulders);

    const triangle = this.detectTriangle(data);
    if (triangle) patterns.push(triangle);

    // Candlestick patterns
    const lastCandle = data[data.length - 1];
    const prevCandle = data[data.length - 2];

    if (this.detectDoji(lastCandle)) {
      patterns.push({
        name: 'Doji',
        type: 'neutral',
        confidence: 60,
        description: 'Indecision in the market',
        recommendation: 'hold',
      });
    }

    if (this.detectHammer(lastCandle)) {
      patterns.push({
        name: 'Hammer',
        type: 'bullish',
        confidence: 65,
        description: 'Potential bullish reversal',
        recommendation: 'buy',
      });
    }

    const engulfing = this.detectEngulfingPattern(prevCandle, lastCandle);
    if (engulfing) {
      patterns.push({
        name: `${engulfing} Engulfing`,
        type: engulfing,
        confidence: 75,
        description: `${engulfing} reversal pattern`,
        recommendation: engulfing === 'bullish' ? 'buy' : 'sell',
      });
    }

    // Calculate technical indicators
    const rsiValues = this.calculateRSI(closePrices);
    const macdData = this.calculateMACD(closePrices);
    const sma20 = this.calculateSMA(closePrices, 20);
    const sma50 = this.calculateSMA(closePrices, 50);
    const ema12 = this.calculateEMA(closePrices, 12);
    const ema26 = this.calculateEMA(closePrices, 26);
    const bollinger = this.calculateBollingerBands(closePrices);
    const atrValues = this.calculateATR(data);

    const currentRSI = rsiValues[rsiValues.length - 1] || 50;
    const currentMACD = macdData.macd[macdData.macd.length - 1] || 0;
    const currentSignal = macdData.signal[macdData.signal.length - 1] || 0;
    const currentHistogram = macdData.histogram[macdData.histogram.length - 1] || 0;

    const indicators: TechnicalIndicators = {
      rsi: currentRSI,
      macd: {
        macd: currentMACD,
        signal: currentSignal,
        histogram: currentHistogram,
      },
      movingAverages: {
        sma20: sma20[sma20.length - 1] || closePrices[closePrices.length - 1],
        sma50: sma50[sma50.length - 1] || closePrices[closePrices.length - 1],
        ema12: ema12[ema12.length - 1] || closePrices[closePrices.length - 1],
        ema26: ema26[ema26.length - 1] || closePrices[closePrices.length - 1],
      },
      bollinger: {
        upper: bollinger.upper[bollinger.upper.length - 1] || closePrices[closePrices.length - 1],
        middle: bollinger.middle[bollinger.middle.length - 1] || closePrices[closePrices.length - 1],
        lower: bollinger.lower[bollinger.lower.length - 1] || closePrices[closePrices.length - 1],
      },
      stochastic: {
        k: 50, // Placeholder - implement stochastic calculation
        d: 50,
      },
      atr: atrValues[atrValues.length - 1] || 0,
    };

    // Generate overall recommendation
    let bullishSignals = 0;
    let bearishSignals = 0;

    // RSI analysis
    if (currentRSI < 30) bullishSignals++;
    if (currentRSI > 70) bearishSignals++;

    // MACD analysis
    if (currentMACD > currentSignal) bullishSignals++;
    if (currentMACD < currentSignal) bearishSignals++;

    // Moving average analysis
    const currentPrice = closePrices[closePrices.length - 1];
    if (currentPrice > indicators.movingAverages.sma20) bullishSignals++;
    if (currentPrice < indicators.movingAverages.sma20) bearishSignals++;

    // Pattern analysis
    patterns.forEach(pattern => {
      if (pattern.type === 'bullish') bullishSignals++;
      if (pattern.type === 'bearish') bearishSignals++;
    });

    let recommendation: 'buy' | 'sell' | 'hold' = 'hold';
    let confidence = 50;

    if (bullishSignals > bearishSignals) {
      recommendation = 'buy';
      confidence = Math.min(50 + (bullishSignals - bearishSignals) * 10, 90);
    } else if (bearishSignals > bullishSignals) {
      recommendation = 'sell';
      confidence = Math.min(50 + (bearishSignals - bullishSignals) * 10, 90);
    }

    return {
      patterns,
      indicators,
      recommendation,
      confidence,
    };
  }
}

export default new PatternAnalysisService();
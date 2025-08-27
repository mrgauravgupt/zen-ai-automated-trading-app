import {Position} from './ZerodhaAPI';
import {TechnicalIndicators} from './PatternAnalysis';

export interface RiskParameters {
  maxPositionSize: number; // Maximum position size as % of portfolio
  stopLossPercentage: number; // Default stop loss %
  takeProfitPercentage: number; // Default take profit %
  maxDailyLoss: number; // Maximum daily loss limit
  maxDrawdown: number; // Maximum portfolio drawdown %
  riskRewardRatio: number; // Minimum risk-reward ratio
}

export interface TradeRisk {
  riskAmount: number;
  rewardAmount: number;
  riskRewardRatio: number;
  positionSize: number;
  stopLossPrice: number;
  takeProfitPrice: number;
  recommendation: 'low' | 'medium' | 'high' | 'very_high';
}

export interface PortfolioRisk {
  totalValue: number;
  totalPnL: number;
  dailyPnL: number;
  drawdown: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  alerts: string[];
}

class RiskManagementService {
  private defaultRiskParams: RiskParameters = {
    maxPositionSize: 10, // 10% of portfolio per position
    stopLossPercentage: 2, // 2% stop loss
    takeProfitPercentage: 6, // 6% take profit (3:1 ratio)
    maxDailyLoss: 5, // 5% max daily loss
    maxDrawdown: 15, // 15% max drawdown
    riskRewardRatio: 2, // Minimum 1:2 risk-reward ratio
  };

  setRiskParameters(params: Partial<RiskParameters>) {
    this.defaultRiskParams = {...this.defaultRiskParams, ...params};
  }

  getRiskParameters(): RiskParameters {
    return this.defaultRiskParams;
  }

  calculateTradeRisk(
    symbol: string,
    entryPrice: number,
    portfolioValue: number,
    indicators?: TechnicalIndicators,
  ): TradeRisk {
    const params = this.defaultRiskParams;
    
    // Calculate position size based on portfolio percentage
    const maxPositionValue = portfolioValue * (params.maxPositionSize / 100);
    const basePositionSize = Math.floor(maxPositionValue / entryPrice);

    // Adjust position size based on volatility (ATR)
    let volatilityMultiplier = 1;
    if (indicators?.atr) {
      const atrPercent = (indicators.atr / entryPrice) * 100;
      if (atrPercent > 5) volatilityMultiplier = 0.5; // High volatility, reduce position
      else if (atrPercent < 1) volatilityMultiplier = 1.5; // Low volatility, can increase
    }

    const positionSize = Math.floor(basePositionSize * volatilityMultiplier);
    const positionValue = positionSize * entryPrice;

    // Calculate stop loss and take profit
    let stopLossPrice = entryPrice * (1 - params.stopLossPercentage / 100);
    let takeProfitPrice = entryPrice * (1 + params.takeProfitPercentage / 100);

    // Use technical indicators for better stop loss/take profit
    if (indicators) {
      // Use ATR for dynamic stop loss
      if (indicators.atr) {
        const atrStopLoss = entryPrice - (indicators.atr * 2);
        stopLossPrice = Math.max(stopLossPrice, atrStopLoss);
      }

      // Use Bollinger Bands for take profit
      if (indicators.bollinger) {
        if (entryPrice < indicators.bollinger.middle) {
          takeProfitPrice = Math.min(takeProfitPrice, indicators.bollinger.upper);
        }
      }
    }

    const riskAmount = positionValue - (positionSize * stopLossPrice);
    const rewardAmount = (positionSize * takeProfitPrice) - positionValue;
    const riskRewardRatio = rewardAmount / riskAmount;

    // Determine risk recommendation
    let recommendation: TradeRisk['recommendation'] = 'medium';
    if (riskRewardRatio >= 3) recommendation = 'low';
    else if (riskRewardRatio >= 2) recommendation = 'medium';
    else if (riskRewardRatio >= 1) recommendation = 'high';
    else recommendation = 'very_high';

    return {
      riskAmount,
      rewardAmount,
      riskRewardRatio,
      positionSize,
      stopLossPrice,
      takeProfitPrice,
      recommendation,
    };
  }

  calculatePortfolioRisk(
    positions: Position[],
    portfolioValue: number,
    historicalPnL: number[],
  ): PortfolioRisk {
    let totalPnL = 0;
    const alerts: string[] = [];

    // Calculate total P&L
    positions.forEach(position => {
      totalPnL += position.pnl;
    });

    // Calculate daily P&L (assuming last entry in historicalPnL is today)
    const dailyPnL = historicalPnL.length > 1 
      ? historicalPnL[historicalPnL.length - 1] - historicalPnL[historicalPnL.length - 2]
      : 0;

    // Calculate maximum drawdown
    let peak = portfolioValue;
    let maxDrawdown = 0;
    
    for (let i = historicalPnL.length - 1; i >= 0; i--) {
      const value = portfolioValue + historicalPnL[i];
      if (value > peak) peak = value;
      const drawdown = ((peak - value) / peak) * 100;
      maxDrawdown = Math.max(maxDrawdown, drawdown);
    }

    // Risk level assessment
    let riskLevel: PortfolioRisk['riskLevel'] = 'low';
    
    const dailyLossPercent = (dailyPnL / portfolioValue) * 100;
    const totalLossPercent = (totalPnL / portfolioValue) * 100;

    if (maxDrawdown > this.defaultRiskParams.maxDrawdown) {
      riskLevel = 'critical';
      alerts.push(`Portfolio drawdown (${maxDrawdown.toFixed(2)}%) exceeds limit`);
    } else if (dailyLossPercent < -this.defaultRiskParams.maxDailyLoss) {
      riskLevel = 'critical';
      alerts.push(`Daily loss (${dailyLossPercent.toFixed(2)}%) exceeds limit`);
    } else if (totalLossPercent < -10) {
      riskLevel = 'high';
      alerts.push('Portfolio showing significant losses');
    } else if (maxDrawdown > 10 || dailyLossPercent < -3) {
      riskLevel = 'medium';
    }

    // Position concentration risk
    const largestPosition = Math.max(...positions.map(p => Math.abs(p.value)));
    const concentrationPercent = (largestPosition / portfolioValue) * 100;
    
    if (concentrationPercent > this.defaultRiskParams.maxPositionSize * 1.5) {
      alerts.push(`Position concentration (${concentrationPercent.toFixed(2)}%) is too high`);
      if (riskLevel === 'low') riskLevel = 'medium';
    }

    // Margin utilization check
    const totalMarginUsed = positions.reduce((sum, pos) => sum + Math.abs(pos.value), 0);
    const marginUtilization = (totalMarginUsed / portfolioValue) * 100;
    
    if (marginUtilization > 80) {
      alerts.push(`High margin utilization (${marginUtilization.toFixed(2)}%)`);
      if (riskLevel !== 'critical') riskLevel = 'high';
    }

    return {
      totalValue: portfolioValue,
      totalPnL,
      dailyPnL,
      drawdown: maxDrawdown,
      riskLevel,
      alerts,
    };
  }

  shouldExecuteTrade(
    tradeRisk: TradeRisk,
    portfolioRisk: PortfolioRisk,
  ): {
    execute: boolean;
    reason: string;
  } {
    // Don't execute if portfolio risk is critical
    if (portfolioRisk.riskLevel === 'critical') {
      return {
        execute: false,
        reason: 'Portfolio risk level is critical. Trading suspended.',
      };
    }

    // Don't execute if risk-reward ratio is poor
    if (tradeRisk.riskRewardRatio < this.defaultRiskParams.riskRewardRatio) {
      return {
        execute: false,
        reason: `Risk-reward ratio (${tradeRisk.riskRewardRatio.toFixed(2)}) below minimum (${this.defaultRiskParams.riskRewardRatio})`,
      };
    }

    // Don't execute if risk is very high
    if (tradeRisk.recommendation === 'very_high') {
      return {
        execute: false,
        reason: 'Trade risk assessment is very high',
      };
    }

    // Reduce position size if portfolio risk is high
    if (portfolioRisk.riskLevel === 'high' && tradeRisk.recommendation !== 'low') {
      return {
        execute: false,
        reason: 'Portfolio risk is high. Only low-risk trades allowed.',
      };
    }

    return {
      execute: true,
      reason: 'Trade meets risk management criteria',
    };
  }

  calculateOptimalPositionSize(
    entryPrice: number,
    stopLossPrice: number,
    portfolioValue: number,
    riskPercentage: number = 1, // Risk 1% of portfolio per trade
  ): number {
    const riskAmount = portfolioValue * (riskPercentage / 100);
    const riskPerShare = entryPrice - stopLossPrice;
    
    if (riskPerShare <= 0) return 0;
    
    const positionSize = Math.floor(riskAmount / riskPerShare);
    const maxPositionSize = Math.floor(
      (portfolioValue * this.defaultRiskParams.maxPositionSize / 100) / entryPrice
    );
    
    return Math.min(positionSize, maxPositionSize);
  }

  generateRiskReport(positions: Position[], portfolioValue: number): string {
    const portfolioRisk = this.calculatePortfolioRisk(positions, portfolioValue, []);
    
    let report = '=== RISK MANAGEMENT REPORT ===\n\n';
    
    report += `Portfolio Value: ₹${portfolioValue.toLocaleString()}\n`;
    report += `Total P&L: ₹${portfolioRisk.totalPnL.toLocaleString()}\n`;
    report += `Risk Level: ${portfolioRisk.riskLevel.toUpperCase()}\n`;
    report += `Maximum Drawdown: ${portfolioRisk.drawdown.toFixed(2)}%\n\n`;
    
    if (portfolioRisk.alerts.length > 0) {
      report += 'ALERTS:\n';
      portfolioRisk.alerts.forEach(alert => {
        report += `⚠️  ${alert}\n`;
      });
      report += '\n';
    }
    
    report += 'RISK PARAMETERS:\n';
    report += `Max Position Size: ${this.defaultRiskParams.maxPositionSize}%\n`;
    report += `Stop Loss: ${this.defaultRiskParams.stopLossPercentage}%\n`;
    report += `Take Profit: ${this.defaultRiskParams.takeProfitPercentage}%\n`;
    report += `Max Daily Loss: ${this.defaultRiskParams.maxDailyLoss}%\n`;
    
    return report;
  }
}

export default new RiskManagementService();
import axios from 'axios';
import { API_CONFIG } from '../constants/AppConstants';

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  url: string;
  publishedAt: string;
  source: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  symbols?: string[];
  category: 'earnings' | 'corporate' | 'market' | 'economic' | 'regulatory';
}

export interface SentimentAnalysis {
  overall: 'bullish' | 'bearish' | 'neutral';
  score: number; // -100 to 100
  factors: {
    news: number;
    social: number;
    technical: number;
  };
}

class NewsService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = API_CONFIG.news.apiKey;
    this.baseUrl = API_CONFIG.news.baseUrl;
  }

  async getMarketNews(limit = 20): Promise<NewsItem[]> {
    if (!this.apiKey || this.apiKey.includes('your-news-api-key')) {
      console.warn('News API key missing. Returning mock news.');
      return this.getMockNews();
    }
    try {
      const response = await axios.get(`${this.baseUrl}/everything`, {
        params: {
          q: 'stock market OR trading OR investment',
          language: 'en',
          sortBy: 'publishedAt',
          pageSize: limit,
          apiKey: this.apiKey,
        },
      });

      return response.data.articles.map((article: any, index: number) => ({
        id: `news-${index}`,
        title: article.title,
        summary: article.description || '',
        content: article.content || '',
        url: article.url,
        publishedAt: article.publishedAt,
        source: article.source.name,
        sentiment: this.analyzeSentiment(article.title + ' ' + article.description),
        category: this.categorizeNews(article.title + ' ' + article.description),
      }));
    } catch (error) {
      console.error('Failed to fetch market news:', error);
      return this.getMockNews();
    }
  }

  async getStockNews(symbol: string, limit = 10): Promise<NewsItem[]> {
    if (!this.apiKey || this.apiKey.includes('your-news-api-key')) {
      console.warn('News API key missing. Returning empty list for stock news.');
      return [];
    }
    try {
      const response = await axios.get(`${this.baseUrl}/everything`, {
        params: {
          q: symbol,
          language: 'en',
          sortBy: 'publishedAt',
          pageSize: limit,
          apiKey: this.apiKey,
        },
      });

      return response.data.articles.map((article: any, index: number) => ({
        id: `stock-${symbol}-${index}`,
        title: article.title,
        summary: article.description || '',
        content: article.content || '',
        url: article.url,
        publishedAt: article.publishedAt,
        source: article.source.name,
        sentiment: this.analyzeSentiment(article.title + ' ' + article.description),
        symbols: [symbol],
        category: this.categorizeNews(article.title + ' ' + article.description),
      }));
    } catch (error) {
      console.error('Failed to fetch stock news:', error);
      return [];
    }
  }

  analyzeSentiment(text: string): 'positive' | 'negative' | 'neutral' {
    const positiveWords = [
      'bullish', 'rally', 'surge', 'growth', 'profit', 'gain', 'rise', 'up',
      'strong', 'positive', 'boost', 'success', 'breakthrough', 'expansion',
      'upgrade', 'buy', 'outperform', 'beat', 'exceed', 'robust'
    ];

    const negativeWords = [
      'bearish', 'crash', 'fall', 'drop', 'loss', 'decline', 'down',
      'weak', 'negative', 'concern', 'risk', 'warning', 'cut', 'reduce',
      'downgrade', 'sell', 'underperform', 'miss', 'below', 'struggle'
    ];

    const lowerText = text.toLowerCase();
    let positiveScore = 0;
    let negativeScore = 0;

    positiveWords.forEach(word => {
      if (lowerText.includes(word)) positiveScore++;
    });

    negativeWords.forEach(word => {
      if (lowerText.includes(word)) negativeScore++;
    });

    if (positiveScore > negativeScore) return 'positive';
    if (negativeScore > positiveScore) return 'negative';
    return 'neutral';
  }

  categorizeNews(text: string): NewsItem['category'] {
    const lowerText = text.toLowerCase();

    if (lowerText.includes('earning') || lowerText.includes('result') || lowerText.includes('quarter')) {
      return 'earnings';
    }
    if (lowerText.includes('merger') || lowerText.includes('acquisition') || lowerText.includes('corporate')) {
      return 'corporate';
    }
    if (lowerText.includes('regulation') || lowerText.includes('policy') || lowerText.includes('government')) {
      return 'regulatory';
    }
    if (lowerText.includes('gdp') || lowerText.includes('inflation') || lowerText.includes('economic')) {
      return 'economic';
    }
    
    return 'market';
  }

  async getMarketSentiment(symbols?: string[]): Promise<SentimentAnalysis> {
    try {
      let newsItems: NewsItem[] = [];
      
      if (symbols && symbols.length > 0) {
        // Get news for specific symbols
        const newsPromises = symbols.map(symbol => this.getStockNews(symbol, 5));
        const newsArrays = await Promise.all(newsPromises);
        newsItems = newsArrays.flat();
      } else {
        // Get general market news
        newsItems = await this.getMarketNews(50);
      }

      // Calculate sentiment scores
      let positiveCount = 0;
      let negativeCount = 0;
      let neutralCount = 0;

      newsItems.forEach(item => {
        switch (item.sentiment) {
          case 'positive':
            positiveCount++;
            break;
          case 'negative':
            negativeCount++;
            break;
          default:
            neutralCount++;
            break;
        }
      });

      const totalNews = newsItems.length;
      if (totalNews === 0) {
        return {
          overall: 'neutral',
          score: 0,
          factors: {
            news: 0,
            social: 0,
            technical: 0,
          },
        };
      }

      const newsScore = ((positiveCount - negativeCount) / totalNews) * 100;

      // Determine overall sentiment
      let overall: 'bullish' | 'bearish' | 'neutral' = 'neutral';
      if (newsScore > 10) overall = 'bullish';
      else if (newsScore < -10) overall = 'bearish';

      return {
        overall,
        score: Math.round(newsScore),
        factors: {
          news: Math.round(newsScore),
          social: Math.round(newsScore * 0.8), // Simplified - you'd integrate social media APIs
          technical: 0, // Would be calculated from technical analysis
        },
      };
    } catch (error) {
      console.error('Failed to get market sentiment:', error);
      return {
        overall: 'neutral',
        score: 0,
        factors: {
          news: 0,
          social: 0,
          technical: 0,
        },
      };
    }
  }

  private getMockNews(): NewsItem[] {
    return [
      {
        id: 'mock-1',
        title: 'Market Rally Continues as Tech Stocks Surge',
        summary: 'Technology stocks lead the market higher with strong quarterly earnings.',
        content: 'Full content would be here...',
        url: '#',
        publishedAt: new Date().toISOString(),
        source: 'Financial Times',
        sentiment: 'positive',
        category: 'market',
      },
      {
        id: 'mock-2',
        title: 'Banking Sector Shows Strong Growth in Q3',
        summary: 'Major banks report better than expected earnings and loan growth.',
        content: 'Full content would be here...',
        url: '#',
        publishedAt: new Date(Date.now() - 3600000).toISOString(),
        source: 'Economic Times',
        sentiment: 'positive',
        category: 'earnings',
      },
      {
        id: 'mock-3',
        title: 'RBI Maintains Status Quo on Interest Rates',
        summary: 'Central bank keeps repo rate unchanged amid inflation concerns.',
        content: 'Full content would be here...',
        url: '#',
        publishedAt: new Date(Date.now() - 7200000).toISOString(),
        source: 'Business Standard',
        sentiment: 'neutral',
        category: 'regulatory',
      },
    ];
  }
}

export default new NewsService();
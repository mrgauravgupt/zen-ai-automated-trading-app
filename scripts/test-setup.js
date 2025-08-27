#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔍 AI Trader - Setup Validation Script\n');

// Check if all required files exist
const requiredFiles = [
  'App.tsx',
  'package.json',
  'src/constants/AppConstants.ts',
  'src/services/ZerodhaAPI.ts',
  'src/services/PatternAnalysis.ts',
  'src/services/RiskManagement.ts',
  'src/services/NewsService.ts',
  'src/services/StockScanner.ts',
  'src/context/AuthContext.tsx',
  'src/context/TradingContext.tsx',
  'src/screens/DashboardScreen.tsx',
  'src/screens/PatternAnalysisScreen.tsx',
  'src/screens/TradingScreen.tsx',
  'src/screens/ScannerScreen.tsx',
  'src/screens/PortfolioScreen.tsx',
  'src/screens/StockDetailScreen.tsx',
  'src/screens/LoginScreen.tsx',
  'src/screens/SettingsScreen.tsx'
];

let allFilesExist = true;

console.log('📁 Checking required files:');
requiredFiles.forEach(file => {
  const filePath = path.join(__dirname, '..', file);
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - MISSING!`);
    allFilesExist = false;
  }
});

// Check constants configuration
console.log('\n🔧 Checking constants configuration:');
try {
  const constantsPath = path.join(__dirname, '..', 'src/constants/AppConstants.ts');
  const constantsContent = fs.readFileSync(constantsPath, 'utf8');
  
  const checks = [
    { name: 'API_CONFIG', pattern: /export const API_CONFIG/, found: false },
    { name: 'TRADING_CONFIG', pattern: /export const TRADING_CONFIG/, found: false },
    { name: 'SCANNER_CONFIG', pattern: /export const SCANNER_CONFIG/, found: false },
    { name: 'RISK_MANAGEMENT', pattern: /export const RISK_MANAGEMENT/, found: false },
    { name: 'UI_CONFIG', pattern: /export const UI_CONFIG/, found: false }
  ];
  
  checks.forEach(check => {
    check.found = check.pattern.test(constantsContent);
    console.log(`${check.found ? '✅' : '❌'} ${check.name}`);
  });
  
} catch (error) {
  console.log('❌ Error reading constants file:', error.message);
}

// Check package.json dependencies
console.log('\n📦 Checking package.json:');
try {
  const packagePath = path.join(__dirname, '..', 'package.json');
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  
  const requiredDependencies = [
    '@react-navigation/native',
    '@react-navigation/bottom-tabs',
    '@react-navigation/stack',
    'react-native-paper',
    'react-native-vector-icons',
    'react-native-chart-kit',
    '@react-native-async-storage/async-storage'
  ];
  
  requiredDependencies.forEach(dep => {
    if (packageJson.dependencies && packageJson.dependencies[dep]) {
      console.log(`✅ ${dep} v${packageJson.dependencies[dep]}`);
    } else {
      console.log(`❌ ${dep} - MISSING!`);
      allFilesExist = false;
    }
  });
  
} catch (error) {
  console.log('❌ Error reading package.json:', error.message);
  allFilesExist = false;
}

// Check Scanner configuration
console.log('\n🔍 Checking Scanner configuration:');
try {
  const constantsPath = path.join(__dirname, '..', 'src/constants/AppConstants.ts');
  const constantsContent = fs.readFileSync(constantsPath, 'utf8');
  
  // Check if default watchlists are configured
  if (/defaultWatchlists:/.test(constantsContent)) {
    console.log('✅ Default watchlists configured');
    
    // Count stocks in Nifty 50
    const niftyMatch = constantsContent.match(/nifty50:\s*\[([\s\S]*?)\]/);
    if (niftyMatch) {
      const stockCount = (niftyMatch[1].match(/NSE:/g) || []).length;
      console.log(`✅ Nifty 50 watchlist: ${stockCount} stocks`);
    }
    
    // Check scan presets
    if (/getPresets\(\)/.test(constantsContent)) {
      console.log('✅ Scan presets available');
    }
  }
  
} catch (error) {
  console.log('❌ Error checking scanner config:', error.message);
}

// Summary
console.log('\n' + '='.repeat(50));
if (allFilesExist) {
  console.log('🎉 Setup validation passed! All required files are present.');
  console.log('\nNext steps:');
  console.log('1. Complete npm install (if not finished)');
  console.log('2. Set up Zerodha API credentials');
  console.log('3. Run the app: npm run android / npm run ios');
  console.log('4. Test all screens and features');
} else {
  console.log('⚠️  Some files are missing. Please check the setup.');
  process.exit(1);
}

console.log('\n📖 Documentation:');
console.log('- User Guide: docs/USER_GUIDE.md');
console.log('- Installation: docs/INSTALLATION.md');
console.log('- README: README.md');
console.log('\n' + '='.repeat(50));
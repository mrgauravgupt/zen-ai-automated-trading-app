# AI Trader - Installation & Setup Guide

## Table of Contents
1. [System Requirements](#system-requirements)
2. [Development Environment Setup](#development-environment-setup)
3. [Project Installation](#project-installation)
4. [Zerodha API Configuration](#zerodha-api-configuration)
5. [Running the Application](#running-the-application)
6. [Troubleshooting](#troubleshooting)

---

## System Requirements

### For Development
- **Node.js**: Version 16.0 or higher
- **npm** or **yarn**: Latest stable version
- **React Native CLI**: Latest version
- **JDK**: Java Development Kit 11 or higher (for Android)
- **Android Studio**: Latest version (for Android development)
- **Xcode**: 12.0 or higher (for iOS development, macOS only)

### For Deployment
- **Android**: API level 21 (Android 5.0) or higher
- **iOS**: iOS 11.0 or higher

### Hardware Requirements
- **RAM**: Minimum 8GB, Recommended 16GB
- **Storage**: At least 10GB free space
- **Network**: Stable internet connection for API calls

---

## Development Environment Setup

### 1. Install Node.js
Visit [nodejs.org](https://nodejs.org/) and download the LTS version.

```bash
# Verify installation
node --version  # Should show v16.x.x or higher
npm --version   # Should show 8.x.x or higher
```

### 2. Install React Native CLI
```bash
npm install -g react-native-cli
# or using yarn
yarn global add react-native-cli
```

### 3. Android Development Setup

#### Install Java Development Kit
Download and install JDK 11 from [Oracle](https://www.oracle.com/java/technologies/javase/jdk11-archive-downloads.html) or [OpenJDK](https://openjdk.java.net/projects/jdk/11/).

#### Install Android Studio
1. Download from [Android Studio](https://developer.android.com/studio)
2. During installation, ensure these components are selected:
   - Android SDK
   - Android SDK Platform
   - Android Virtual Device

#### Configure Android SDK
1. Open Android Studio
2. Go to **Tools → SDK Manager**
3. Install these SDK versions:
   - Android 10 (API level 29)
   - Android 11 (API level 30)
   - Android 12 (API level 31)

#### Set Environment Variables
Add these to your `~/.bashrc`, `~/.zshrc`, or equivalent:

```bash
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/tools
export PATH=$PATH:$ANDROID_HOME/tools/bin
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

### 4. iOS Development Setup (macOS only)

#### Install Xcode
1. Download from App Store or [Apple Developer Portal](https://developer.apple.com/xcode/)
2. Install Xcode command line tools:
```bash
xcode-select --install
```

#### Install CocoaPods
```bash
sudo gem install cocoapods
```

---

## Project Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd AiTrader
```

### 2. Install Dependencies
```bash
# Using npm
npm install

# Or using yarn
yarn install
```

### 3. iOS Pod Installation (macOS only)
```bash
cd ios
pod install
cd ..
```

### 4. Verify Installation
```bash
# Check React Native installation
npx react-native doctor
```

This command will verify your environment and highlight any issues.

---

## Zerodha API Configuration

### 1. Create Zerodha Developer Account

1. Visit [Zerodha Developer Console](https://developers.kite.trade/)
2. Sign in with your Zerodha trading account
3. If you don't have a trading account, create one at [Zerodha](https://zerodha.com/)

### 2. Create Kite Connect App

1. In the developer console, click **"Create new app"**
2. Fill in the details:
   - **App name**: "AI Trader" (or your preferred name)
   - **App type**: "Web"
   - **Redirect URL**: `http://127.0.0.1:8080` (can be any valid URL)
   - **Description**: "AI-powered trading application"
   - **Publisher**: Your name or company
   - **Website**: Your website (optional)

3. Submit the application
4. Once approved (usually instant), you'll get:
   - **API Key** (api_key)
   - **API Secret** (api_secret)

### 3. Generate Access Token

The access token is needed for API authentication. You have several options:

#### Option A: Manual Token Generation (Recommended for testing)

1. Visit the login URL:
```
https://kite.trade/connect/login?api_key=YOUR_API_KEY
```

2. Log in with your Zerodha credentials
3. After successful login, you'll be redirected to your specified URL with a request token:
```
http://127.0.0.1:8080/?request_token=XXXXX&action=login&status=success
```

4. Extract the `request_token` from the URL

5. Use the request token to generate an access token using Zerodha's API or use their provided tools.

#### Option B: Use Zerodha's Token Generation Tool

1. Visit: https://kite.trade/connect/login?api_key=YOUR_API_KEY
2. Complete the login flow
3. Use Zerodha's documentation to convert request token to access token

### 4. Configure API Keys in App

The app will prompt you for credentials on first login. You'll need:

- **User ID**: Your Zerodha client ID (e.g., AB1234)  
- **API Key**: From developer console
- **Access Token**: Generated from login flow
- **API Secret**: From developer console (stored securely)

### 5. API Subscription

Ensure you have subscribed to:
- **Kite Connect API**: For trading and portfolio data
- **Historical Data API**: For charts and analysis (optional but recommended)

---

## Running the Application

### 1. Start Metro Bundler
In your project directory:
```bash
npm start
# or
yarn start
```

Keep this terminal open - it's the Metro bundler that serves your JavaScript code.

### 2. Run on Android

#### Using Android Emulator
1. Open Android Studio
2. Start an Android Virtual Device (AVD)
3. In a new terminal, run:
```bash
npm run android
# or
yarn android
```

#### Using Physical Device
1. Enable Developer Options on your device
2. Enable USB Debugging
3. Connect device via USB
4. Run:
```bash
npm run android
# or
yarn android
```

### 3. Run on iOS (macOS only)

#### Using iOS Simulator
```bash
npm run ios
# or
yarn ios
```

#### Using Physical Device
1. Open `ios/AiTrader.xcworkspace` in Xcode
2. Select your device as the build target
3. Click the Play button in Xcode

### 4. Verify Installation

Once the app launches:
1. You should see the login screen
2. Enter your Zerodha credentials
3. If successful, you'll be redirected to the Dashboard
4. Check that all tabs are accessible
5. Verify data is loading (requires market hours for live data)

---

## Configuration Files

### 1. Update Constants (Optional)

Edit `/src/constants/AppConstants.ts` to customize:

```typescript
// API Configuration
export const API_CONFIG = {
  news: {
    apiKey: 'your-news-api-key-here', // Replace with actual News API key
  },
};

// Risk Management Defaults
export const RISK_MANAGEMENT = {
  default: {
    maxPositionSize: 10, // Adjust based on your risk tolerance
    stopLossPercentage: 2,
    takeProfitPercentage: 6,
    // ... other parameters
  },
};
```

### 2. App Configuration

Update `app.json` if needed:
```json
{
  "name": "AiTrader",
  "displayName": "Your App Name",
  "expo": {
    "name": "Your App Name",
    "slug": "your-app-slug"
  }
}
```

---

## Environment Variables

For production deployment, consider using environment variables for sensitive data:

### 1. Create `.env` file (optional)
```bash
# .env
NEWS_API_KEY=your-news-api-key
SENTRY_DSN=your-sentry-dsn
ANALYTICS_KEY=your-analytics-key
```

### 2. Install react-native-config
```bash
npm install react-native-config
# Follow library setup instructions
```

---

## Building for Production

### Android APK

1. Generate signing key:
```bash
cd android/app
keytool -genkey -v -keystore my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
```

2. Configure `android/gradle.properties`:
```
MYAPP_RELEASE_STORE_FILE=my-release-key.keystore
MYAPP_RELEASE_KEY_ALIAS=my-key-alias
MYAPP_RELEASE_STORE_PASSWORD=*****
MYAPP_RELEASE_KEY_PASSWORD=*****
```

3. Build APK:
```bash
cd android
./gradlew assembleRelease
```

### iOS IPA (macOS only)

1. Open `ios/AiTrader.xcworkspace` in Xcode
2. Select "Any iOS Device" as target
3. Go to Product → Archive
4. Follow Xcode's export flow

---

## Troubleshooting

### Common Issues

#### 1. Metro Bundler Issues
```bash
# Clear cache
npx react-native start --reset-cache

# Or
rm -rf node_modules
npm install
```

#### 2. Android Build Fails
```bash
# Clean build
cd android
./gradlew clean
cd ..
npm run android
```

#### 3. iOS Build Fails
```bash
cd ios
pod deintegrate
pod install
cd ..
npm run ios
```

#### 4. Dependencies Issues
```bash
# Reset everything
rm -rf node_modules package-lock.json
npm install

# For iOS
cd ios
rm -rf Pods Podfile.lock
pod install
cd ..
```

#### 5. API Connection Issues
- Verify internet connection
- Check Zerodha API credentials
- Ensure Kite Connect subscription is active
- Check API rate limits

#### 6. Android Emulator Performance
- Allocate more RAM to emulator (4GB+)
- Enable hardware acceleration
- Use ARM64 system images for better performance

### Getting Help

1. **React Native Issues**: [React Native Community](https://github.com/react-native-community)
2. **Zerodha API**: [Kite Connect Documentation](https://kite.trade/docs/connect/v3/)
3. **Android Issues**: [Android Developer Documentation](https://developer.android.com/docs)
4. **iOS Issues**: [iOS Developer Documentation](https://developer.apple.com/documentation/)

### Debug Mode

Enable debug mode for detailed logs:

1. Open Developer Menu:
   - Android: Shake device or `Cmd+M` in emulator
   - iOS: Shake device or `Cmd+D` in simulator

2. Select "Debug JS Remotely"
3. Open Chrome DevTools for debugging

---

## Next Steps

After successful installation:

1. **Read the User Guide**: `docs/USER_GUIDE.md`
2. **Configure Risk Management**: Set up your risk parameters in Settings
3. **Test with Paper Trading**: Practice before live trading
4. **Join Community**: Connect with other users for tips and strategies

---

**Important**: This app is for educational purposes. Always test thoroughly before using real money. Trading involves financial risk, and past performance doesn't guarantee future results.

For support: support@aitrader.example.com
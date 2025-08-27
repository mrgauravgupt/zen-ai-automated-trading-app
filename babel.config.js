module.exports = {
  presets: ['babel-preset-expo'],
  plugins: [
    'react-native-paper/babel',
    'react-native-reanimated/plugin', // required by react-native-reanimated
    [
      'module-resolver',
      {
        alias: {
          '@react-native-vector-icons/material-design-icons': '@expo/vector-icons/MaterialCommunityIcons',
        },
      },
    ],
  ],
};
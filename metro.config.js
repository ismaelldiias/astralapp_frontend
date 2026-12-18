const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);

// Adicione suas modificações aqui, por exemplo:
config.transformer.babelTransformerPath = require.resolve('react-native-svg-transformer');
config.resolver.assetExts = config.resolver.assetExts.filter(ext => ext !== 'svg');
config.resolver.sourceExts.push('svg');

module.exports = config;

// Metro configuration. The wasm asset extension lets expo-sqlite run in a
// browser (used for local visual testing; the product target is Android).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('wasm');

module.exports = config;

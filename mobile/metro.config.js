const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
if (process.platform === 'win32') config.maxWorkers = 2;
const defaults = config.resolver.blockList || [];
// Gradle replaces these directories while Metro is serving the development client.
config.resolver.blockList = [
  ...(Array.isArray(defaults) ? defaults : [defaults]),
  /[/\\]android[/\\](?:app[/\\])?(?:build|\.cxx|\.gradle)[/\\]/,
];

module.exports = config;

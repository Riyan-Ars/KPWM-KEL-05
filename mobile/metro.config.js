// Metro config: runs the FIREGUARD API gateway inside the Expo dev server,
// so a single `npx expo start` serves the app (web/Expo Go) AND /api/v1/*.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

let apiApp = null;
function getApiApp() {
  if (apiApp) return apiApp;
  try {
    require('tsx/cjs'); // allow requiring the backend's TypeScript sources
    const { createApp } = require(path.resolve(__dirname, '../backend/src/app'));
    apiApp = createApp();
  } catch (err) {
    console.warn('[FIREGUARD] Embedded API failed to start:', err && err.message);
    apiApp = (req, res) => {
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ success: false, error: { code: 'API_UNAVAILABLE' } }));
    };
  }
  return apiApp;
}

config.server = config.server || {};
const previousEnhance = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (metroMiddleware, server) => {
  const base = previousEnhance ? previousEnhance(metroMiddleware, server) : metroMiddleware;
  return (req, res, next) => {
    if (req.url && req.url.startsWith('/api/v1')) {
      return getApiApp()(req, res, next);
    }
    return base(req, res, next);
  };
};

module.exports = config;

const fs = require('fs')
const path = require('path')
const express = require('express')

// The built app (npm run build:host). Serving it from here gives the app and the
// API one address: with two, iPhones drop the sign-in cookie.
const APP_DIR = path.join(__dirname, '../../../dist')

function serveApp() {
  const router = express.Router()
  if (!fs.existsSync(path.join(APP_DIR, 'index.html'))) {
    console.warn('No built app found, so only the API is served. Run: npm run build:host')
    return router
  }
  router.use(express.static(APP_DIR, {
    setHeaders(res, file) {
      // These have a new name whenever they change
      if (file.startsWith(path.join(APP_DIR, 'assets'))) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    },
  }))
  // Any other page address is a screen in the app
  router.use((req, res, next) => {
    if (req.method !== 'GET' || /^\/api(\/|$)/.test(req.path) || path.extname(req.path) || !req.accepts('html')) return next()
    res.sendFile('index.html', { root: APP_DIR })
  })
  return router
}

module.exports = serveApp

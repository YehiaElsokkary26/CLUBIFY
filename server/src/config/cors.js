const { CLIENT_URL } = require('./env')

module.exports = {
  origin(origin, callback) {
    // Same-origin requests and tools like curl send no Origin header
    if (!origin || CLIENT_URL.includes(origin)) return callback(null, true)
    return callback(null, false)
  },
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization'],
}

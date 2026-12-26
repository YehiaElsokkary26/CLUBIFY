// Reads and checks the server's settings once, at startup.
// Missing required values stop the server with a clear message instead of a
// crash deep inside a request.
const REQUIRED = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'JWT_SECRET', 'JWT_REFRESH_SECRET']

const missing = REQUIRED.filter((k) => !process.env[k])
if (missing.length && process.env.NODE_ENV !== 'test') {
  console.error(
    `\nMissing server settings: ${missing.join(', ')}\n` +
      'Copy server/.env.example to server/.env and fill these in.\n' +
      'For the local database, see "Connect the database" in the README.\n'
  )
  process.exit(1)
}

if (process.env.NODE_ENV === 'production') {
  // Emailed links point here
  if (!process.env.CLIENT_URL) {
    console.error('CLIENT_URL must be set to the app’s public address in production.')
    process.exit(1)
  }
  for (const k of ['JWT_SECRET', 'JWT_REFRESH_SECRET']) {
    if ((process.env[k] || '').length < 32) {
      console.error(`${k} must be at least 32 characters in production.`)
      process.exit(1)
    }
  }
}

// Proxies in front of the server: hosts have at least one
const TRUST_PROXY = Number(process.env.TRUST_PROXY ?? (process.env.NODE_ENV === 'production' ? 1 : 0))
if (!Number.isInteger(TRUST_PROXY) || TRUST_PROXY < 0) {
  console.error('TRUST_PROXY must be a number, such as 1.')
  process.exit(1)
}

module.exports = {
  TRUST_PROXY,
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  // One origin, or several separated by commas
  CLIENT_URL: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean),
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  JWT_ACCESS_EXPIRY: process.env.JWT_ACCESS_EXPIRY || '15m',
  JWT_REFRESH_EXPIRY: process.env.JWT_REFRESH_EXPIRY || '7d',
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
}

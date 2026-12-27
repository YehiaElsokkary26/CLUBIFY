const express = require('express')
const helmet = require('helmet')
const morgan = require('morgan')
const cookieParser = require('cookie-parser')
const cors = require('cors')

const { NODE_ENV, TRUST_PROXY, SUPABASE_URL } = require('./src/config/env')
const corsOptions = require('./src/config/cors')
const serveApp = require('./src/middleware/serveApp')
const notFound = require('./src/middleware/notFound')
const errorHandler = require('./src/middleware/errorHandler')

const authRoutes = require('./src/routes/auth.routes')
const clubsRoutes = require('./src/routes/clubs.routes')
const volunteerRoutes = require('./src/routes/volunteer.routes')
const applicationsRoutes = require('./src/routes/applications.routes')
const notificationsRoutes = require('./src/routes/notifications.routes')
const usersRoutes = require('./src/routes/users.routes')
const adminRoutes = require('./src/routes/admin.routes')
const uploadRoutes = require('./src/routes/upload.routes')
const feedRoutes = require('./src/routes/feed.routes')
const bootstrapRoutes = require('./src/routes/bootstrap.routes')
const eventsRoutes = require('./src/routes/events.routes')
const sportsRoutes = require('./src/routes/sports.routes')

const app = express()

// How many proxies the host puts in front of the server. With this, req.ip is the
// visitor's address and not the proxy's.
app.set('trust proxy', TRUST_PROXY)

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      // Pictures come from Supabase Storage or from a link a club pasted in
      'img-src': ["'self'", 'data:', 'blob:', 'https:', ...(SUPABASE_URL ? [new URL(SUPABASE_URL).origin] : [])],
    },
  },
}))
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'))
app.use(cors(corsOptions))
app.use(cookieParser())
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true }))

app.get('/api/health', (req, res) => res.json({ success: true, data: { ok: true, yourAddress: req.ip } }))
app.use('/api/bootstrap', bootstrapRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/clubs', clubsRoutes)
app.use('/api/events', eventsRoutes)
app.use('/api/sports', sportsRoutes)
app.use('/api/volunteer', volunteerRoutes)
app.use('/api/applications', applicationsRoutes)
app.use('/api/notifications', notificationsRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/feed', feedRoutes)

if (NODE_ENV === 'production') app.use(serveApp())

app.use(notFound)
app.use(errorHandler)

module.exports = app

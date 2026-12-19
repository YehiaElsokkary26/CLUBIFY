const multer = require('multer')
const { sendError } = require('../utils/response')
const { NODE_ENV } = require('../config/env')

module.exports = function errorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return sendError(res, 'File too large. Maximum size is 5MB.', 413)
  }

  const status = err.status || err.statusCode || 500
  // Don't leak internal details of unexpected errors outside development
  const message = status >= 500 && NODE_ENV !== 'development' ? 'Internal server error' : err.message || 'Internal server error'
  if (status >= 500) console.error(err)

  const body = { success: false, message }
  if (NODE_ENV === 'development') body.stack = err.stack

  return res.status(status).json(body)
}

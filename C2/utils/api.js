function apiError(status, message) {
  return Object.assign(new Error(message), { status });
}

function requireId(value, field) {
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) {
    throw apiError(400, `${field} must be a valid MongoDB ID.`);
  }
  return value.toLowerCase();
}

function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.status && error.status < 500) {
    const message = error.type === 'entity.parse.failed' ? 'Invalid JSON.' : error.message;
    return res.status(error.status).json({ error: message });
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid request fields.' });
  }
  if (error.code === 11000) {
    return res.status(409).json({ error: 'A record with these details already exists.' });
  }
  console.error('API request failed:', error.name);
  return res.status(500).json({ error: 'An unexpected server error occurred.' });
}

module.exports = { apiError, requireId, handleError };

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'ITMonitor_SuperSecret_2026_ChangeInProd!';
const JWT_EXPIRES = '8h';

/**
 * Sign a JWT token
 */
function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

/**
 * Verify JWT token
 */
function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

/**
 * Express middleware — protect routes requiring auth
 */
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authorization token required' });
  }

  const token = authHeader.substring(7);
  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
}

/**
 * Standard API response helpers
 */
function apiSuccess(res, data, message = 'Success', statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  });
}

function apiError(res, message = 'Internal server error', statusCode = 500, details = null) {
  return res.status(statusCode).json({
    success: false,
    message,
    details: process.env.NODE_ENV === 'development' ? details : undefined,
    timestamp: new Date().toISOString(),
  });
}

module.exports = { signToken, verifyToken, requireAuth, apiSuccess, apiError };

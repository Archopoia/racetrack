const jwt = require('jsonwebtoken');

// We don't need cookieParser here unless you explicitly use it, but you can keep it imported if you wish.
const cookieParser = require('cookie-parser');

/**
 * A simple auth middleware that checks for a JWT in cookies.
 */
function authMiddleware(req, res, next) {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Optionally attach the decoded user to req for further usage
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' });
  }
}

module.exports = { authMiddleware };

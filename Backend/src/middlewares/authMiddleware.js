const jwt = require('jsonwebtoken');
const { UserRepository } = require('../repositories/dbRepository');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication token missing or invalid. Please login.' });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_farmers_marketplace_token_key_2026');
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ message: 'Session expired. Please re-authenticate.', code: 'TOKEN_EXPIRED' });
      }
      return res.status(401).json({ message: 'Invalid token signature. Unauthorized.' });
    }

    const user = await UserRepository.findById(decoded.id);
    if (!user) {
      return res.status(404).json({ message: 'User profile associated with this session no longer exists.' });
    }

    // CHECK BLOCKED / DEACTIVATED STATES
    if (user.status === 'BLOCKED') {
      return res.status(403).json({ message: 'Your account has been suspended by platform admins. Contact support.' });
    }
    if (user.status === 'DEACTIVATED') {
      return res.status(403).json({ message: 'This account has been deactivated. Please sign up or contact helpdesk to reactive.' });
    }

    // Attach credentials
    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error.message);
    res.status(500).json({ message: 'Internal server error processing session auth.' });
  }
};

const roleMiddleware = (allowedRoles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    const hasRole = allowedRoles.includes(req.user.role);
    if (!hasRole) {
      return res.status(403).json({ 
        message: `Access denied. Authorized roles: ${allowedRoles.join(', ')}. Your role: ${req.user.role}.` 
      });
    }

    next();
  };
};

module.exports = {
  authMiddleware,
  roleMiddleware
};

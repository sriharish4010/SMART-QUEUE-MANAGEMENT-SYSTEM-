const jwt = require('jsonwebtoken');

const generateToken = (userId, role) => {
  return jwt.sign({ userId, role }, process.env.JWT_SECRET, {
    expiresIn: '7d'
  });
};

const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

const authorizeRole = (...roles) => {
  return (req, res, next) => {
    console.log('🔍 Admin verification - User object:', req.user);
    console.log('🔍 Admin verification - User role:', req.user?.role);
    console.log('🔍 Admin verification - Required roles:', roles);
    
    if (!req.user || !req.user.role) {
      console.log('❌ Admin verification failed - No role found in token');
      return res.status(403).json({ 
        success: false,
        message: 'Access denied - No role information found. Please log out and log in again.' 
      });
    }
    
    if (!roles.includes(req.user.role)) {
      console.log('❌ Admin verification failed - Role mismatch');
      return res.status(403).json({ 
        success: false,
        message: `Access denied - Required role: ${roles.join(' or ')}, Your role: ${req.user.role}` 
      });
    }
    
    console.log('✅ Admin verification passed');
    next();
  };
};

module.exports = { generateToken, verifyToken, authorizeRole };

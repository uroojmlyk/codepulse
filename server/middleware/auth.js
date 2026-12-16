import jwt from 'jsonwebtoken';
import { store } from '../config/store.js';

const getJwtSecret = () => process.env.JWT_SECRET || 'codepulse_jwt_secret_dev_2026_change_me';

export const signToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role }, getJwtSecret(), { expiresIn: '7d' });
};

export const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorized: missing token' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await store.findById('users', decoded.id);
    if (!user || user.status === 'inactive') {
      return res.status(401).json({ message: 'Account not found or inactive' });
    }
    const { password, ...safeUser } = user;
    req.user = safeUser;
    next();
  } catch {
    return res.status(401).json({ message: 'Not authorized: invalid token' });
  }
};

export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied: requires role [${roles.join(', ')}]`,
      });
    }
    next();
  };
};

import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'med-easy-secret-key-123456';

export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Acceso denegado. Inicie sesión para continuar.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.usuario = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Sesión inválida o expirada. Por favor inicie sesión de nuevo.' });
  }
}

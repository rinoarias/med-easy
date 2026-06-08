import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'med-easy-secret-key-123456';

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Nombre de usuario y contraseña son requeridos.' });
  }

  try {
    const result = await pool.query('SELECT * FROM usuarios WHERE username = $1', [username.trim().toLowerCase()]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    const usuario = result.rows[0];
    const passwordCorrect = await bcrypt.compare(password, usuario.password_hash);

    if (!passwordCorrect) {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    // Firmar Token JWT
    const token = jwt.sign(
      { 
        id_usuario: usuario.id_usuario, 
        username: usuario.username, 
        rol: usuario.rol 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.json({
      token,
      usuario: {
        id_usuario: usuario.id_usuario,
        username: usuario.username,
        rol: usuario.rol
      }
    });
  } catch (error) {
    console.error('Error durante el login:', error);
    return res.status(500).json({ error: 'Error del servidor en el proceso de autenticación.' });
  }
});

// GET /api/auth/me - Obtener información del usuario actual
router.get('/me', authenticateToken, (req, res) => {
  return res.json({ usuario: req.usuario });
});

export default router;

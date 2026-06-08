import express from 'express';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/medicos - Obtener todos los médicos registrados
router.get('/', authenticateToken, async (req, res) => {
  try {
    const sql = 'SELECT id_medico, nombre, apellido, especialidad FROM medicos ORDER BY apellido ASC, nombre ASC';
    const result = await pool.query(sql);
    return res.json(result.rows);
  } catch (error) {
    console.error('Error al obtener médicos:', error);
    return res.status(500).json({ error: 'Error al obtener la lista de médicos.' });
  }
});

export default router;

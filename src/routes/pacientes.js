import express from 'express';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/pacientes - Obtener todos los pacientes (con opción de búsqueda)
router.get('/', authenticateToken, async (req, res) => {
  const { query } = req.query;
  try {
    let sql = 'SELECT * FROM pacientes ORDER BY apellido ASC, nombre ASC';
    let params = [];

    if (query) {
      sql = `SELECT * FROM pacientes 
             WHERE cedula ILIKE $1 
                OR nombre ILIKE $1 
                OR apellido ILIKE $1 
             ORDER BY apellido ASC, nombre ASC`;
      params = [`%${query}%`];
    }

    const result = await pool.query(sql, params);
    return res.json(result.rows);
  } catch (error) {
    console.error('Error al obtener pacientes:', error);
    return res.status(500).json({ error: 'Error al obtener el listado de pacientes.' });
  }
});

// POST /api/pacientes - Registrar un nuevo paciente
router.post('/', authenticateToken, async (req, res) => {
  const { cedula, nombre, apellido, telefono, email } = req.body;

  // Validaciones básicas
  if (!cedula || !nombre || !apellido) {
    return res.status(400).json({ error: 'Cédula, nombre y apellido son campos requeridos.' });
  }

  try {
    // Validar si la cédula ya existe
    const duplicado = await pool.query('SELECT id_paciente FROM pacientes WHERE cedula = $1', [cedula.trim()]);
    if (duplicado.rows.length > 0) {
      return res.status(400).json({ error: 'Ya existe un paciente registrado con esa cédula.' });
    }

    const sql = `
      INSERT INTO pacientes (cedula, nombre, apellido, telefono, email)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`;
    const values = [
      cedula.trim(),
      nombre.trim(),
      apellido.trim(),
      telefono ? telefono.trim() : null,
      email ? email.trim() : null
    ];

    const result = await pool.query(sql, values);
    return res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error al crear paciente:', error);
    return res.status(500).json({ error: 'Error al intentar registrar el paciente.' });
  }
});

export default router;

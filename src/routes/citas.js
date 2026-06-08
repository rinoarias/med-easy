import express from 'express';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/citas/metrics - Obtener métricas generales para el dashboard
router.get('/metrics', authenticateToken, async (req, res) => {
  try {
    const pacientesRes = await pool.query('SELECT COUNT(*) AS total FROM pacientes');
    const citasPendientesHoyRes = await pool.query(
      "SELECT COUNT(*) AS total FROM citas WHERE fecha_cita = CURRENT_DATE AND estado = 'Pendiente'"
    );
    const citasPendientesRes = await pool.query(
      "SELECT COUNT(*) AS total FROM citas WHERE estado = 'Pendiente'"
    );
    const citasCompletadasRes = await pool.query(
      "SELECT COUNT(*) AS total FROM citas WHERE estado = 'Completada'"
    );

    return res.json({
      totalPacientes: parseInt(pacientesRes.rows[0].total, 10),
      citasPendientesHoy: parseInt(citasPendientesHoyRes.rows[0].total, 10),
      citasPendientes: parseInt(citasPendientesRes.rows[0].total, 10),
      citasCompletadas: parseInt(citasCompletadasRes.rows[0].total, 10)
    });
  } catch (error) {
    console.error('Error al obtener métricas:', error);
    return res.status(500).json({ error: 'Error al calcular métricas del dashboard.' });
  }
});

// GET /api/citas - Listar todas las citas con detalles de paciente y médico
router.get('/', authenticateToken, async (req, res) => {
  try {
    const sql = `
      SELECT 
        c.id_cita, 
        TO_CHAR(c.fecha_cita, 'YYYY-MM-DD') AS fecha_cita, 
        c.hora_cita::text AS hora_cita, 
        c.estado, 
        c.motivo_consulta,
        p.id_paciente,
        p.cedula AS paciente_cedula,
        p.nombre AS paciente_nombre, 
        p.apellido AS paciente_apellido,
        p.telefono AS paciente_telefono,
        p.email AS paciente_email,
        m.id_medico,
        m.nombre AS medico_nombre, 
        m.apellido AS medico_apellido, 
        m.especialidad AS medico_especialidad
      FROM citas c
      JOIN pacientes p ON c.id_paciente = p.id_paciente
      JOIN medicos m ON c.id_medico = m.id_medico
      ORDER BY c.fecha_cita ASC, c.hora_cita ASC`;
    
    const result = await pool.query(sql);
    return res.json(result.rows);
  } catch (error) {
    console.error('Error al obtener citas:', error);
    return res.status(500).json({ error: 'Error al obtener la lista de citas.' });
  }
});

// POST /api/citas - Agendar una nueva cita médica
router.post('/', authenticateToken, async (req, res) => {
  const { id_paciente, id_medico, fecha_cita, hora_cita, motivo_consulta } = req.body;

  if (!id_paciente || !id_medico || !fecha_cita || !hora_cita) {
    return res.status(400).json({ error: 'Paciente, médico, fecha y hora son requeridos.' });
  }

  try {
    // Verificar que el paciente exista
    const pacienteCheck = await pool.query('SELECT id_paciente FROM pacientes WHERE id_paciente = $1', [id_paciente]);
    if (pacienteCheck.rows.length === 0) {
      return res.status(404).json({ error: 'El paciente seleccionado no existe.' });
    }

    // Verificar que el médico exista
    const medicoCheck = await pool.query('SELECT id_medico FROM medicos WHERE id_medico = $1', [id_medico]);
    if (medicoCheck.rows.length === 0) {
      return res.status(404).json({ error: 'El médico seleccionado no existe.' });
    }

    const sql = `
      INSERT INTO citas (id_paciente, id_medico, fecha_cita, hora_cita, estado, motivo_consulta)
      VALUES ($1, $2, $3, $4, 'Pendiente', $5)
      RETURNING *`;
    const values = [id_paciente, id_medico, fecha_cita, hora_cita, motivo_consulta ? motivo_consulta.trim() : null];
    
    const result = await pool.query(sql, values);
    return res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error al agendar cita:', error);
    return res.status(500).json({ error: 'Error al intentar registrar la cita médica.' });
  }
});

// PATCH /api/citas/:id - Cambiar el estado de una cita (Completada, Cancelada, Pendiente)
router.patch('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { estado } = req.body;

  if (!estado) {
    return res.status(400).json({ error: 'El estado es requerido.' });
  }

  const estadosValidos = ['Pendiente', 'Completada', 'Cancelada'];
  if (!estadosValidos.includes(estado)) {
    return res.status(400).json({ error: 'El estado proporcionado no es válido.' });
  }

  try {
    const sql = 'UPDATE citas SET estado = $1 WHERE id_cita = $2 RETURNING *';
    const result = await pool.query(sql, [estado, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'La cita médica especificada no existe.' });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error('Error al actualizar estado de la cita:', error);
    return res.status(500).json({ error: 'Error al intentar actualizar el estado de la cita.' });
  }
});

export default router;

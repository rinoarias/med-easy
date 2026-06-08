import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Importar rutas
import authRouter from './src/routes/auth.js';
import pacientesRouter from './src/routes/pacientes.js';
import citasRouter from './src/routes/citas.js';
import medicosRouter from './src/routes/medicos.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Resolver __dirname para ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middlewares
app.use(express.json());

// Servir archivos estáticos del frontend
app.use(express.static(path.join(__dirname, 'public')));

// Rutas de la API
app.use('/api/auth', authRouter);
app.use('/api/pacientes', pacientesRouter);
app.use('/api/citas', citasRouter);
app.use('/api/medicos', medicosRouter);

// Manejo básico de errores global
app.use((err, req, res, next) => {
  console.error('Error no controlado:', err.stack);
  res.status(500).json({ error: 'Ocurrió un error inesperado en el servidor.' });
});

// Levantar el servidor
app.listen(PORT, () => {
  console.log(`===================================================`);
  console.log(` Servidor de Med-Easy (MVP) activo y escuchando `);
  console.log(` Puerto: ${PORT}                                   `);
  console.log(` Entorno: ${process.env.NODE_ENV || 'development'}  `);
  console.log(`===================================================`);
});

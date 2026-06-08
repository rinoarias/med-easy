-- Esquema de Base de Datos para Med-Easy (PostgreSQL)

-- Eliminar tablas si existen (para reinicio limpio si es necesario)
DROP TABLE IF EXISTS citas CASCADE;
DROP TABLE IF EXISTS medicos CASCADE;
DROP TABLE IF EXISTS pacientes CASCADE;
DROP TABLE IF EXISTS usuarios CASCADE;

-- 1. Tabla de Usuarios
CREATE TABLE usuarios (
    id_usuario SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(20) CHECK (rol IN ('Administrador', 'Medico')) NOT NULL
);

-- 2. Tabla de Pacientes
CREATE TABLE pacientes (
    id_paciente SERIAL PRIMARY KEY,
    cedula VARCHAR(20) UNIQUE NOT NULL,
    nombre VARCHAR(50) NOT NULL,
    apellido VARCHAR(50) NOT NULL,
    telefono VARCHAR(20),
    email VARCHAR(100)
);

-- 3. Tabla de Medicos
CREATE TABLE medicos (
    id_medico SERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL,
    apellido VARCHAR(50) NOT NULL,
    especialidad VARCHAR(100) NOT NULL,
    id_usuario INTEGER UNIQUE REFERENCES usuarios(id_usuario) ON DELETE SET NULL
);

-- 4. Tabla de Citas
CREATE TABLE citas (
    id_cita SERIAL PRIMARY KEY,
    id_paciente INTEGER REFERENCES pacientes(id_paciente) ON DELETE CASCADE NOT NULL,
    id_medico INTEGER REFERENCES medicos(id_medico) ON DELETE CASCADE NOT NULL,
    fecha_cita DATE NOT NULL,
    hora_cita TIME NOT NULL,
    estado VARCHAR(20) DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente', 'Completada', 'Cancelada')) NOT NULL,
    motivo_consulta TEXT
);

-- Insertar Datos de Semilla (Seed Data)
-- Contraseñas hasheadas con bcrypt para 'admin123' y 'doctor123' respectivamente
INSERT INTO usuarios (username, password_hash, rol) VALUES 
('admin', '$2a$10$IY1wNcp2SJPVnrYBi.oy/.R5x.CoyoS8qphYC4mCvYHL2J0HUPAEW', 'Administrador'),
('doctor', '$2a$10$q5Bqmy/JIz/89mq4FFBnveNxVzgp/MV/G1DxnUJYupgMiCYRheLHu', 'Medico');

-- Insertar el Médico correspondiente ligado al usuario 'doctor'
INSERT INTO medicos (nombre, apellido, especialidad, id_usuario) VALUES
('Carlos', 'Pérez', 'Medicina General', 2);

-- Insertar un paciente de prueba
INSERT INTO pacientes (cedula, nombre, apellido, telefono, email) VALUES
('12345678', 'Juan', 'Pinto', '0999999999', 'juan.pinto@example.com');

-- Insertar una cita de prueba
INSERT INTO citas (id_paciente, id_medico, fecha_cita, hora_cita, estado, motivo_consulta) VALUES
(1, 1, CURRENT_DATE + INTERVAL '1 day', '10:00:00', 'Pendiente', 'Chequeo rutinario de presión arterial.');

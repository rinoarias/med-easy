import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Certificado CA de Aiven provisto por variables de entorno
const AIVEN_CA = process.env.AIVEN_CA_CERT ? process.env.AIVEN_CA_CERT.replace(/\\n/g, '\n') : '';

const connectionString = process.env.DATABASE_URL;
let cleanConnectionString = connectionString;

// Limpiar el parámetro de consulta ?sslmode= de la cadena de conexión
// para evitar que pg-connection-string lo interprete como ssl: {} y sobrescriba nuestra configuración
if (connectionString) {
  try {
    const urlObj = new URL(connectionString);
    urlObj.searchParams.delete('sslmode');
    cleanConnectionString = urlObj.toString();
  } catch (e) {
    console.error("Error al formatear DATABASE_URL:", e.message);
  }
}

// Configurar comportamiento SSL condicionalmente
let sslConfig = false;

if (cleanConnectionString && cleanConnectionString.includes('aivencloud.com')) {
  sslConfig = {
    rejectUnauthorized: true,
    ca: AIVEN_CA
  };
} else if (process.env.NODE_ENV === 'production' || 
           (cleanConnectionString && (
             cleanConnectionString.includes('render.com') ||
             cleanConnectionString.includes('supabase') ||
             cleanConnectionString.includes('neon.tech')
           ))) {
  sslConfig = { rejectUnauthorized: false };
}

const pool = new Pool({
  connectionString: cleanConnectionString,
  ssl: sslConfig
});

pool.on('connect', () => {
  console.log('Pool de conexión a PostgreSQL inicializado con éxito.');
});

pool.on('error', (err) => {
  console.error('Error inesperado en el pool de base de datos:', err);
});

export default pool;


import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: 5432,
});

export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS contas (
      id SERIAL PRIMARY KEY,
      titular VARCHAR(100) NOT NULL,
      cpf VARCHAR(11) UNIQUE NOT NULL,
      saldo NUMERIC(10, 2) DEFAULT 0.00,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS transacoes (
      id SERIAL PRIMARY KEY,
      conta_id INTEGER REFERENCES contas(id),
      tipo VARCHAR(20) NOT NULL,
      valor NUMERIC(10, 2) NOT NULL,
      descricao TEXT,
      realizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

export default pool;

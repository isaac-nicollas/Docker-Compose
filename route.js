import pool, { initDb } from '@/lib/db';

export async function GET() {
  try {
    await initDb();
    const result = await pool.query(
      'SELECT id, titular, cpf, saldo, criado_em FROM contas ORDER BY criado_em DESC'
    );
    return Response.json({ contas: result.rows });
  } catch (err) {
    return Response.json({ erro: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await initDb();
    const { titular, cpf, saldoInicial = 0 } = await request.json();

    if (!titular || !cpf) {
      return Response.json({ erro: 'Titular e CPF são obrigatórios.' }, { status: 400 });
    }

    const result = await pool.query(
      'INSERT INTO contas (titular, cpf, saldo) VALUES ($1, $2, $3) RETURNING *',
      [titular, cpf.replace(/\D/g, ''), Number(saldoInicial)]
    );

    return Response.json({ conta: result.rows[0] }, { status: 201 });
  } catch (err) {
    if (err.code === '23505') {
      return Response.json({ erro: 'CPF já cadastrado.' }, { status: 409 });
    }
    return Response.json({ erro: err.message }, { status: 500 });
  }
}

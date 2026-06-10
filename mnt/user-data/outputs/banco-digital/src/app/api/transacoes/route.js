import pool, { initDb } from '@/lib/db';

export async function GET(request) {
  try {
    await initDb();
    const { searchParams } = new URL(request.url);
    const contaId = searchParams.get('conta_id');

    let query = `
      SELECT t.*, c.titular FROM transacoes t
      JOIN contas c ON t.conta_id = c.id
    `;
    const params = [];

    if (contaId) {
      query += ' WHERE t.conta_id = $1';
      params.push(contaId);
    }

    query += ' ORDER BY t.realizado_em DESC LIMIT 50';

    const result = await pool.query(query, params);
    return Response.json({ transacoes: result.rows });
  } catch (err) {
    return Response.json({ erro: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  const client = await pool.connect();
  try {
    await initDb();
    const { conta_id, tipo, valor, descricao, conta_destino_id } = await request.json();

    if (!conta_id || !tipo || !valor) {
      return Response.json({ erro: 'Dados incompletos.' }, { status: 400 });
    }
    if (Number(valor) <= 0) {
      return Response.json({ erro: 'O valor deve ser positivo.' }, { status: 400 });
    }

    await client.query('BEGIN');

    const contaResult = await client.query(
      'SELECT * FROM contas WHERE id = $1 FOR UPDATE',
      [conta_id]
    );

    if (contaResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return Response.json({ erro: 'Conta não encontrada.' }, { status: 404 });
    }

    const conta = contaResult.rows[0];

    if (tipo === 'deposito') {
      await client.query('UPDATE contas SET saldo = saldo + $1 WHERE id = $2', [valor, conta_id]);
      await client.query(
        'INSERT INTO transacoes (conta_id, tipo, valor, descricao) VALUES ($1, $2, $3, $4)',
        [conta_id, 'deposito', valor, descricao || 'Depósito']
      );

    } else if (tipo === 'saque') {
      if (Number(conta.saldo) < Number(valor)) {
        await client.query('ROLLBACK');
        return Response.json({ erro: 'Saldo insuficiente.' }, { status: 400 });
      }
      await client.query('UPDATE contas SET saldo = saldo - $1 WHERE id = $2', [valor, conta_id]);
      await client.query(
        'INSERT INTO transacoes (conta_id, tipo, valor, descricao) VALUES ($1, $2, $3, $4)',
        [conta_id, 'saque', valor, descricao || 'Saque']
      );

    } else if (tipo === 'transferencia') {
      if (!conta_destino_id) {
        await client.query('ROLLBACK');
        return Response.json({ erro: 'Conta destino obrigatória para transferência.' }, { status: 400 });
      }
      if (Number(conta.saldo) < Number(valor)) {
        await client.query('ROLLBACK');
        return Response.json({ erro: 'Saldo insuficiente.' }, { status: 400 });
      }
      const destResult = await client.query(
        'SELECT * FROM contas WHERE id = $1 FOR UPDATE',
        [conta_destino_id]
      );
      if (destResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return Response.json({ erro: 'Conta destino não encontrada.' }, { status: 404 });
      }

      await client.query('UPDATE contas SET saldo = saldo - $1 WHERE id = $2', [valor, conta_id]);
      await client.query('UPDATE contas SET saldo = saldo + $1 WHERE id = $2', [valor, conta_destino_id]);
      await client.query(
        'INSERT INTO transacoes (conta_id, tipo, valor, descricao) VALUES ($1, $2, $3, $4)',
        [conta_id, 'transferencia_saida', valor, `Transferência para conta #${conta_destino_id}`]
      );
      await client.query(
        'INSERT INTO transacoes (conta_id, tipo, valor, descricao) VALUES ($1, $2, $3, $4)',
        [conta_destino_id, 'transferencia_entrada', valor, `Transferência recebida da conta #${conta_id}`]
      );

    } else {
      await client.query('ROLLBACK');
      return Response.json({ erro: 'Tipo inválido. Use: deposito, saque ou transferencia.' }, { status: 400 });
    }

    await client.query('COMMIT');

    const atualizada = await pool.query('SELECT * FROM contas WHERE id = $1', [conta_id]);
    return Response.json({ sucesso: true, conta: atualizada.rows[0] }, { status: 200 });

  } catch (err) {
    await client.query('ROLLBACK');
    return Response.json({ erro: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}

'use client';
import { useState, useEffect } from 'react';

const fmt = (v) =>
  Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const fmtData = (d) =>
  new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

const tipoLabel = {
  deposito: { label: 'Depósito', cor: '#22c55e', sinal: '+' },
  saque: { label: 'Saque', cor: '#ef4444', sinal: '-' },
  transferencia_saida: { label: 'Transferência Enviada', cor: '#f97316', sinal: '-' },
  transferencia_entrada: { label: 'Transferência Recebida', cor: '#3b82f6', sinal: '+' },
};

export default function Home() {
  const [contas, setContas] = useState([]);
  const [transacoes, setTransacoes] = useState([]);
  const [contaSelecionada, setContaSelecionada] = useState(null);
  const [aba, setAba] = useState('dashboard');
  const [msg, setMsg] = useState({ texto: '', tipo: '' });
  const [loading, setLoading] = useState(false);

  const [formConta, setFormConta] = useState({ titular: '', cpf: '', saldoInicial: '' });
  const [formTransacao, setFormTransacao] = useState({
    tipo: 'deposito', valor: '', descricao: '', conta_destino_id: ''
  });

  const notif = (texto, tipo = 'ok') => {
    setMsg({ texto, tipo });
    setTimeout(() => setMsg({ texto: '', tipo: '' }), 4000);
  };

  const carregarContas = async () => {
    const r = await fetch('/api/contas');
    const d = await r.json();
    setContas(d.contas || []);
  };

  const carregarTransacoes = async (id) => {
    const url = id ? `/api/transacoes?conta_id=${id}` : '/api/transacoes';
    const r = await fetch(url);
    const d = await r.json();
    setTransacoes(d.transacoes || []);
  };

  useEffect(() => { carregarContas(); carregarTransacoes(); }, []);

  const selecionarConta = (c) => {
    setContaSelecionada(c);
    carregarTransacoes(c.id);
    setAba('operacoes');
  };

  const criarConta = async (e) => {
    e.preventDefault();
    setLoading(true);
    const r = await fetch('/api/contas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formConta),
    });
    const d = await r.json();
    setLoading(false);
    if (r.ok) {
      notif(`Conta criada para ${d.conta.titular}!`);
      setFormConta({ titular: '', cpf: '', saldoInicial: '' });
      carregarContas();
      setAba('dashboard');
    } else {
      notif(d.erro, 'erro');
    }
  };

  const realizarTransacao = async (e) => {
    e.preventDefault();
    if (!contaSelecionada) return notif('Selecione uma conta.', 'erro');
    setLoading(true);
    const r = await fetch('/api/transacoes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conta_id: contaSelecionada.id, ...formTransacao }),
    });
    const d = await r.json();
    setLoading(false);
    if (r.ok) {
      notif('Operação realizada com sucesso!');
      setFormTransacao({ tipo: 'deposito', valor: '', descricao: '', conta_destino_id: '' });
      const contaAtualizada = d.conta;
      setContaSelecionada(contaAtualizada);
      setContas(prev => prev.map(c => c.id === contaAtualizada.id ? contaAtualizada : c));
      carregarTransacoes(contaSelecionada.id);
    } else {
      notif(d.erro, 'erro');
    }
  };

  const totalSaldos = contas.reduce((acc, c) => acc + Number(c.saldo), 0);

  return (
    <div style={{ minHeight: '100vh', background: '#0f172a', color: '#f1f5f9', fontFamily: "'Segoe UI', sans-serif" }}>
      {/* Header */}
      <header style={{ background: '#1e293b', borderBottom: '1px solid #334155', padding: '0 2rem' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>💳</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: '-0.5px' }}>BancoDigital</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Sistema Bancário com Docker</div>
            </div>
          </div>
          <nav style={{ display: 'flex', gap: 4 }}>
            {[['dashboard','🏠 Contas'],['nova-conta','➕ Nova Conta'],['extrato','📋 Extrato Geral']].map(([id, label]) => (
              <button key={id} onClick={() => setAba(id)} style={{
                padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500,
                background: aba === id ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)' : 'transparent',
                color: aba === id ? '#fff' : '#94a3b8', transition: 'all 0.2s'
              }}>{label}</button>
            ))}
          </nav>
        </div>
      </header>

      {/* Notificação */}
      {msg.texto && (
        <div style={{
          position: 'fixed', top: 80, right: 24, zIndex: 999, padding: '12px 20px',
          borderRadius: 10, fontWeight: 600, fontSize: 14, maxWidth: 360,
          background: msg.tipo === 'erro' ? '#ef4444' : '#22c55e', color: '#fff',
          boxShadow: '0 8px 24px rgba(0,0,0,0.4)'
        }}>{msg.texto}</div>
      )}

      <main style={{ maxWidth: 1100, margin: '0 auto', padding: '2rem' }}>

        {/* DASHBOARD */}
        {aba === 'dashboard' && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
              {[
                { label: 'Total de Contas', valor: contas.length, icon: '👥', cor: '#3b82f6' },
                { label: 'Saldo Total no Banco', valor: fmt(totalSaldos), icon: '💰', cor: '#22c55e' },
                { label: 'Transações Registradas', valor: transacoes.length, icon: '🔄', cor: '#8b5cf6' },
              ].map((card, i) => (
                <div key={i} style={{ background: '#1e293b', borderRadius: 12, padding: '20px 24px', border: '1px solid #334155' }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>{card.icon}</div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: card.cor }}>{card.valor}</div>
                  <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>{card.label}</div>
                </div>
              ))}
            </div>

            <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16, color: '#e2e8f0' }}>Contas Cadastradas</h2>
            {contas.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 0', color: '#475569' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>🏦</div>
                <p>Nenhuma conta cadastrada ainda.</p>
                <button onClick={() => setAba('nova-conta')} style={{ marginTop: 12, padding: '10px 24px', borderRadius: 8, border: 'none', background: '#3b82f6', color: '#fff', cursor: 'pointer', fontWeight: 600 }}>Criar primeira conta</button>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {contas.map(c => (
                  <div key={c.id} onClick={() => selecionarConta(c)} style={{
                    background: '#1e293b', border: '1px solid #334155', borderRadius: 12, padding: '16px 20px',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    cursor: 'pointer', transition: 'border-color 0.2s',
                  }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = '#3b82f6'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = '#334155'}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{ width: 42, height: 42, borderRadius: 10, background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 18 }}>
                        {c.titular[0].toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 15 }}>{c.titular}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>CPF: {c.cpf} · Conta #{c.id} · desde {fmtData(c.criado_em)}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, fontSize: 18, color: Number(c.saldo) >= 0 ? '#22c55e' : '#ef4444' }}>{fmt(c.saldo)}</div>
                      <div style={{ fontSize: 11, color: '#475569' }}>clique para operar</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* NOVA CONTA */}
        {aba === 'nova-conta' && (
          <div style={{ maxWidth: 480, margin: '0 auto' }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 24 }}>➕ Abrir Nova Conta</h2>
            <form onSubmit={criarConta} style={{ background: '#1e293b', borderRadius: 16, padding: 28, border: '1px solid #334155', display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[
                { label: 'Nome do Titular', key: 'titular', type: 'text', placeholder: 'Ex: João da Silva' },
                { label: 'CPF (somente números)', key: 'cpf', type: 'text', placeholder: '00000000000' },
                { label: 'Saldo Inicial (R$)', key: 'saldoInicial', type: 'number', placeholder: '0.00' },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ display: 'block', fontSize: 13, color: '#94a3b8', marginBottom: 6 }}>{f.label}</label>
                  <input
                    type={f.type} placeholder={f.placeholder} required={f.key !== 'saldoInicial'}
                    value={formConta[f.key]}
                    onChange={e => setFormConta({ ...formConta, [f.key]: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', fontSize: 14, boxSizing: 'border-box' }}
                  />
                </div>
              ))}
              <button type="submit" disabled={loading} style={{ padding: '12px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer', marginTop: 4 }}>
                {loading ? 'Criando...' : 'Criar Conta'}
              </button>
            </form>
          </div>
        )}

        {/* OPERAÇÕES */}
        {aba === 'operacoes' && contaSelecionada && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            <div>
              {/* Card da conta */}
              <div style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d1b69)', borderRadius: 16, padding: 24, marginBottom: 20, border: '1px solid #334155' }}>
                <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4 }}>Conta #{contaSelecionada.id}</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{contaSelecionada.titular}</div>
                <div style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0 16px' }}>CPF: {contaSelecionada.cpf}</div>
                <div style={{ fontSize: 13, color: '#94a3b8' }}>Saldo disponível</div>
                <div style={{ fontSize: 32, fontWeight: 800, color: '#22c55e' }}>{fmt(contaSelecionada.saldo)}</div>
              </div>

              {/* Formulário de transação */}
              <form onSubmit={realizarTransacao} style={{ background: '#1e293b', borderRadius: 16, padding: 24, border: '1px solid #334155', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Realizar Operação</h3>
                <div>
                  <label style={{ fontSize: 13, color: '#94a3b8', display: 'block', marginBottom: 6 }}>Tipo</label>
                  <select value={formTransacao.tipo} onChange={e => setFormTransacao({ ...formTransacao, tipo: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', fontSize: 14 }}>
                    <option value="deposito">💚 Depósito</option>
                    <option value="saque">🔴 Saque</option>
                    <option value="transferencia">🔵 Transferência</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 13, color: '#94a3b8', display: 'block', marginBottom: 6 }}>Valor (R$)</label>
                  <input type="number" min="0.01" step="0.01" placeholder="0,00" required
                    value={formTransacao.valor}
                    onChange={e => setFormTransacao({ ...formTransacao, valor: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', fontSize: 14, boxSizing: 'border-box' }}
                  />
                </div>
                {formTransacao.tipo === 'transferencia' && (
                  <div>
                    <label style={{ fontSize: 13, color: '#94a3b8', display: 'block', marginBottom: 6 }}>Conta Destino</label>
                    <select value={formTransacao.conta_destino_id} onChange={e => setFormTransacao({ ...formTransacao, conta_destino_id: e.target.value })}
                      style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', fontSize: 14 }}>
                      <option value="">Selecione...</option>
                      {contas.filter(c => c.id !== contaSelecionada.id).map(c => (
                        <option key={c.id} value={c.id}>#{c.id} — {c.titular}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label style={{ fontSize: 13, color: '#94a3b8', display: 'block', marginBottom: 6 }}>Descrição (opcional)</label>
                  <input type="text" placeholder="Ex: Pagamento aluguel"
                    value={formTransacao.descricao}
                    onChange={e => setFormTransacao({ ...formTransacao, descricao: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', fontSize: 14, boxSizing: 'border-box' }}
                  />
                </div>
                <button type="submit" disabled={loading} style={{ padding: '12px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #22c55e, #16a34a)', color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>
                  {loading ? 'Processando...' : 'Confirmar Operação'}
                </button>
              </form>
            </div>

            {/* Extrato da conta */}
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>📋 Extrato — {contaSelecionada.titular}</h3>
              {transacoes.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: '#475569' }}>Nenhuma transação ainda.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 520, overflowY: 'auto' }}>
                  {transacoes.map(t => {
                    const info = tipoLabel[t.tipo] || { label: t.tipo, cor: '#94a3b8', sinal: '' };
                    return (
                      <div key={t.id} style={{ background: '#1e293b', borderRadius: 10, padding: '12px 16px', border: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: info.cor }}>{info.label}</div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>{t.descricao}</div>
                          <div style={{ fontSize: 11, color: '#475569' }}>{fmtData(t.realizado_em)}</div>
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: info.cor }}>
                          {info.sinal}{fmt(t.valor)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* EXTRATO GERAL */}
        {aba === 'extrato' && (
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 20 }}>📋 Extrato Geral — Todas as Transações</h2>
            {transacoes.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 0', color: '#475569' }}>Nenhuma transação registrada.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {transacoes.map(t => {
                  const info = tipoLabel[t.tipo] || { label: t.tipo, cor: '#94a3b8', sinal: '' };
                  return (
                    <div key={t.id} style={{ background: '#1e293b', borderRadius: 10, padding: '12px 20px', border: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                        <div style={{ width: 36, height: 36, borderRadius: 8, background: info.cor + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>
                          {t.tipo === 'deposito' ? '💚' : t.tipo === 'saque' ? '🔴' : '🔵'}
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{t.titular} — <span style={{ color: info.cor }}>{info.label}</span></div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>{t.descricao} · {fmtData(t.realizado_em)}</div>
                        </div>
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: info.cor }}>{info.sinal}{fmt(t.valor)}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Estado vazio operações */}
        {aba === 'operacoes' && !contaSelecionada && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#475569' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>👆</div>
            <p>Selecione uma conta na aba "Contas" para operar.</p>
          </div>
        )}
      </main>
    </div>
  );
}

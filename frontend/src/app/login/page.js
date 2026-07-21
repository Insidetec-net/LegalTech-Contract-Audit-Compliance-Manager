'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    email: 'admin@legaltech.com',
    password: 'LegalTech2026!',
    error: ''
  });
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    fetch(`${API_URL}/api/health`)
      .then((response) => response.json())
      .then(setHealth)
      .catch(() => setHealth({ ok: false }));
  }, []);

  async function handleLogin(event) {
    event.preventDefault();
    setLoading(true);
    setForm((current) => ({ ...current, error: '' }));

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Falha de autenticação.');
      }

      window.localStorage.setItem('legaltech-token', data.token);
      window.localStorage.setItem('legaltech-user', JSON.stringify(data.user));
      router.push('/');
    } catch (error) {
      setForm((current) => ({ ...current, error: error.message }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="hero-card">
        <div>
          <p className="eyebrow">LegalTech • Compliance Manager</p>
          <h1>Entre na área de auditoria</h1>
          <p className="hero-copy">
            Faça login para acessar o painel executivo, carregar políticas e analisar contratos.
          </p>
        </div>
        <div className="status-pill">Status: {health?.ok ? 'Online' : 'Indisponível'}</div>
      </section>

      <section className="login-shell">
        <div className="panel login-card">
          <div className="panel-header">
            <h2>Acesso corporativo</h2>
            <span className="badge">B2B</span>
          </div>
          <form onSubmit={handleLogin} className="login-form">
            <label>
              E-mail corporativo
              <input
                type="email"
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                placeholder="admin@legaltech.com"
                required
              />
            </label>
            <label>
              Senha
              <input
                type="password"
                value={form.password}
                onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                placeholder="LegalTech2026!"
                required
              />
            </label>
            {form.error ? <p className="error-text">{form.error}</p> : null}
            <button type="submit" disabled={loading}>
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
          <p className="muted">Credenciais de demonstração: admin@legaltech.com / LegalTech2026!</p>
        </div>
      </section>
    </main>
  );
}

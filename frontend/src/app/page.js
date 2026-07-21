'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function HomePage() {
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [health, setHealth] = useState(null);
  const [policies, setPolicies] = useState([]);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = window.localStorage.getItem('legaltech-token');
    if (!token) {
      router.replace('/login');
      return;
    }

    const storedUser = window.localStorage.getItem('legaltech-user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }

    fetch(`${API_URL}/api/health`)
      .then((response) => response.json())
      .then(setHealth)
      .catch(() => setHealth({ ok: false }));

    fetch(`${API_URL}/api/compliance/policies`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((response) => response.json())
      .then((data) => setPolicies(data.policies || []))
      .catch(() => setPolicies([]));
  }, [router]);

  async function handleSubmit(event) {
    event.preventDefault();
    const token = window.localStorage.getItem('legaltech-token');
    if (!file || !token) return;

    setUploadLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API_URL}/api/contracts/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await response.json();
      setResult(data);
    } catch (error) {
      setResult({ error: 'Falha ao processar o upload.' });
    } finally {
      setUploadLoading(false);
    }
  }

  function handleLogout() {
    window.localStorage.removeItem('legaltech-token');
    window.localStorage.removeItem('legaltech-user');
    router.replace('/login');
  }

  return (
    <main className="page-shell">
      <section className="hero-card">
        <div>
          <p className="eyebrow">LegalTech • Compliance Manager</p>
          <h1>Auditoria inteligente de contratos, com governança B2B</h1>
          <p className="hero-copy">
            Centralize uploads, políticas de conformidade e riscos em um painel executivo preparado para equipes jurídicas.
          </p>
        </div>
        <div className="status-pill">Status: {health?.ok ? 'Online' : 'Indisponível'}</div>
      </section>

      <section className="dashboard-grid">
        <div className="panel upload-panel">
          <div className="panel-header">
            <h2>Upload e análise</h2>
            <span className="badge badge-accent">Novo</span>
          </div>
          <form onSubmit={handleSubmit} className="upload-form">
            <input type="file" accept="application/pdf" onChange={(event) => setFile(event.target.files?.[0] || null)} />
            <button type="submit" disabled={!file || uploadLoading}>
              {uploadLoading ? 'Analisando...' : 'Analisar contrato'}
            </button>
          </form>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2>Conta</h2>
            <span className="badge">{user?.company || 'Empresa'}</span>
          </div>
          <div className="session-box">
            <p>Conectado como <strong>{user?.email || 'usuário'}</strong></p>
            <button type="button" onClick={handleLogout} className="secondary-button">Encerrar sessão</button>
          </div>
        </div>
      </section>

      <section className="summary-grid">
        <article className="panel metric-card">
          <p className="metric-label">Nível de risco</p>
          <strong>{result?.riskLevel || '—'}</strong>
        </article>
        <article className="panel metric-card">
          <p className="metric-label">Score</p>
          <strong>{result?.riskScore || '—'}</strong>
        </article>
        <article className="panel metric-card">
          <p className="metric-label">Conformidade</p>
          <strong>{result?.complianceStatus || '—'}</strong>
        </article>
      </section>

      <section className="content-grid">
        <div className="panel">
          <h2>Resumo executivo</h2>
          <p className="muted">{result?.summary || result?.error || 'Envie um contrato para gerar um relatório de auditoria e priorizar ações de risco.'}</p>
          {result?.findings?.length ? (
            <ul>
              {result.findings.map((item, index) => (
                <li key={`${item.clause}-${index}`}>
                  <strong>{item.clause}</strong>: {item.message}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="panel">
          <h2>Políticas de referência</h2>
          <ul>
            {policies.length ? policies.map((policy) => (
              <li key={policy.clause}>
                <strong>{policy.clause}</strong>: {policy.rule}
              </li>
            )) : <li>Não há políticas carregadas no momento.</li>}
          </ul>
        </div>
      </section>
    </main>
  );
}

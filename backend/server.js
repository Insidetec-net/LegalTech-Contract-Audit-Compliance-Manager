const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pdf = require('pdf-parse');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 4000;
const activeTokens = new Map();
const demoUser = {
  email: process.env.LEGALTECH_DEMO_EMAIL || 'admin@legaltech.com',
  password: process.env.LEGALTECH_DEMO_PASSWORD || 'LegalTech2026!'
};

app.use(cors());
app.use(express.json());

const uploadDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    cb(null, uploadDir);
  },
  filename: function (_req, file, cb) {
    const timestamp = Date.now();
    cb(null, `${timestamp}-${file.originalname}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
      return;
    }
    cb(new Error('Apenas arquivos PDF são aceitos.'));
  }
});

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : null;

function generateToken(email) {
  const token = Buffer.from(`${email}:${Date.now()}`).toString('base64');
  activeTokens.set(token, { email, expiresAt: Date.now() + 60 * 60 * 1000 });
  return token;
}

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const session = token ? activeTokens.get(token) : null;

  if (!session || session.expiresAt < Date.now()) {
    return res.status(401).json({ error: 'Autenticação obrigatória.' });
  }

  req.user = session;
  return next();
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'legaltech-backend', timestamp: new Date().toISOString() });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};

  if (email === demoUser.email && password === demoUser.password) {
    const token = generateToken(email);
    return res.json({
      token,
      user: {
        email,
        role: 'admin',
        company: 'LegalTech Demo Corp'
      }
    });
  }

  return res.status(401).json({ error: 'Credenciais inválidas.' });
});

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ user: { email: req.user.email, role: 'admin', company: 'LegalTech Demo Corp' } });
});

app.get('/api/compliance/policies', authenticate, (_req, res) => {
  res.json({
    policies: [
      { clause: 'Rescisão contratual', rule: 'Multa máxima aceitável de 10%', status: 'active' },
      { clause: 'Reajuste de preços', rule: 'Somente IPCA anual', status: 'active' },
      { clause: 'Prazo de pagamento', rule: 'Até 30 dias', status: 'active' }
    ]
  });
});

app.post('/api/contracts/upload', authenticate, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
    }

    const parsed = await pdf(req.file.path);
    const text = parsed.text || '';
    const analysis = inspectContract(text);

    if (pool) {
      try {
        await pool.query(
          'INSERT INTO audit_logs (filename, risk_level, risk_score, created_at) VALUES ($1, $2, $3, NOW())',
          [req.file.originalname, analysis.riskLevel, analysis.riskScore]
        );
      } catch (dbError) {
        console.warn('Falha ao gravar log de auditoria:', dbError.message);
      }
    }

    return res.json({
      id: `contract-${Date.now()}`,
      filename: req.file.originalname,
      size: req.file.size,
      extractedPages: parsed.numpages || 1,
      riskLevel: analysis.riskLevel,
      riskScore: analysis.riskScore,
      summary: analysis.summary,
      findings: analysis.findings,
      complianceStatus: analysis.complianceStatus
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Falha ao processar o contrato.' });
  }
});

function inspectContract(text) {
  const normalized = text.toLowerCase();
  const findings = [];

  if (normalized.includes('rescis')) {
    findings.push({
      clause: 'Rescisão contratual',
      message: 'Cláusula de rescisão detectada com potencial de multa elevada.',
      severity: 'high'
    });
  }

  if (normalized.includes('reajuste')) {
    findings.push({
      clause: 'Reajuste de preços',
      message: 'Possível cláusula de reajuste automática detectada.',
      severity: 'medium'
    });
  }

  if (normalized.includes('foro')) {
    findings.push({
      clause: 'Foro de eleição',
      message: 'Cláusula de foro detectada e deve ser revisada.',
      severity: 'medium'
    });
  }

  const riskScore = Math.min(100, 25 + findings.length * 20);
  let riskLevel = 'Baixo';

  if (riskScore >= 70) {
    riskLevel = 'Alto';
  } else if (riskScore >= 40) {
    riskLevel = 'Médio';
  }

  const complianceStatus = findings.length > 0 ? 'Atenção' : 'Conforme';
  const summary = findings.length > 0
    ? 'Foram encontrados pontos sensíveis que merecem revisão jurídica.'
    : 'O texto não apresentou cláusulas evidentes fora do padrão inicial.';

  return { riskScore, riskLevel, complianceStatus, summary, findings };
}

app.listen(port, () => {
  console.log(`Backend rodando em http://localhost:${port}`);
});

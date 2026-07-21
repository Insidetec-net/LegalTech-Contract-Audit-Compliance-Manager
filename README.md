# LegalTech Contract Audit & Compliance Manager

Esta versão apresenta um protótipo funcional de painel B2B para auditoria contratual, com fluxo de login separado e área principal dedicada à análise de contratos.

## O que está disponível

- backend Node.js/Express com upload de PDFs e análise básica de risco
- autenticação simples para acesso corporativo via login demo
- frontend Next.js com painel executivo, métricas, upload e políticas de referência
- infraestrutura Docker para subir o ambiente de forma simples

## Como executar

### Opção 1: comando único
```bash
./start.sh
```

### Opção 2: execução manual
```bash
cd backend && node server.js
cd frontend && npm run dev
```

### Acesso
- frontend: http://localhost:3000
- login: http://localhost:3000/login
- backend: http://localhost:4000/api/health

### Credenciais demo
- e-mail: admin@legaltech.com
- senha: LegalTech2026!

## Estrutura atual

- Backend: Express + Multer + pdf-parse + autenticação simples por token
- Frontend: Next.js com páginas separadas para login e dashboard
- Infraestrutura: Docker Compose com PostgreSQL, backend e frontend

## Próximos passos

- integrar IA para extração estruturada de cláusulas
- persistir contratos, políticas e resultados em banco de dados real
- adicionar autorização por papel e histórico de auditorias

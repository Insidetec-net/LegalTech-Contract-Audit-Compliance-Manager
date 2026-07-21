import './globals.css';

export const metadata = {
  title: 'LegalTech Contract Audit & Compliance Manager',
  description: 'Painel inicial para auditoria automatizada de contratos'
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

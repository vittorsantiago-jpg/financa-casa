import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

export const metadata = {
  title: "Finanças da Casa",
  description: "Gestão financeira doméstica compartilhada",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Finanças" },
  formatDetection: { telephone: false },
};

export const viewport = {
  themeColor: "#312e81",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

// Paleta Claro/Escuro (a tela lê estas variáveis). O script aplica o tema salvo antes de desenhar a tela.
const THEME_CSS = `
:root{color-scheme:light;
--c-bg:#f4f6fb;--c-card:#ffffff;--c-border:#e2e8f0;--c-text:#1e1b4b;--c-sub:#64748b;--c-muted:#94a3b8;
--c-primary:#5b5fef;--c-plight:#eef0ff;--c-header:#312e81;--c-onprimary:#ffffff;--c-grad2:#5b21b6;
--c-success:#059669;--c-slight:#d1fae5;--c-warn:#d97706;--c-danger:#dc2626;--c-dlight:#fee2e2;
--c-soft:#f8fafc;--c-input:#ffffff;--c-panel:rgba(255,255,255,.7);
--c-ssoft:#f0fdf4;--c-sborder:#86efac;--c-wsoft:#fffbeb;--c-wborder:#fcd34d;--c-wtext:#92400e;
--c-dsoft:#fef2f2;--c-dborder:#fca5a5;--c-dtext:#991b1b;--c-ilight:#e0f2fe;--c-itext:#0369a1;
--c-pborder:#a5b4fc;--c-ptext:#3730a3;--c-hero1:#4f46e5;--c-hero2:#7c3aed}
:root[data-theme="dark"]{color-scheme:dark;
--c-bg:#0b1020;--c-card:#121a30;--c-border:#243049;--c-text:#e6eaf5;--c-sub:#9aa6c2;--c-muted:#6b7794;
--c-primary:#8b8cff;--c-plight:rgba(139,140,255,.14);--c-header:#121a30;--c-onprimary:#0b1020;--c-grad2:#4c3a9c;
--c-success:#34d399;--c-slight:rgba(52,211,153,.14);--c-warn:#fbbf24;--c-danger:#f87171;--c-dlight:rgba(248,113,113,.14);
--c-soft:#18223b;--c-input:#0f1730;--c-panel:rgba(255,255,255,.05);
--c-ssoft:rgba(52,211,153,.10);--c-sborder:rgba(52,211,153,.4);--c-wsoft:rgba(251,191,36,.10);--c-wborder:rgba(251,191,36,.35);--c-wtext:#fcd34d;
--c-dsoft:rgba(248,113,113,.10);--c-dborder:rgba(248,113,113,.35);--c-dtext:#fca5a5;--c-ilight:rgba(56,189,248,.14);--c-itext:#7dd3fc;
--c-pborder:rgba(139,140,255,.4);--c-ptext:#c7c8ff;--c-hero1:#1c2a5c;--c-hero2:#3b2f86}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){color-scheme:dark;
--c-bg:#0b1020;--c-card:#121a30;--c-border:#243049;--c-text:#e6eaf5;--c-sub:#9aa6c2;--c-muted:#6b7794;
--c-primary:#8b8cff;--c-plight:rgba(139,140,255,.14);--c-header:#121a30;--c-onprimary:#0b1020;--c-grad2:#4c3a9c;
--c-success:#34d399;--c-slight:rgba(52,211,153,.14);--c-warn:#fbbf24;--c-danger:#f87171;--c-dlight:rgba(248,113,113,.14);
--c-soft:#18223b;--c-input:#0f1730;--c-panel:rgba(255,255,255,.05);
--c-ssoft:rgba(52,211,153,.10);--c-sborder:rgba(52,211,153,.4);--c-wsoft:rgba(251,191,36,.10);--c-wborder:rgba(251,191,36,.35);--c-wtext:#fcd34d;
--c-dsoft:rgba(248,113,113,.10);--c-dborder:rgba(248,113,113,.35);--c-dtext:#fca5a5;--c-ilight:rgba(56,189,248,.14);--c-itext:#7dd3fc;
--c-pborder:rgba(139,140,255,.4);--c-ptext:#c7c8ff;--c-hero1:#1c2a5c;--c-hero2:#3b2f86}}
body{background:var(--c-bg);color:var(--c-text)}
.fc-bottombar{display:flex}
@media (min-width:768px){.fc-bottombar{display:none}}
@media (max-width:767px){.fc-content{padding-bottom:96px !important}}
`;
const THEME_JS = `try{var t=localStorage.getItem('fc_theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" className={inter.variable} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: THEME_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_JS }} />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body style={{ margin: 0, padding: 0, fontFamily: "var(--font-inter), 'Inter', system-ui, sans-serif", fontVariantNumeric: "tabular-nums" }}>
        {children}
      </body>
    </html>
  );
}

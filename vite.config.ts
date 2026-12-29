import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// Vercel supplies the Git ref automatically. Local QA can opt in without changing PROD.
const boardDemo = process.env.VERCEL_GIT_COMMIT_REF === 'staging' ||
  (!process.env.VERCEL && process.env.HCS_BOARD_DEMO === '1');

export default defineConfig(({mode,command})=>({
  // Connected production entry. Staging and local prototype builds stay isolated.
  define: { __BOARD_DEMO__: JSON.stringify(boardDemo), 'import.meta.env.HCS_PLATFORM': JSON.stringify(command==='build'&&mode==='production'&&!boardDemo) },
  plugins: [react(),{
    name:'connected-entry',
    apply:'build',
    transformIndexHtml:{order:'pre',handler(html){
      if(boardDemo||mode!=='production')return html;
      return html.replace('/src/main.tsx','/src/account/main.tsx')
        .replace(/<link[^>]*fonts\.g(?:oogleapis|static)\.com[^>]*>/g,'');
    }}
  }, {
    name: 'board-demo-isolation',
    apply: 'build',
    transformIndexHtml(html) {
      if (!boardDemo) return html;
      return html.replace('<head>', `<head>
    <meta http-equiv="Content-Security-Policy" content="connect-src 'none'; form-action 'none'; object-src 'none'">`)
        .replaceAll('Heritage Credit Solution', 'Heritage Credit Solution · Board Demo');
    },
  }],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
}));
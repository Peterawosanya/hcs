import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';

export default defineConfig({
  resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}},
  plugins:[react(),{
    name:'account-portal',
    transformIndexHtml:{
      order:'pre',
      handler(html){
        return html.replace('/src/main.tsx','/src/account/main.tsx')
          .replace(/<link[^>]*fonts\.g(?:oogleapis|static)\.com[^>]*>/g,'');
      }
    }
  }]
});
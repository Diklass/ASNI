import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({plugins:[react(),tailwindcss()],server:{port:5173,proxy:{'/api':'http://127.0.0.1:3001'}},build:{rollupOptions:{output:{manualChunks:{supabase:['@supabase/supabase-js'],react:['react','react-dom','react-router-dom'],dialog:['@radix-ui/react-dialog']}}}}});

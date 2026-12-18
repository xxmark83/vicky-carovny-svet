import {instanceLimit} from './scripts/instance-limit.mjs';
import {resolve} from 'node:path';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
 plugins:[instanceLimit(),react()],
 optimizeDeps:{exclude:['three','three/webgpu','three/tsl']},
 build:{rollupOptions:{
  input:{game:resolve('index.html'),oasis:resolve('webgpu/index.html'),
   ...(process.env.VICKY_LAB==='1'?{playtest:resolve('qa/playtest.html')}:{})},
  output:{manualChunks:{three:['three','@react-three/fiber']}},
 }},
});

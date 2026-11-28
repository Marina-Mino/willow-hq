import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const backendTarget = env.VITE_PROXY_TARGET || 'http://127.0.0.1:8000';

  const apiProxy = {
    '/api': {
      target: backendTarget,
      changeOrigin: true,
    },
    '/willow-api': {
      target: backendTarget,
      changeOrigin: true,
    },
    '/ws': {
      target: backendTarget.replace(/^http/, 'ws'),
      ws: true,
      changeOrigin: true,
    },
    '/willow-ws': {
      target: backendTarget.replace(/^http/, 'ws'),
      ws: true,
      changeOrigin: true,
    },
  };

  return {
    plugins: [react(), tailwindcss()],
    server: {
      allowedHosts: true,
      proxy: apiProxy,
    },
    preview: {
      allowedHosts: true,
      proxy: apiProxy,
    },
    build: {
      chunkSizeWarningLimit: 700,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three/')) return 'vendor-three';
            if (id.includes('node_modules/@react-three/')) return 'vendor-r3f';
            if (id.includes('node_modules/react-dom/') || id.includes('node_modules/react/')) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/lucide-react/') || id.includes('node_modules/zustand/')) {
              return 'vendor-ui';
            }
          },
        },
      },
    },
  };
});

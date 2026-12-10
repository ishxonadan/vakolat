import { fileURLToPath, URL } from 'node:url';

import { PrimeVueResolver } from '@primevue/auto-import-resolver';
import vue from '@vitejs/plugin-vue';
import Components from 'unplugin-vue-components/vite';
import { defineConfig } from 'vite';

// https://vitejs.dev/config/
export default defineConfig({
    logLevel: 'error',
    server: {
        // Windows often binds Vite to ::1 only; Express proxies via 127.0.0.1
        host: '127.0.0.1',
        proxy: {
            '/api': {
                target: 'http://localhost:7070',
                changeOrigin: true
            },
            '/auth': {
                target: 'http://localhost:7070',
                changeOrigin: true,
                // Only the login POST lives on Express. /auth/login is a Vue page.
                bypass(req) {
                    const path = String(req.url || '').split('?')[0]
                    if (path !== '/auth') return '/index.html'
                }
            },
            '/survey': {
                target: 'http://localhost:7070',
                changeOrigin: true
            },
            '/rolik': {
                target: 'http://localhost:7070',
                changeOrigin: true
            }
        }
    },
    build: {
        outDir: './dist',
        emptyOutDir: true
      },

    optimizeDeps: {
        noDiscovery: true,
        // CJS packages must be listed when noDiscovery is on (browser can't load raw require()).
        include: ['jsbarcode']
    },
    plugins: [
        vue(),
        Components({
            resolvers: [PrimeVueResolver()]
        })
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    }
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig(({ mode }) => {
    const isProduction = mode === 'production';

    return {
        plugins: [react()],
        resolve: {
            tsconfigPaths: true,
            alias: {
                '@': resolve(__dirname, 'src'),
            },
        },
        // base: isProduction ? './' : '/', // relative paths in production, root in dev //this broke in prod
        build: {
            rollupOptions: {
                input: {
                    main: resolve(__dirname, 'index.html'),
                    factions: resolve(__dirname, 'factions.html'),
                    tech: resolve(__dirname, 'tech.html'),
                    units: resolve(__dirname, 'units.html'),
                    heroes: resolve(__dirname, 'heroes.html'),
                    cities: resolve(__dirname, 'cities.html'),
                    summary: resolve(__dirname, 'summary.html'),
                    codex: resolve(__dirname, 'codex.html'),
                    quests: resolve(__dirname, 'quests.html'),
                    mods: resolve(__dirname, 'mods.html'),
                    info: resolve(__dirname, 'info.html'),
                    encyclopedia: resolve(__dirname, 'encyclopedia.html'),
                },
            },
        },
        server: {
            open: true,
            proxy: !isProduction
                ? {
                    '/api': {
                        target: 'http://localhost:8080',
                        changeOrigin: true,
                        secure: false,
                    },
                }
                : undefined,
        },
    };
});

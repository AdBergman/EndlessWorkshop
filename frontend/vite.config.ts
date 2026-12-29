import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { pxToRem } from './scripts/pxToRem.mjs';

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
        css: { postcss: { plugins: [pxToRem] } },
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
                output: {
                    codeSplitting: {
                        // On its own, every small part that some pages share becomes a file: a first look at Units took 38 scripts
                        // and 17 styles. A browser that speaks HTTP/1.1 fetches six at a time. So what is shared by many pages is one
                        // file, which the next page then has already, and what the site needs at once stays apart from it.
                        // Two and more, for encyclopedia.html is alone with its style and must not get the script of the others.
                        // The search in the header loads its own small file when somebody presses it, and not all that pages share.
                        groups: [
                            { name: 'site', tags: ['$initial'], minShareCount: 2, priority: 2 },
                            { name: 'shared', test: /[\\/]src[\\/](parts|game(?![\\/]search))[\\/]/, minShareCount: 6, priority: 1 },
                        ],
                    },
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

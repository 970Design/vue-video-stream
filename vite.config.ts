import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
    plugins: [vue()],
    build: {
        lib: {
            entry: './index.js',
            name: 'VueVideoStream',
            fileName: (format) => `vue-video-stream.${format}.js`,
        },
        rollupOptions: {
            external: ['vue'],
            output: {
                exports: 'named',
                globals: {
                    vue: 'Vue',
                },
            },
        },
        commonjsOptions: {
            include: [/hls\.js/],
        },
    },
    optimizeDeps: {
        include: ['hls.js'],
    },
});
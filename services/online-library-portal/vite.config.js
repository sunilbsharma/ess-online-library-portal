import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(function (_a) {
    var mode = _a.mode;
    return ({
        base: mode === 'production' ? '/ess-online-library-portal/' : '/',
        plugins: [react()],
        server: {
            host: true,
            allowedHosts: true,
            strictPort: true,
            proxy: {
                '/api': 'http://localhost:7071',
            },
        },
    });
});

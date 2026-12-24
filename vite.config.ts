import { defineConfig } from "vite";
import pkg from './package.json';

// https://vite.dev/config/
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  base: './',
  server: {
    port: 8081,
    strictPort: true,
    host: true
  },
});

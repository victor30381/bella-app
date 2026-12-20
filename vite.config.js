import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        login: resolve(__dirname, 'login.html'),
        stock: resolve(__dirname, 'stock.html'),
        clientes: resolve(__dirname, 'clientes.html'),
        ventas: resolve(__dirname, 'ventas.html'),
        estadisticas: resolve(__dirname, 'estadisticas.html'),
        configuracion: resolve(__dirname, 'configuracion.html'),
        migrate: resolve(__dirname, 'migrate.html'),
      },
    },
  },
  server: {
    port: 5173,
    open: false,
    watch: {
      ignored: ['**/release/**', '**/android/**'],
    },
  },
});

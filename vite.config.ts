import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';

const sha = (process.env.GITHUB_SHA || (() => { try { return execSync('git rev-parse HEAD').toString().trim(); } catch { return 'yerel'; } })()).slice(0, 7);
const at = new Date().toISOString();

export default defineConfig({
  base: './',
  plugins: [react()],
  define: { __BUILD__: JSON.stringify({ sha, at }) },
});

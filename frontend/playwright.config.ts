import { defineConfig } from '@playwright/test';

// Pruebas E2E: asumen que ya están corriendo el frontend (ng serve, puerto 4200),
// el backend (8080) y Keycloak (8081) con los usuarios semilla.
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: 0,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:4200',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
});

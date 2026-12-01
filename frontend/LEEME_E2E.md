# Pruebas E2E (Playwright) – Piedrazul

1. En `frontend`:
   npm install -D @playwright/test
   npx playwright install chromium
2. Copiar `playwright.config.ts` a `frontend/` y `e2e/citas.spec.ts` a `frontend/e2e/`.
3. En `frontend/package.json`, en "scripts", agregar:  "e2e": "playwright test"
4. Levantar: Keycloak (Docker, 8081), backend (8080) y `npm start` (4200).
5. Correr:  npm run e2e
   Reporte:  npx playwright show-report

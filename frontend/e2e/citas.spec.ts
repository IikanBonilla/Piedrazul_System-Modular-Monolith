import { test, expect, Page } from '@playwright/test';

const USUARIO = process.env['E2E_USER'] ?? 'paciente';
const CLAVE = process.env['E2E_PASS'] ?? 'paciente123';

async function iniciarSesion(page: Page) {
  await page.goto('/login');
  await page.locator('#username').fill(USUARIO);
  await page.locator('#password').fill(CLAVE);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/paciente/);
}

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dmy = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

test('E2E-1: login con credenciales válidas entra al área del paciente', async ({ page }) => {
  await iniciarSesion(page);
  await expect(page.getByText(/Paciente/).first()).toBeVisible();
});

test('E2E-2: login con clave incorrecta muestra error y no entra', async ({ page }) => {
  await page.goto('/login');
  await page.locator('#username').fill(USUARIO);
  await page.locator('#password').fill('clave-incorrecta');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test('E2E-3: agendar una cita y cancelarla con justificación', async ({ page }) => {
  await iniciarSesion(page);

  // --- Agendar ---
  await page.goto('/paciente/agendar');
  await page.getByPlaceholder('Ej. 1234567890').fill('1234567890');
  await page.locator('select.form-select').selectOption({ index: 1 });

  // Busca desde dentro de 5 días la primera fecha con franjas libres (para respetar la regla de 2 días).
  const botonesFranja = page.locator('button.btn-outline-secondary.w-100');
  let fechaElegida: Date | null = null;
  for (let i = 5; i <= 19 && !fechaElegida; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    await page.locator('input[type="date"]').fill(iso(d));
    // Espera la respuesta real del backend antes de contar las franjas.
    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/slots') && r.request().method() === 'GET'),
      page.getByRole('button', { name: 'Consultar' }).click(),
    ]);
    await page.getByRole('heading', { name: 'Franjas disponibles' }).waitFor();
    if ((await botonesFranja.count()) > 0) fechaElegida = d;
  }
  expect(fechaElegida, 'no hay franjas libres en los próximos 15 días').not.toBeNull();

  const franja = botonesFranja.first();
  const hora = (await franja.innerText()).trim();
  await franja.click();
  await page.getByRole('button', { name: 'Agendar', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar', exact: true }).click();
  await expect(page.getByText(/Cita agendada exitosamente/)).toBeVisible();

  // --- Cancelar ---
  // Puede haber citas viejas ya canceladas con la misma fecha y hora: se toma la fila que aún tiene el botón.
  await page.goto('/paciente/citas');
  const texto = `${dmy(fechaElegida!)} ${hora}`;
  const botonCancelar = page.getByRole('button', { name: 'Cancelar', exact: true });
  const filasActivas = page.locator('tbody tr', { hasText: texto }).filter({ has: botonCancelar });
  await expect(filasActivas.first()).toBeVisible();
  await filasActivas.first().getByRole('button', { name: 'Cancelar', exact: true }).click();
  await page.locator('#justification').fill('Surgió un imprevisto y no puedo asistir a la cita.');
  await page.getByRole('button', { name: 'Confirmar cancelación' }).click();
  await expect(page.getByText(/La cita quedó cancelada/)).toBeVisible();
  // Ya no queda ninguna cita activa en esa fecha y hora.
  await expect(filasActivas).toHaveCount(0);
});

test('E2E-4: un cambio en «Mi cuenta» sobrevive a recargar la página', async ({ page }) => {
  await iniciarSesion(page);
  await page.goto('/paciente');

  const telefonoVisible = page.locator('div:has(> dt:text-is("Teléfono")) > dd');
  const original = (await telefonoVisible.innerText()).trim();

  // Teléfono de prueba: 10 dígitos que empiezan por 3 y distinto del actual.
  let nuevo = `3000${String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')}`;
  if (nuevo === original) nuevo = '3000000001';

  await page.getByRole('button', { name: 'Editar', exact: true }).click();
  await page.locator('#account-phone').fill(nuevo);
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Datos actualizados.')).toBeVisible();
  await expect(telefonoVisible).toHaveText(nuevo);

  // Persistencia: tras recargar, el dato viene del servidor y sigue siendo el nuevo.
  await page.reload();
  await expect(page).toHaveURL(/\/paciente/);
  await expect(telefonoVisible).toHaveText(nuevo);

  // Se restaura el teléfono original para no ensuciar los datos de prueba.
  if (/^3\d{9}$/.test(original)) {
    await page.getByRole('button', { name: 'Editar', exact: true }).click();
    await page.locator('#account-phone').fill(original);
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(telefonoVisible).toHaveText(original);
  }
});

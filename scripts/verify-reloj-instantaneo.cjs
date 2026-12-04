// (04/12/2026) El reloj del empleado abre al instante aunque el aparato no tenga validación guardada y el servidor
// tarde (reportado: 22 s en «Validando suscripción…»). Un error del servidor (503) no bloquea; solo «inactiva»
// confirmada bloquea. Backend simulado; no toca datos reales.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const secret = 'reloj-instantaneo-fixture-only';
const head = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
const body = Buffer.from(JSON.stringify({ tipo_usuario: 'Empleado', exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url');
const token = `${head}.${body}.${crypto.createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url')}`;
const port = 4493, base = `http://127.0.0.1:${port}`;
(async () => {
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'], { stdio: 'ignore', env: { ...process.env, JWT_SECRET: secret } });
  for (let i = 0; i < 60; i++) { try { await fetch(base + '/empleado'); break; } catch {} await new Promise(r => setTimeout(r, 500)); }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    for (const width of [390, 1280]) {
      const context = await browser.newContext({ viewport: { width, height: 800 }, isMobile: width < 768 });
      await context.addCookies([{ name: 'token', value: token, url: base }]);
      let modo = 'activa', retraso = 0, consultas = 0;
      await context.route('**/*', async route => {
        const p = new URL(route.request().url()).pathname;
        const json = data => route.fulfill({ json: data });
        if (p.endsWith('/users/verify/token')) return json({ user: { id_usuario: 1, id_empleado: 101, id_empresa: 10, tipo_usuario: 'Empleado', esEmpleado: true, nombre: 'Diego León', correo: 'fixture@example.test' } });
        if (p.startsWith('/api/empresas/check-subscription/')) {
          consultas++;
          if (retraso) await new Promise(r => setTimeout(r, retraso));
          if (modo === '503') return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'No se pudo consultar' }) });
          return json({ hasActivePlan: modo === 'activa' });
        }
        if (p.endsWith('/empresas/id/10/slug')) return json({ slug: 'empresa-prueba' });
        if (p.endsWith('/registros-del-dia-empleado')) return json({ registrosHoy: [], zona_horaria: 'America/Mexico_City' });
        if (!route.request().url().startsWith(base)) return route.abort();
        return route.continue();
      });
      const page = await context.newPage();
      const errores = []; page.on('pageerror', e => errores.push(e.message));
      const sinValidacion = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('adamia-reloj-suscripcion:')).forEach(k => localStorage.removeItem(k)));
      const abrir = async () => {
        const t0 = Date.now();
        await page.goto(`${base}/empleado/reloj-checador`, { waitUntil: 'domcontentloaded' });
        await page.locator('input[placeholder="Ingresa tu código"]:visible, button:has-text("Código"):visible').first().waitFor({ timeout: 6000 });
        return Date.now() - t0;
      };
      await page.goto(`${base}/empleado`, { waitUntil: 'domcontentloaded' });
      // 1) Sin validación guardada y servidor lento (15 s): abre sin esperar y nunca muestra «Validando suscripción».
      await sinValidacion(); retraso = 15000; modo = 'activa';
      await abrir();
      assert.equal(await page.getByText('Validando suscripción').count(), 0, 'no espera a la suscripción');
      // 2) Servidor con error (503): sigue abierto.
      await sinValidacion(); retraso = 0; modo = '503'; consultas = 0;
      await abrir();
      await page.waitForTimeout(4500);
      assert.ok(consultas >= 2, `reintenta una vez (consultas: ${consultas})`);
      assert.equal(await page.getByText('Suscripción inactiva').count(), 0, 'un error del servidor no bloquea');
      // 3) Activa: guarda la validación del día.
      await sinValidacion(); modo = 'activa';
      await abrir();
      await page.waitForFunction(() => Object.keys(localStorage).some(k => k.startsWith('adamia-reloj-suscripcion:empresa:')), null, { timeout: 5000 });
      // 4) Inactiva confirmada: bloquea.
      await sinValidacion(); modo = 'inactiva';
      await page.goto(`${base}/empleado/reloj-checador`, { waitUntil: 'domcontentloaded' });
      await page.getByText('Suscripción inactiva').first().waitFor({ timeout: 5000 });
      assert.deepEqual(errores, []);
      await context.close();
      console.log(`OK ${width}px`);
    }
    console.log('OK reloj instantáneo: abre sin esperar al servidor; 503 no bloquea; inactiva confirmada bloquea');
  } finally {
    await browser.close(); server.kill();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });

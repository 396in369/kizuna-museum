// WORLD ENGINE 1.0 acceptance test (headless Chromium, SwiftShader: fps is NOT device fps)
const { chromium } = require(process.env.HOME + '/.local/lib/node_modules/@playwright/cli/node_modules/playwright');
const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok -', m); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push('' + e));
  await p.goto('http://127.0.0.1:8932/index.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForTimeout(3500);
  assert(errs.length === 0, 'no page errors: ' + errs.join(';'));
  assert(await p.evaluate(() => !!window.KIZUNA_WORLD_ENGINE), 'agent interface present');
  const st = await p.evaluate(() => window.KIZUNA_WORLD_ENGINE.getState());
  console.log('state', JSON.stringify(st));
  assert(st.fps > 0, 'fps measured (emulation)');

  // Camera cycle first->third->overview->first, posture preserved
  const yaw0 = await p.evaluate(() => window.__WE.player.yaw);
  for (const v of ['third', 'overview', 'first']) {
    await p.evaluate(() => window.__WE.setView(window.__WE.view === 'first' ? 'third' : window.__WE.view === 'third' ? 'overview' : 'first'));
    await p.waitForTimeout(700);
    assert(await p.evaluate(() => window.__WE.view) === v, 'view=' + v);
  }
  assert(await p.evaluate(() => window.__WE.player.yaw) === yaw0, 'yaw preserved across views');
  await p.screenshot({ path: '/tmp/we-portrait.png' });

  // Joystick move (pointer events) + simultaneous drag-look pointer (multi-touch ids)
  const before = await p.evaluate(() => ({ x: window.__WE.player.x, z: window.__WE.player.z }));
  await p.evaluate(() => {
    const joy = document.getElementById('joystick'); const r = joy.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    joy.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 11, clientX: cx, clientY: cy - 40, bubbles: true }));
    const wrap = document.getElementById('canvas-wrap');
    wrap.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 12, clientX: 300, clientY: 400, bubbles: true }));
    wrap.dispatchEvent(new PointerEvent('pointermove', { pointerId: 12, clientX: 340, clientY: 400, bubbles: true }));
  });
  await p.waitForTimeout(1200);
  const after = await p.evaluate(() => ({ x: window.__WE.player.x, z: window.__WE.player.z, yaw: window.__WE.player.yaw }));
  assert(Math.hypot(after.x - before.x, after.z - before.z) > 0.15, 'joystick moved player ' + JSON.stringify({ before, after }));
  assert(Math.abs(after.yaw - yaw0) > 0.05, 'simultaneous drag-look rotated yaw');
  await p.evaluate(() => {
    document.getElementById('joystick').dispatchEvent(new PointerEvent('pointercancel', { pointerId: 11, bubbles: true }));
    document.getElementById('canvas-wrap').dispatchEvent(new PointerEvent('pointercancel', { pointerId: 12, bubbles: true }));
  });
  assert(await p.evaluate(() => window.__WE.WE.joy.x === 0 && window.__WE.WE.joy.y === 0), 'pointercancel resets joystick');

  // Memory: saved, reload restores position
  await p.waitForTimeout(3500);
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('kizuna-world-memory')));
  assert(saved && saved.version === 1 && saved.player, 'world memory v1 saved');
  await p.reload(); await p.waitForTimeout(3000);
  const restored = await p.evaluate(() => ({ x: window.__WE.player.x, z: window.__WE.player.z }));
  assert(Math.hypot(restored.x - saved.player.x, restored.z - saved.player.z) < 0.6, 'position restored after reload ' + JSON.stringify(restored));

  // Entrance return, HUD toggle, quality cycle, volume/mute, BGM toggle
  await p.evaluate((sel) => document.querySelector(sel).click(), '#entrance-btn'); await p.waitForTimeout(300);
  const sp = await p.evaluate(() => ({ x: window.__WE.player.x, z: window.__WE.player.z }));
  assert(Math.abs(sp.x) < 1 && sp.z > 30, 'returned to entrance ' + JSON.stringify(sp));
  await p.evaluate((sel) => document.querySelector(sel).click(), '#hud-btn');
  assert(await p.evaluate(() => document.querySelector('.hud').classList.contains('hud-hidden')), 'HUD hidden');
  await p.evaluate((sel) => document.querySelector(sel).click(), '#hud-btn');
  await p.evaluate((sel) => document.querySelector(sel).click(), '#quality-btn');
  assert(await p.evaluate(() => window.KIZUNA_WORLD_ENGINE.getState().quality) === 'high', 'quality preset cycles');
  await p.evaluate((sel) => document.querySelector(sel).click(), '#bgm-btn'); await p.waitForTimeout(400);
  assert((await p.textContent('#bgm-btn')).includes('ON'), 'BGM on (user gesture)');
  await p.evaluate((sel) => document.querySelector(sel).click(), '#mute-btn');
  assert((await p.textContent('#mute-btn')) === '🔇', 'mute toggles');
  await p.evaluate((sel) => document.querySelector(sel).click(), '#bgm-btn');

  // Landscape
  await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(800);
  await p.screenshot({ path: '/tmp/we-landscape.png' });
  assert(errs.length === 0, 'no errors in landscape');

  // Manifest validation
  const man = await p.evaluate(async () => (await (await fetch('world-manifest.json')).json()));
  assert(man.schema === 'kizuna-world-manifest/0.2' && man.access === 'read-only', 'manifest v0.2 read-only');
  assert(man.capabilities && man.capabilities.agent_interface.write_api === null, 'manifest capabilities, no write api');
  assert(!JSON.stringify(man).match(/password|secret|token|@/i), 'manifest has no secrets/personal data');

  const bytes = await p.evaluate(() => performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), 0));
  console.log('transferBytes(local, uncompressed-ish)=', bytes);
  console.log('ALL PASS');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });

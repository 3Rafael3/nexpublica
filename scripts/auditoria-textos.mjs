/**
 * Auditoria de textos: percorre a posse e as seis abas do jogo em 320px, 390px e no computador e lista texto
 * cortado, sobreposto a outro texto ou fora da tela, além de erros do navegador e rolagem lateral.
 *
 * Uso:
 *   npm run dev                      # em outro terminal
 *   npm run auditar                  # ou: BASE=http://localhost:3000 node scripts/auditoria-textos.mjs
 * Precisa do Playwright com o Chromium: npm i -D playwright && npx playwright install chromium
 *
 * Sobreposição esperada: no computador, o botão "Encerrar mês" flutua sobre os cartões de propósito.
 */
const BASE = process.env.BASE ?? 'http://localhost:3000';

import { createRequire } from 'node:module';

let playwright;
try { playwright = await import('playwright'); } catch {
  // instalação global (NODE_PATH): só a resolução do CommonJS enxerga
  try { playwright = createRequire(import.meta.url)('playwright'); } catch {
    console.error('Playwright não encontrado. Instale com: npm i -D playwright && npx playwright install chromium');
    process.exit(2);
  }
}
const { chromium, devices } = playwright;

const auditar = () => {
  const vis = (e) => e.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true }) && !e.closest('details:not([open]) > :not(summary)');
  const folhas = [...document.querySelectorAll('main *, .apptop *, .dock *, .ov *')].filter((e) => vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const out = { cortado: [], fora: [], sobreposto: [] };
  const rects = [];
  for (const e of folhas) {
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    const txt = e.textContent.trim().slice(0, 50);
    rects.push([r, txt, e]);
    if (e.closest('.tblwrap, .fchips, .kpis-sel, svg, .gpro-balao')) continue; // áreas que rolam de lado de propósito
    const c = getComputedStyle(e);
    if ((e.scrollWidth > e.clientWidth + 1 && c.overflow !== 'visible') || (c.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth)) out.cortado.push(txt);
    if (r.right > innerWidth + 1 || r.left < -1) out.fora.push(txt);
  }
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const [a, ta, ea] = rects[i], [b, tb, eb] = rects[j];
    if (ea.contains(eb) || eb.contains(ea)) continue;
    if (ea.closest('.dock') !== eb.closest('.dock') || ea.closest('.apptop') !== eb.closest('.apptop')) continue; // camadas fixas
    if (getComputedStyle(ea).display === 'inline' || getComputedStyle(eb).display === 'inline') continue; // trechos que quebram juntos
    const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ix > 3 && iy > 3) out.sobreposto.push(`${ta} ⟂ ${tb}`);
  }
  out.rolagemLateral = document.documentElement.scrollWidth - innerWidth;
  return out;
};

const b = await chromium.launch();
let problemas = 0;
for (const [nome, opt] of [['320px', devices['iPhone SE']], ['390px', devices['iPhone 13']], ['computador', { viewport: { width: 1366, height: 860 } }]]) {
  const ctx = await b.newContext({ ...opt, colorScheme: 'dark' });
  const p = await ctx.newPage();
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  await p.goto(`${BASE}/dev/jogo`, { waitUntil: 'networkidle' });
  await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'networkidle' });
  const telas = [['posse', null], ...['Gabinete', 'Economia', 'Congresso', 'Poderes', 'País', 'Imprensa'].map((t) => [t, t])];
  for (const [rotulo, aba] of telas) {
    if (aba) {
      if (rotulo === 'Gabinete') {
        const esc = p.locator('.esc-grid.c4 .esc'); for (let i = 0; i < 3; i++) await esc.nth(i).click();
        await p.locator('button.btn.gold.wide').last().click({ force: true });
        await p.waitForSelector(nome === 'computador' ? '.tabs' : '.dock');
      }
      await (nome === 'computador' ? p.locator('.tab', { hasText: aba }) : p.locator('.dock-b', { hasText: aba })).click();
    }
    await p.waitForTimeout(1300);
    const r = await p.evaluate(auditar);
    const achados = r.cortado.length + r.fora.length + r.sobreposto.length + (r.rolagemLateral > 0 ? 1 : 0);
    // a única sobreposição aceita: botão flutuante "Encerrar mês" no computador
    const aceitos = nome === 'computador' ? r.sobreposto.filter((x) => /encerrar/i.test(x)).length : 0;
    if (achados - aceitos > 0) { problemas += achados - aceitos; console.log(`✗ ${nome} · ${rotulo}`, JSON.stringify(r)); }
    else console.log(`✓ ${nome} · ${rotulo}`);
  }
  if (erros.length) { problemas += erros.length; console.log(`✗ ${nome} · erros do navegador:`, erros.slice(0, 5)); }
  await ctx.close();
}
await b.close();
console.log(problemas ? `\n${problemas} problema(s) encontrado(s).` : '\nNenhum problema de texto encontrado.');
process.exit(problemas ? 1 : 0);

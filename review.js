/* Review mode: pins, area boxes and quick marks for Gio and Andro's line-by-line review.
   Notes live in this browser only (localStorage "gta-review"). Separate from app.js on purpose. */
(() => {
  'use strict';
  const KEY = 'gta-review', WHO = 'gta-review-who';
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  const save = L => localStorage.setItem(KEY, JSON.stringify(L));
  const page = () => (location.hash || '#/').replace(/^#/, '') || '/';
  const TAGS = { keep: 'დატოვე', change: 'შეცვალე', remove: 'ამოიღე' };
  const QM = { up: '👍', no: '❌', q: '?' };
  const KIND = { pin: 'კომენტარი', area: 'არე', quick: 'სწრაფი ნიშანი' };
  let on = false, openId = null, drag = null, lp = null;

  /* ---- anchoring: a CSS path from #view (or body) to the element, plus a position inside it ---- */
  const isUI = el => !!(el && el.closest && el.closest('#rv-ui, .rv-mark, .rv-pop, .rv-qm'));
  function pathOf(el) {
    const parts = []; let x = el;
    while (x && x.nodeType === 1 && x !== document.body) {
      if (x.id && !/^rv-/.test(x.id)) { parts.unshift('#' + CSS.escape(x.id)); break; }
      const tag = x.tagName.toLowerCase(); let i = 1, s = x; while ((s = s.previousElementSibling)) if (s.tagName === x.tagName) i++;
      parts.unshift(`${tag}:nth-of-type(${i})`); x = x.parentElement;
    }
    return parts.join(' > ');
  }
  const find = sel => { try { return sel ? document.querySelector(sel) : null; } catch (e) { return null; } };
  const under = (x, y) => { const els = document.elementsFromPoint(x, y); return els.find(e => !isUI(e) && e !== document.documentElement && e !== document.body) || document.body; };
  const BLK = '.square, .dayblk, .kpi, .fact, .pcard, .pnode, .simcard2, .lcard, .pmt, tr, li, article, .panel, section, .glass, h1, h2, h3';
  const blockOf = el => { const b = el.closest && el.closest(BLK); return b && b !== document.body ? b : el; };
  const firstLine = el => ((el && (el.innerText || el.textContent)) || '').split('\n').map(x => x.trim()).filter(x => x && !/^[?\d\s]*$/.test(x))[0] || '';
  function sectionOf(el) {
    const box = el.closest && el.closest('.panel, section, article, .glass');
    const h = box && box.querySelector('h1, h2, h3, h4');
    const item = el.closest && el.closest('.square, .dayblk, .kpi, .fact, .pcard, .pnode, .simcard2, .lcard, .pmt, tr, li');
    const pg = document.querySelector('#view h1');
    const parts = [(pg && pg.textContent.trim()) || '', (h && h.textContent.trim()) || '', item ? firstLine(item) : (h ? '' : firstLine(el))];
    return parts.filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' › ').replace(/\s+/g, ' ').slice(0, 140);
  }
  const elText = el => ((el.innerText || el.textContent || '').split('\n').map(x => x.trim()).filter(Boolean).join(' · ')).slice(0, 60);

  /* ---- UI shell ---- */
  function shell() {
    if ($('#rv-ui')) return;
    const ui = document.createElement('div'); ui.id = 'rv-ui';
    ui.innerHTML = `<button id="rv-pen" type="button" aria-pressed="false" title="განხილვის რეჟიმი (C)" aria-label="განხილვის რეჟიმი"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l4-1 11-11-3-3L5 16z M14 6l3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span id="rv-count"></span></button>
      <div id="rv-bar" hidden><b>განხილვის რეჟიმი</b><span class="rv-hint">დააჭირე ადგილს: კომენტარი · გადაათრიე: არე · მარჯვენა ღილაკი${matchMedia('(hover: none)').matches ? ' ან დიდხანს დაჭერა' : ''}: 👍 ❌ ? · C ან Esc: გასვლა</span><button id="rv-list" type="button">შენიშვნები</button><button id="rv-exit" type="button">გასვლა</button></div>
      <aside id="rv-panel" hidden aria-label="შენიშვნების სია"><div class="rv-ph"><b>შენიშვნები</b><button id="rv-close" type="button" aria-label="დახურვა">✕</button></div>
       <label class="rv-who">ვინ წერს: <input id="rv-who" placeholder="მაგ. გიო" value="${esc(localStorage.getItem(WHO) || '')}"></label>
       <div class="rv-acts"><button id="rv-copy" type="button" class="rv-primary">ყველას კოპირება</button><button id="rv-csv" type="button">Excel</button><label class="rv-hide"><input type="checkbox" id="rv-hidedone"> დასრულებულის დამალვა</label></div>
       <div id="rv-items"></div><button id="rv-clear" type="button" class="rv-danger">ყველა შენიშვნის წაშლა</button></aside>
      <div id="rv-layer"></div><div id="rv-drag" hidden></div>`;
    document.body.appendChild(ui);
    $('#rv-pen').onclick = () => toggle();
    $('#rv-exit').onclick = () => toggle(false);
    $('#rv-list').onclick = () => panel(true);
    $('#rv-close').onclick = () => panel(false);
    $('#rv-who').oninput = e => localStorage.setItem(WHO, e.target.value.trim());
    $('#rv-copy').onclick = copyAll;
    $('#rv-csv').onclick = csv;
    $('#rv-hidedone').onchange = listItems;
    $('#rv-clear').onclick = () => { if (!load().length) return; if (confirm('ყველა შენიშვნა წაიშლება ამ ბრაუზერიდან. გავაგრძელო?')) { save([]); draw(); } };
    count();
  }
  const count = () => { const n = load().filter(x => !x.done).length; const c = $('#rv-count'); if (c) c.textContent = n || ''; };
  function toggle(v) {
    on = v == null ? !on : v; document.body.classList.toggle('rv-on', on);
    $('#rv-pen').setAttribute('aria-pressed', String(on)); $('#rv-bar').hidden = !on;
    if (!on) { closePop(); closeQM(); panel(false); }
    draw();
  }
  function panel(v) { const p = $('#rv-panel'); p.hidden = !v; if (v) listItems(); }

  /* ---- create notes ---- */
  function add(n) {
    const L = load(); n.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    n.n = (L.reduce((m, x) => Math.max(m, x.n || 0), 0)) + 1; n.page = page(); n.at = new Date().toISOString(); n.who = localStorage.getItem(WHO) || ''; n.done = false; n.text = n.text || '';
    L.push(n); save(L); draw(); return n;
  }
  function pinAt(x, y) {
    const el = under(x, y); const r = el.getBoundingClientRect();
    const n = add({ kind: 'pin', sel: pathOf(el), rx: r.width ? (x - r.left) / r.width : 0, ry: r.height ? (y - r.top) / r.height : 0, sec: sectionOf(el), txt: elText(el) });
    openPop(n.id, true);
  }
  function areaAt(a) {
    const cx = a.x + a.w / 2, cy = a.y + a.h / 2; let el = under(cx, cy);
    // climb to an element that holds the whole box, so the box stays with the section
    while (el.parentElement && el !== document.body) { const r = el.getBoundingClientRect(); if (r.left <= a.x + 2 && r.top <= a.y + 2 && r.right >= a.x + a.w - 2 && r.bottom >= a.y + a.h - 2) break; el = el.parentElement; }
    const r = el.getBoundingClientRect();
    const n = add({ kind: 'area', tag: 'change', sel: pathOf(el), rx: (a.x - r.left) / (r.width || 1), ry: (a.y - r.top) / (r.height || 1), rw: a.w / (r.width || 1), rh: a.h / (r.height || 1), sec: sectionOf(under(cx, cy)), txt: elText(el) });
    openPop(n.id, true);
  }
  function quickMenu(x, y) {
    closeQM(); const el = blockOf(under(x, y)); el.classList.add('rv-hl');
    const m = document.createElement('div'); m.className = 'rv-qm'; m.setAttribute('role', 'menu');
    m.innerHTML = Object.entries(QM).map(([k, v]) => `<button type="button" role="menuitem" data-q="${k}" aria-label="${k === 'up' ? 'კარგია' : k === 'no' ? 'არ მომწონს' : 'კითხვა'}">${v}</button>`).join('') + `<button type="button" role="menuitem" data-q="note" aria-label="კომენტარი">✎</button>`;
    document.body.appendChild(m); place(m, x, y);
    m.onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; const r = el.getBoundingClientRect(); const q = b.dataset.q; closeQM();
      if (q === 'note') { pinAt(Math.min(x, r.right - 4), Math.min(y, r.bottom - 4)); return; }
      add({ kind: 'quick', mark: q, sel: pathOf(el), rx: 1, ry: 0, sec: sectionOf(el), txt: elText(el) }); };
    m._el = el; setTimeout(() => m.querySelector('button').focus(), 0);
  }
  function closeQM() { document.querySelectorAll('.rv-qm').forEach(m => { if (m._el) m._el.classList.remove('rv-hl'); m.remove(); }); }
  function place(box, x, y) { const w = box.offsetWidth, h = box.offsetHeight; box.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px'; box.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + 'px'; }

  /* ---- markers on the page ---- */
  function draw() {
    count(); const layer = $('#rv-layer'); if (!layer) return;
    layer.innerHTML = ''; if (!on) return;
    const pg = page(); const L = load().filter(x => x.page === pg && !(x.done && $('#rv-hidedone') && $('#rv-hidedone').checked));
    L.forEach(n => {
      const el = find(n.sel); if (!el) return; const r = el.getBoundingClientRect(); if (!r.width && !r.height) return;
      const sx = scrollX, sy = scrollY; const d = document.createElement('div');
      if (n.kind === 'area') { d.className = `rv-mark rv-area t-${n.tag}${n.done ? ' done' : ''}`; d.style.cssText = `left:${sx + r.left + n.rx * r.width}px;top:${sy + r.top + n.ry * r.height}px;width:${n.rw * r.width}px;height:${n.rh * r.height}px`; d.innerHTML = `<button type="button" class="rv-num" data-id="${n.id}" aria-label="შენიშვნა ${n.n}">${n.n} · ${TAGS[n.tag] || ''}</button>`; }
      else if (n.kind === 'quick') { d.className = `rv-mark rv-quick${n.done ? ' done' : ''}`; d.style.cssText = `left:${sx + r.right - 14}px;top:${sy + r.top - 10}px`; d.innerHTML = `<button type="button" class="rv-num" data-id="${n.id}" aria-label="შენიშვნა ${n.n}">${QM[n.mark]}</button>`; }
      else { d.className = `rv-mark rv-pin${n.done ? ' done' : ''}`; d.style.cssText = `left:${sx + r.left + n.rx * r.width}px;top:${sy + r.top + n.ry * r.height}px`; d.innerHTML = `<button type="button" class="rv-num" data-id="${n.id}" aria-label="შენიშვნა ${n.n}">${n.n}</button>`; }
      layer.appendChild(d);
    });
    if (openId) { const p = $('.rv-pop'); if (p) posPop(p, openId); }
    if (!$('#rv-panel').hidden) listItems();
  }
  function markerOf(id) { const b = document.querySelector(`.rv-num[data-id="${id}"]`); return b; }

  /* ---- note box ---- */
  function openPop(id, fresh) {
    closePop(); const n = load().find(x => x.id === id); if (!n) return; openId = id;
    const p = document.createElement('div'); p.className = 'rv-pop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'შენიშვნა ' + n.n);
    p.innerHTML = `<div class="rv-ph"><b>${n.n}. ${KIND[n.kind]}${n.kind === 'quick' ? ' ' + QM[n.mark] : ''}</b><span class="rv-sec">${esc(n.sec || '')}</span></div>
      ${n.kind === 'area' ? `<div class="rv-tags" role="group" aria-label="რა ვუყოთ">${Object.entries(TAGS).map(([k, v]) => `<button type="button" data-tag="${k}" aria-pressed="${n.tag === k}" class="t-${k}">${v}</button>`).join('')}</div>` : ''}
      <textarea rows="3" placeholder="შენიშვნა…">${esc(n.text)}</textarea>
      <div class="rv-row"><label><input type="checkbox" class="rv-done"${n.done ? ' checked' : ''}> დასრულდა</label><span class="rv-sp"></span><button type="button" class="rv-del">წაშლა</button><button type="button" class="rv-ok rv-primary">შენახვა</button></div>`;
    document.body.appendChild(p); posPop(p, id); p._fresh = fresh;
    const ta = p.querySelector('textarea'); setTimeout(() => ta.focus(), 0);
    p.querySelectorAll('[data-tag]').forEach(b => b.onclick = () => { upd(id, { tag: b.dataset.tag }); p.querySelectorAll('[data-tag]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    p.querySelector('.rv-done').onchange = e => upd(id, { done: e.target.checked });
    p.querySelector('.rv-del').onclick = () => { save(load().filter(x => x.id !== id)); openId = null; p.remove(); draw(); };
    p.querySelector('.rv-ok').onclick = () => closePop();
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) closePop(); });
  }
  function posPop(p, id) { const m = markerOf(id); const r = m ? m.getBoundingClientRect() : { right: innerWidth / 2, top: innerHeight / 3, bottom: innerHeight / 3 }; const w = p.offsetWidth || 300; let x = r.right + 10, y = r.top - 8; if (x + w > innerWidth - 8) x = Math.max(8, r.left - w - 10); if (innerWidth < 600) { x = 8; y = Math.min(innerHeight - p.offsetHeight - 90, r.bottom + 8); } place(p, x, y); }
  function closePop() {
    const p = $('.rv-pop'); if (!p) { openId = null; return; }
    const id = openId; const ta = p.querySelector('textarea'); const n = load().find(x => x.id === id);
    if (n) { const text = ta.value.trim(); if (!text && p._fresh && n.kind === 'pin') save(load().filter(x => x.id !== id)); else upd(id, { text }); }
    p.remove(); openId = null; draw();
  }
  const upd = (id, patch) => { const L = load(); const n = L.find(x => x.id === id); if (!n) return; Object.assign(n, patch); save(L); count(); if (!$('#rv-panel').hidden) listItems(); };

  /* ---- list, copy, export ---- */
  function listItems() {
    const hide = $('#rv-hidedone').checked; const L = load().filter(x => !(hide && x.done)).sort((a, b) => a.page.localeCompare(b.page) || a.n - b.n);
    const box = $('#rv-items'); if (!L.length) { box.innerHTML = '<p class="rv-empty">შენიშვნა ჯერ არ არის. ჩართე განხილვის რეჟიმი და დააჭირე გვერდის ნებისმიერ ადგილს.</p>'; return; }
    let cur = ''; box.innerHTML = L.map(n => { const h = n.page !== cur ? `<div class="rv-pg">${esc(pageName(n.page))}</div>` : ''; cur = n.page;
      return `${h}<div class="rv-it${n.done ? ' done' : ''}"><input type="checkbox" data-done="${n.id}"${n.done ? ' checked' : ''} aria-label="დასრულდა"><button type="button" class="rv-go" data-go="${n.id}"><b>${n.n}.</b> ${n.kind === 'quick' ? QM[n.mark] + ' ' : n.kind === 'area' ? '[' + (TAGS[n.tag] || '') + '] ' : ''}${esc(n.text || (n.kind === 'quick' ? '' : '(ცარიელი)'))}<span>${esc(n.sec || '')}${n.who ? ' · ' + esc(n.who) : ''}${find(n.sel) || n.page !== page() ? '' : ' · ადგილი ვერ მოიძებნა'}</span></button></div>`; }).join('');
    box.querySelectorAll('[data-done]').forEach(c => c.onchange = () => { upd(c.dataset.done, { done: c.checked }); draw(); });
    box.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  }
  function pageName(p) { return decodeURIComponent(p).replace(/^\//, '#/'); }
  function go(id) {
    const n = load().find(x => x.id === id); if (!n) return; if (innerWidth < 900) panel(false);
    const jump = () => { if (!on) toggle(true); draw(); const el = find(n.sel); if (el) el.scrollIntoView({ block: 'center' }); setTimeout(() => { draw(); openPop(id); const m = markerOf(id); if (m) { m.classList.add('rv-flash'); setTimeout(() => m.classList.remove('rv-flash'), 1200); } }, 250); };
    if (n.page !== page()) { location.hash = '#' + n.page; setTimeout(jump, 700); } else jump();
  }
  const line = n => `${n.n}. [${pageName(n.page)}] ${n.sec || ''}${n.txt && !(n.sec || '').includes(n.txt.split(' · ')[0]) ? ' («' + n.txt + '»)' : ''} — ${KIND[n.kind]}${n.kind === 'area' ? ': ' + TAGS[n.tag] : ''}${n.kind === 'quick' ? ': ' + QM[n.mark] : ''}${n.text ? ' — ' + n.text : ''}${n.who ? ' (' + n.who + ')' : ''}${n.done ? ' ✓' : ''}`;
  function copyAll() {
    const L = load().sort((a, b) => a.page.localeCompare(b.page) || a.n - b.n); if (!L.length) return;
    const text = `GT Analyst — განხილვის შენიშვნები (${L.length}), ${new Date().toISOString().slice(0, 10)}\n\n` + L.map(line).join('\n');
    const done = () => { const b = $('#rv-copy'); b.textContent = 'დაკოპირდა ✓'; setTimeout(() => b.textContent = 'ყველას კოპირება', 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => fallback(text, done)); else fallback(text, done);
  }
  function fallback(text, done) { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove(); }
  function csv() {
    const L = load().sort((a, b) => a.page.localeCompare(b.page) || a.n - b.n); if (!L.length) return;
    const q = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const rows = [['№', 'გვერდი', 'სექცია', 'ელემენტის ტექსტი', 'სახე', 'ნიშანი', 'შენიშვნა', 'ავტორი', 'დასრულდა', 'დრო'], ...L.map(n => [n.n, pageName(n.page), n.sec, n.txt, KIND[n.kind], n.kind === 'area' ? TAGS[n.tag] : n.kind === 'quick' ? QM[n.mark] : '', n.text, n.who, n.done ? 'კი' : 'არა', n.at])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' })); a.download = 'gt-analyst-review-notes.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ---- input: mouse ---- */
  document.addEventListener('mousedown', e => {
    if (!on || e.button !== 0 || isUI(e.target)) return;
    if ($('.rv-pop')) { closePop(); e.preventDefault(); e.stopPropagation(); drag = { skip: true }; return; }
    closeQM(); e.preventDefault(); drag = { x0: e.clientX, y0: e.clientY, moved: false };
  }, true);
  document.addEventListener('mousemove', e => {
    if (!drag || drag.skip) return; const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) > 6) drag.moved = true;
    if (drag.moved) { const b = $('#rv-drag'); b.hidden = false; const x = Math.min(e.clientX, drag.x0), y = Math.min(e.clientY, drag.y0); b.style.cssText = `left:${x}px;top:${y}px;width:${Math.abs(dx)}px;height:${Math.abs(dy)}px`; drag.box = { x, y, w: Math.abs(dx), h: Math.abs(dy) }; }
  }, true);
  document.addEventListener('mouseup', e => {
    if (!drag) return; const d = drag; drag = null; $('#rv-drag').hidden = true; if (d.skip) return;
    if (d.moved && d.box && d.box.w > 12 && d.box.h > 12) areaAt(d.box); else if (!d.moved) pinAt(e.clientX, e.clientY);
  }, true);
  // swallow page clicks while reviewing, so links and buttons don't fire
  document.addEventListener('click', e => { if (on && !isUI(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('contextmenu', e => { if (!on || isUI(e.target)) return; e.preventDefault(); quickMenu(e.clientX, e.clientY); }, true);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.rv-num'); if (b) { e.preventDefault(); openPop(b.dataset.id); } if (!e.target.closest || !e.target.closest('.rv-qm')) { if ($('.rv-qm') && !(e.target.closest && e.target.closest('.rv-qm'))) closeQM(); } });

  /* ---- input: touch (tap = pin, long press = quick marks) ---- */
  document.addEventListener('touchstart', e => {
    if (!on || isUI(e.target) || e.touches.length !== 1) return; const t = e.touches[0];
    lp = { x: t.clientX, y: t.clientY, target: e.target, moved: false, fired: false, tm: setTimeout(() => { lp.fired = true; quickMenu(lp.x, lp.y); }, 550) };
  }, { capture: true, passive: true });
  document.addEventListener('touchmove', e => { if (!lp) return; const t = e.touches[0]; if (Math.hypot(t.clientX - lp.x, t.clientY - lp.y) > 10) { lp.moved = true; clearTimeout(lp.tm); } }, { capture: true, passive: true });
  document.addEventListener('touchend', e => {
    if (!lp) return; const d = lp; lp = null; clearTimeout(d.tm); if (!on || d.moved) return;
    e.preventDefault(); if (d.fired) return; if ($('.rv-pop')) { closePop(); return; } closeQM(); pinAt(d.x, d.y);
  }, { capture: true, passive: false });

  /* ---- keys ---- */
  document.addEventListener('keydown', e => {
    const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName) || (document.activeElement && document.activeElement.isContentEditable);
    if (e.key === 'Escape') { if ($('.rv-pop')) { closePop(); e.stopPropagation(); return; } if ($('.rv-qm')) { closeQM(); return; } if (!$('#rv-panel').hidden) { panel(false); return; } if (on) toggle(false); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'c' || e.key === 'C' || e.key === 'ც') { e.preventDefault(); toggle(); }
  }, true);

  /* ---- keep markers attached while the page moves ---- */
  let raf = 0; const redraw = () => { if (!on) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
  window.addEventListener('resize', redraw); window.addEventListener('scroll', redraw, { passive: true }); window.addEventListener('hashchange', () => { closePop(); closeQM(); setTimeout(redraw, 300); });
  const start = () => { shell(); const v = document.getElementById('view'); if (v) new MutationObserver(() => { if (on && !openId) redraw(); }).observe(v, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

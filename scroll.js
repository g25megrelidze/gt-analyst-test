/* Scrolling for tables and long lists: one page scroll, a header that follows the page,
   sticky first columns, edge fades, Shift+wheel and drag to scroll sideways, back to top. */
(() => {
  'use strict';
  const WRAPS = '.tablewrap, .sheetwrap, .carousel, .dsheet';
  const isRev = () => document.body.classList.contains('rv-on');
  const topOffset = () => { const h = document.querySelector('header.top'); const r = h ? h.getBoundingClientRect() : null; return r && r.bottom > 0 ? Math.round(r.bottom) : 0; };

  function fades(w) {
    const max = w.scrollWidth - w.clientWidth;
    w.classList.toggle('hscroll', max > 2);
    w.classList.toggle('fade-l', w.scrollLeft > 4);
    w.classList.toggle('fade-r', w.scrollLeft < max - 4);
  }
  function stick(w) {
    const t = w.querySelector(':scope > table'); if (!t || !w.classList.contains('tablewrap')) return;
    const first = t.querySelector('tr > *:first-child');
    let left = first ? first.offsetWidth : 0;
    if (t.classList.contains('lib2')) { const two = t.querySelector('thead tr > *:nth-child(2)'); if (two) { t.style.setProperty('--c2', left + 'px'); left += two.offsetWidth; } }
    w.style.setProperty('--stick', left + 'px');
  }

  /* a copy of the header that stays at the top of the screen while the table scrolls under it */
  function floatHead(w) {
    const t = w.querySelector(':scope > table'); const th = t && t.tHead; if (!th) return;
    if (t.offsetHeight < innerHeight * 0.6) { if (w._fh) { w._fh.remove(); w._fh = null; } return; }
    let fh = w._fh;
    if (!fh) {
      fh = document.createElement('div'); fh.className = 'fhead'; fh.setAttribute('aria-hidden', 'true'); document.body.appendChild(fh); w._fh = fh;
      fh.addEventListener('click', e => { const c = e.target.closest('th'); if (!c) return; const i = [...fh.querySelectorAll('th')].indexOf(c); const o = t.tHead.querySelectorAll('th')[i]; if (o) o.click(); setTimeout(() => sync(w), 60); });
    }
    const sig = th.innerHTML + '|' + t.offsetWidth;
    if (fh._sig !== sig) {
      fh._sig = sig; const tb = document.createElement('table'); tb.className = t.className + ' fhead-t'; tb.style.width = t.offsetWidth + 'px';
      const c = th.cloneNode(true); c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
      const src = th.querySelectorAll('th, td'), dst = c.querySelectorAll('th, td');
      src.forEach((s, i) => { const d = dst[i]; if (!d) return; const cs = getComputedStyle(s); d.style.width = s.offsetWidth + 'px'; d.style.minWidth = s.offsetWidth + 'px'; d.style.maxWidth = s.offsetWidth + 'px'; d.style.boxSizing = 'border-box'; if (cs.display === 'none') d.style.display = 'none'; });
      tb.appendChild(c); fh.innerHTML = ''; fh.appendChild(tb);
    }
    sync(w);
  }
  function sync(w) {
    const fh = w._fh; if (!fh) return; const t = w.querySelector(':scope > table'); if (!t || !document.body.contains(w)) { fh.remove(); w._fh = null; return; }
    const top = topOffset(); const r = t.getBoundingClientRect(); const hr = t.tHead.getBoundingClientRect(); const wr = w.getBoundingClientRect();
    const show = hr.top < top && r.bottom > top + hr.height + 20;
    fh.style.display = show ? 'block' : 'none'; if (!show) return;
    fh.style.top = top + 'px'; fh.style.left = wr.left + 'px'; fh.style.width = w.clientWidth + 'px';
    const tb = fh.firstChild; if (tb) tb.style.transform = `translateX(${-w.scrollLeft}px)`;
    fh.classList.toggle('stuck', w.classList.contains('hscroll'));
    fh.style.setProperty('--stick', getComputedStyle(w).getPropertyValue('--stick'));
    if (tb) { const c2 = t.style.getPropertyValue('--c2'); if (c2) tb.style.setProperty('--c2', c2); tb.querySelectorAll('tr > *:first-child, tr > *:nth-child(2)').forEach(c => { c.style.transform = w.classList.contains('hscroll') && (c.cellIndex === 0 || t.classList.contains('lib2')) ? `translateX(${w.scrollLeft}px)` : ''; }); }
  }

  function wire(w) {
    if (w._sc) { fades(w); stick(w); floatHead(w); return; }
    w._sc = true;
    w.addEventListener('scroll', () => { fades(w); sync(w); }, { passive: true });
    // Shift + wheel scrolls sideways (for mice without a side wheel)
    w.addEventListener('wheel', e => { if (!e.shiftKey || w.scrollWidth <= w.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; w.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });
    // drag with the mouse to scroll sideways
    let d = null;
    w.addEventListener('mousedown', e => { if (e.button !== 0 || isRev() || w.scrollWidth <= w.clientWidth + 2 ) return; { const hit = e.target.closest('a, button, input, select, textarea, label, [tabindex], .tipt'); if (hit && hit !== w && w.contains(hit)) return; } d = { x: e.clientX, l: w.scrollLeft, moved: false }; });
    window.addEventListener('mousemove', e => { if (!d) return; const dx = e.clientX - d.x; if (!d.moved && Math.abs(dx) > 5) { d.moved = true; w.classList.add('dragging'); } if (d.moved) { w.scrollLeft = d.l - dx; e.preventDefault(); } });
    window.addEventListener('mouseup', () => { if (!d) return; if (d.moved) { const stop = ev => { ev.stopPropagation(); ev.preventDefault(); }; w.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => w.removeEventListener('click', stop, true), 50); } w.classList.remove('dragging'); d = null; });
    fades(w); stick(w); floatHead(w);
  }
  function scan() { document.querySelectorAll(WRAPS).forEach(wire); document.querySelectorAll('.fhead').forEach(f => { if (![...document.querySelectorAll(WRAPS)].some(w => w._fh === f)) f.remove(); }); }

  /* back to top on long pages */
  function topBtn() {
    let b = document.getElementById('totop');
    if (!b) { b = document.createElement('button'); b.id = 'totop'; b.type = 'button'; b.title = 'ზევით'; b.setAttribute('aria-label', 'გვერდის თავში დაბრუნება'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14l6-6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'; b.onclick = () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); document.body.appendChild(b); }
    b.classList.toggle('on', scrollY > Math.max(900, innerHeight * 1.2));
  }

  let t1 = 0; const later = () => { clearTimeout(t1); t1 = setTimeout(scan, 120); };
  window.addEventListener('scroll', () => { document.querySelectorAll(WRAPS).forEach(w => w._fh && sync(w)); topBtn(); }, { passive: true });
  window.addEventListener('resize', () => { document.querySelectorAll(WRAPS).forEach(w => { if (w._fh) w._fh._sig = ''; }); later(); });
  window.addEventListener('hashchange', () => { document.querySelectorAll('.fhead').forEach(f => f.style.display = 'none'); later(); });
  const start = () => { const v = document.getElementById('view'); if (v) new MutationObserver(later).observe(v, { childList: true, subtree: true }); later(); topBtn(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

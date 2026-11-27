/* AnimalStrike Weapon Sync Editor: drop-in position controls. */
(() => {
  'use strict';
  function install() {
    const host = document.getElementById('position');
    if (!host || host.dataset.positionSliders) return;
    host.dataset.positionSliders = 'pending';
    const node = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text) e.textContent = text;
      return e;
    };
    function mount() {
      const fields = [...host.querySelectorAll('input[type="number"]')];
      if (fields.length !== 3) return false;
      host.dataset.positionSliders = 'enabled';
      host.classList.add('wps');
      const css = node('style');
      css.textContent = `
.wps{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:8px;padding:10px;border:1px solid #53617b;border-radius:10px;background:#10192a;color:#ecedff}
.wps .wps-top,.wps .wps-limits{display:flex;align-items:center;justify-content:space-between;gap:8px}
.wps .wps-top{flex-wrap:wrap}.wps .wps-limits{font-size:11px;color:#c3b9df;font-variant-numeric:tabular-nums}
.wps .wps-row{display:grid;grid-template-columns:1.75rem minmax(0,1fr) minmax(4.5rem,5.1rem) 2rem;align-items:center;gap:7px}
.wps .wps-axis{background:#292042;color:#e0ccff;border-radius:6px;padding:5px 0;text-align:center;font-weight:700}
.wps input[type=number]{width:100%;margin:0;padding:6px 4px;font-variant-numeric:tabular-nums}
.wps input[type=range]{appearance:none;display:block;width:100%;height:28px;padding:0;margin:0;border:0;background:transparent;cursor:ew-resize}
.wps input[type=range]::-webkit-slider-runnable-track{height:5px;border-radius:9px;background:var(--wps-track,#564976)}
.wps input[type=range]::-moz-range-track{height:5px;border-radius:9px;background:var(--wps-track,#564976)}
.wps input[type=range]::-webkit-slider-thumb{appearance:none;width:17px;height:17px;margin-top:-6px;background:#a970ff;border:2px solid #efe1ff;border-radius:50%}
.wps input[type=range]::-moz-range-thumb{width:14px;height:14px;background:#a970ff;border:2px solid #efe1ff;border-radius:50%}
.wps button{padding:4px 6px;min-height:28px}.wps button[aria-pressed=true]{background:#4b2878;border-color:#bc96ff}
.wps :focus-visible{outline:2px solid #dcc5ff;outline-offset:2px}.wps .wps-help{font-size:12px;color:#c3b9df;line-height:1.45}
@media(max-width:370px){.wps .wps-row{gap:4px;grid-template-columns:1.2rem minmax(0,1fr) 4.2rem 1.6rem}}
@media(forced-colors:active){.wps input[type=range]{appearance:auto}}
`;
      document.head.append(css);
      const top = node('div', 'wps-top');
      const title = node('span', '', 'Posisi XYZ (m)');
      const precision = node('button', '', 'Presisi');
      precision.type = 'button'; precision.setAttribute('aria-pressed', 'false');
      top.append(title, precision); host.prepend(top);
      const hint = node('small', 'wps-help');
      let fine = false, writing = false;
      const fmt = n => String(Number(n.toFixed(3)));
      const fire = (number, value) => {
        writing = true;
        try {
          number.value = String(value);
          number.dispatchEvent(new Event('input', {bubbles:true}));
        } finally { writing = false; }
      };
      const rows = fields.map((number, i) => {
        const axis = 'XYZ'[i], row = node('div', 'wps-row'), left = node('span', 'wps-axis', axis);
        const controls = node('div', 'wps-track');
        const range = node('input'); range.type = 'range'; range.step = number.step || '0.001';
        range.setAttribute('aria-label', `Geser posisi ${axis} dalam meter`);
        const limits = node('div', 'wps-limits'), lower = node('span'), upper = node('span');
        limits.setAttribute('aria-hidden', 'true'); limits.append(lower, upper); controls.append(range, limits);
        const zero = node('button', '', '0'); zero.type = 'button'; zero.title = `Nolkan ${axis}`;
        zero.setAttribute('aria-label', `Nolkan posisi ${axis}`);
        const min = number.min === '' ? -4 : Number(number.min), max = number.max === '' ? 4 : Number(number.max);
        const step = Number(range.step) || .001;
        let last, anchor = 0, drag = false;
        function bounds(value) {
          const half = fine ? .05 : Math.max(.5, Math.ceil(Math.abs(value) * 2) / 2);
          const center = fine ? anchor : 0;
          const origin = Number.isFinite(min) ? min : 0;
          const snap = n => +(origin + Math.round((n - origin) / step) * step).toFixed(9);
          const lo = Math.max(min, snap(center - half)), hi = Math.min(max, snap(center + half));
          range.min = String(lo); range.max = String(hi);
          lower.textContent = fmt(lo); upper.textContent = fmt(hi);
        }
        function paint(value) {
          range.value = String(value);
          range.setAttribute('aria-valuetext', `${fmt(value)} meter`);
          const lo = Number(range.min), hi = Number(range.max);
          const pct = v => Math.min(100, Math.max(0, (v-lo)/Math.max(step,hi-lo)*100));
          const a = pct(fine ? anchor : 0), b = pct(value);
          range.style.setProperty('--wps-track', `linear-gradient(to right,#564976 ${Math.min(a,b)}%,#a970ff ${Math.min(a,b)}%,#a970ff ${Math.max(a,b)}%,#564976 ${Math.max(a,b)}%)`);
        }
        function sync(force = false) {
          if (!force && last === number.value) return;
          last = number.value;
          if (last === '' || !number.validity.valid) return;
          const value = Number(last);
          if (!Number.isFinite(value)) return;
          if (force || (!drag && !writing)) { anchor = value; bounds(value); }
          paint(value);
        }
        range.addEventListener('pointerdown', () => {drag = true;});
        for (const event of ['pointerup','pointercancel','lostpointercapture']) {
          range.addEventListener(event, () => {drag = false;});
        }
        window.addEventListener('pointerup', () => {drag = false;});
        window.addEventListener('pointercancel', () => {drag = false;});
        range.addEventListener('input', () => {fire(number, range.value); sync();});
        zero.addEventListener('click', () => {fire(number, 0); sync(true);});
        number.addEventListener('input', () => sync());
        row.append(left, controls, number, zero); host.append(row); sync(true);
        return sync;
      });
      host.append(hint);
      const updateHint = () => { hint.textContent = fine
        ? 'Presisi: geser hingga 5 cm dari posisi saat mode diaktifkan. Kolom angka tetap bisa dipakai.'
        : 'Geser untuk melihat perubahan langsung. Ketik angka untuk posisi pasti, atau klik 0 untuk mereset satu sumbu.'; };
      updateHint();
      precision.addEventListener('click', () => {
        fine = !fine;
        precision.setAttribute('aria-pressed', String(fine));
        rows.forEach(sync => sync(true)); updateHint();
      });
      const refresh = () => {
        if (!host.isConnected) return;
        for (const sync of rows) sync();
        requestAnimationFrame(refresh);
      };
      requestAnimationFrame(refresh);
      return true;
    }
    if (!mount()) {
      const observer = new MutationObserver(() => {
        if (host.querySelectorAll('input[type="number"]').length === 3) { observer.disconnect(); mount(); }
      });
      observer.observe(host, {childList:true});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, {once:true});
  else install();
})();

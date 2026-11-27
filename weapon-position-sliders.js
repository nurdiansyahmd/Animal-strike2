/* Position sliders for AnimalStrike Weapon Sync Editor. */
(() => {
  'use strict';
  const host = document.getElementById('position');
  if (!host || host.dataset.positionSliders) return;
  host.dataset.positionSliders = 'enabled';
  const axes = ['X', 'Y', 'Z'];
  const mount = () => {
    const numbers = [...host.querySelectorAll('input[type="number"]')];
    if (numbers.length !== 3) return false;
    host.style.cssText += ';display:grid;grid-template-columns:1fr;gap:6px;';
    const rows = numbers.map((number, i) => {
      const row = document.createElement('label');
      row.style.cssText = 'display:grid;grid-template-columns:1.5rem minmax(0,1fr) 5.2rem;align-items:center;gap:8px;margin:0';
      const axis = document.createElement('span');
      axis.textContent = axes[i];
      const range = document.createElement('input');
      range.type = 'range';
      range.min = number.min || '-4';
      range.max = number.max || '4';
      range.step = number.step || '0.001';
      range.style.cssText = 'width:100%;margin:0;padding:0;accent-color:#76d7f0;';
      range.setAttribute('aria-label', `Geser posisi ${axes[i]} (meter)`);
      let last = null;
      const sync = () => {
        if (last === number.value) return;
        last = number.value;
        if (last !== '' && number.validity.valid) {
          range.value = last;
          range.setAttribute('aria-valuetext', `${last} meter`);
        }
      };
      range.addEventListener('input', () => {
        number.value = range.value;
        number.dispatchEvent(new Event('input', {bubbles:true}));
        sync();
      });
      number.addEventListener('input', sync);
      row.append(axis, range, number);
      host.append(row);
      sync();
      return sync;
    });
    // Existing pose switches, reset, and mouse controls assign .value directly.
    const refresh = () => {
      if (!host.isConnected) return;
      rows.forEach(sync => sync());
      requestAnimationFrame(refresh);
    };
    requestAnimationFrame(refresh);
    return true;
  };
  if (!mount()) {
    const watch = new MutationObserver(() => {
      if (host.querySelectorAll('input[type="number"]').length === 3) {
        watch.disconnect();
        mount();
      }
    });
    watch.observe(host, {childList:true});
  }
})();

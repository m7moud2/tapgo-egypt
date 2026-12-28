(() => {
  'use strict';

  const form = document.getElementById('fare-sim');
  if (!form) return;

  const modeEl = document.getElementById('sim-mode');
  const bandEl = document.getElementById('sim-band');
  const discountEl = document.getElementById('sim-discount');
  const outRoute = document.getElementById('pass-route');
  const outTier = document.getElementById('pass-tier');
  const outPrice = document.getElementById('pass-price');
  const outCode = document.getElementById('pass-code');
  const outTimer = document.getElementById('pass-timer');
  const outBar = document.getElementById('pass-bar');
  const refreshBtn = document.getElementById('pass-refresh');

  const routeNames = {
    metro: 'مترو الأنفاق',
    'metro-mono': 'مترو + مونوريل',
    'metro-brt': 'مترو + أتوبيس ترددي (BRT)',
  };

  // Illustrative relative estimates strictly for interactive UI demo
  const baseEstimates = {
    metro: { s1: 8, s2: 12, s3: 18 },
    'metro-mono': { s1: 18, s2: 24, s3: 30 },
    'metro-brt': { s1: 15, s2: 20, s3: 26 },
  };

  const qrCells = [...document.querySelectorAll('.qr-cell')];
  let secondsLeft = 30;
  let tokenSeed = 1042;

  const renderQr = (seed) => {
    const code = `TG-${String(seed).padStart(4, '0')}-${String((seed * 37) % 97).padStart(2, '0')}`;
    if (outCode) outCode.textContent = code;
    qrCells.forEach((cell, i) => {
      // Keep 3 corner finder clusters lit for recognizable QR-demo look
      const row = Math.floor(i / 5);
      const col = i % 5;
      const isCorner = (row === 0 && col === 0) || (row === 0 && col === 4) || (row === 4 && col === 0);
      const on = isCorner || ((seed + i * 7 + row * 13 + col * 3) % 3 !== 0);
      cell.classList.toggle('is-on', on);
    });
  };

  const updatePass = () => {
    const mode = modeEl.value;
    const band = bandEl.value;
    const halfOff = discountEl.checked;
    const base = baseEstimates[mode]?.[band] ?? 10;
    const finalDemo = halfOff ? base / 2 : base;

    outRoute.textContent = routeNames[mode] || routeNames.metro;
    outTier.textContent = halfOff ? 'طالب / كبار سن (خصم 50%)' : 'تذكرة عادية';
    outPrice.textContent = `${finalDemo % 1 === 0 ? finalDemo : finalDemo.toFixed(1)} ج.م (مثال تقديري)`;
  };

  const refreshToken = () => {
    tokenSeed = 1000 + Math.floor(Math.random() * 8999);
    secondsLeft = 30;
    renderQr(tokenSeed);
    updateTimerUI();
  };

  const updateTimerUI = () => {
    if (outTimer) outTimer.textContent = `00:${String(secondsLeft).padStart(2, '0')}`;
    if (outBar) outBar.style.inlineSize = `${(secondsLeft / 30) * 100}%`;
  };

  [modeEl, bandEl, discountEl].forEach((el) => el?.addEventListener('change', updatePass));
  refreshBtn?.addEventListener('click', refreshToken);

  updatePass();
  renderQr(tokenSeed);
  updateTimerUI();

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion) {
    setInterval(() => {
      secondsLeft -= 1;
      if (secondsLeft <= 0) refreshToken();
      else updateTimerUI();
    }, 1000);
  }
})();

(() => {
  'use strict';

  const slides = [...document.querySelectorAll('[data-slide]')];
  if (!slides.length) return;

  const prevBtn = document.getElementById('prev-slide');
  const nextBtn = document.getElementById('next-slide');
  const counter = document.getElementById('slide-counter');
  const progress = document.getElementById('deck-progress');
  const printBtn = document.getElementById('print-deck');
  const fabPrintBtn = document.getElementById('fab-print-btn');
  let index = 0;

  const render = () => {
    slides.forEach((s, i) => { s.hidden = i !== index; });
    if (counter) counter.textContent = `${index + 1} / ${slides.length}`;
    if (progress) progress.style.inlineSize = `${((index + 1) / slides.length) * 100}%`;
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === slides.length - 1;
  };

  prevBtn?.addEventListener('click', () => { if (index > 0) { index -= 1; render(); } });
  nextBtn?.addEventListener('click', () => { if (index < slides.length - 1) { index += 1; render(); } });
  printBtn?.addEventListener('click', () => window.print());
  fabPrintBtn?.addEventListener('click', () => window.print());

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' && index < slides.length - 1) { index += 1; render(); }
    if (e.key === 'ArrowRight' && index > 0) { index -= 1; render(); }
    if (e.key === 'Home') { index = 0; render(); }
    if (e.key === 'End') { index = slides.length - 1; render(); }
  });

  render();
})();

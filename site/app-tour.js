// Keep the hardware still. Crossfade screens and ease Dash between positions.
(() => {
  const track = document.querySelector('[data-scroll-tour]');
  if (!track) return;
  const screens = [...track.querySelectorAll('[data-tour-screen]')];
  const copies = [...track.querySelectorAll('[data-tour-copy]')];
  const stage = track.querySelector('.tour-stage');
  const guide = track.querySelector('.tour-guide');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = -1;
  let scheduled = false;
  let guideAnimation;
  let revision = 0;

  // Layer the real screenshots so outgoing and incoming screens overlap.
  screens.forEach((screen) => {
    screen.hidden = false;
    screen.setAttribute('aria-hidden', 'true');
    screen.loading = 'eager';
  });
  track.classList.add('is-scroll-ready');

  async function changeScene(next) {
    const initial = current === -1;
    current = next;
    const version = ++revision;
    screens.forEach((screen, index) => {
      screen.classList.toggle('is-active', index === next);
      screen.setAttribute('aria-hidden', String(index !== next));
    });
    guideAnimation?.cancel();

    if (!initial && !reduced.matches) {
      guideAnimation = guide.animate(
        [{ opacity: getComputedStyle(guide).opacity, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(3px)' }],
        { duration: 280, easing: 'ease-in', fill: 'forwards' }
      );
      try { await guideAnimation.finished; } catch { return; }
      if (version !== revision) return;
    }
    copies.forEach((copy, index) => { copy.hidden = index !== next; });
    stage.dataset.side = next % 2 ? 'left' : 'right';
    if (!initial && !reduced.matches) {
      guideAnimation = guide.animate(
        [{ opacity: 0, filter: 'blur(3px)', translate: `${next % 2 ? '-12px' : '12px'} 0` }, { opacity: 1, filter: 'blur(0px)', translate: '0 0' }],
        { duration: 760, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
      );
    }
  }

  function update() {
    scheduled = false;
    const bounds = track.getBoundingClientRect();
    const distance = Math.max(1, bounds.height - window.innerHeight);
    const progress = Math.max(0, Math.min(1, -bounds.top / distance));
    const position = progress * (screens.length - 1);
    const next = Math.round(position);
    // A small dead zone prevents flickering when reversing near a boundary.
    if (current >= 0 && Math.abs(position - current) < .58) return;
    if (next !== current) changeScene(next);
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  update();
})();

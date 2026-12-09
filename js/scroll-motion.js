/* Scroll transitions between the real AioLM screenshots. */
(() => {
  'use strict';
  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = value => value * value * (3 - 2 * value);
  window.setupMainMotion = root => {
    document.documentElement.classList.add('has-js');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const printMedia = window.matchMedia('print');
    const reels = Array.from(root.querySelectorAll('[data-screen-reel]'), element => ({ element, progress: undefined, still: undefined }));
    let frame = 0;
    let disposed = false;
    let printing = printMedia.matches;
    const render = () => {
      frame = 0;
      if (disposed) return;
      const viewport = window.innerHeight;
      const still = printing || reduced.matches;
      document.documentElement.classList.toggle('reduced-motion', reduced.matches);
      for (const scene of reels) {
        const reel = scene.element;
        const rect = reel.closest('.portfolio-project').getBoundingClientRect();
        if (!rect.height || (!printing && (rect.bottom < 0 || rect.top > viewport))) continue;
        const mediaRect = reel.parentElement.getBoundingClientRect();
        const reelRect = reel.getBoundingClientRect();
        // Use the image's natural position, so sticky positioning cannot stall progress.
        const imageTop = rect.top + reelRect.top - mediaRect.top;
        const transition = smooth(clamp((viewport * .65 - imageTop) / (viewport * .5)));
        if (transition === scene.progress && still === scene.still) continue;
        scene.progress = transition;
        scene.still = still;
        const [first, second] = reel.children;
        reel.classList.toggle('is-switching', !still && transition > 0 && transition < 1);
        reel.style.setProperty('--screen-progress', String(transition));
        if (still) {
          first.style.opacity = '1'; second.style.opacity = '1';
          first.style.transform = 'none'; second.style.transform = 'none';
          first.style.clipPath = 'none'; second.style.clipPath = 'none';
        } else {
          first.style.opacity = transition >= 1 ? '0' : String(1 - transition * .35);
          second.style.opacity = transition > 0 ? '1' : '0';
          first.style.transform = `translate3d(0,${-transition * 24}px,0) rotateX(${transition * 10}deg) scale(${1 - transition * .06})`;
          second.style.transform = 'none';
          second.style.clipPath = `inset(0 ${(1 - transition) * 100}% 0 0)`;
        }
      }
    };
    const schedule = () => { if (!frame && !disposed) frame = requestAnimationFrame(render); };
    const beforePrint = () => { cancelAnimationFrame(frame); printing = true; render(); };
    const afterPrint = () => { printing = false; schedule(); };
    const syncPrintMedia = () => { if (printMedia.matches) beforePrint(); else afterPrint(); };
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', afterPrint);
    printMedia.addEventListener('change', syncPrintMedia);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    root.addEventListener('toggle', schedule, true);
    reduced.addEventListener('change', schedule);
    document.fonts.ready.then(schedule);
    schedule();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('beforeprint', beforePrint);
      window.removeEventListener('afterprint', afterPrint);
      printMedia.removeEventListener('change', syncPrintMedia);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      root.removeEventListener('toggle', schedule, true);
      reduced.removeEventListener('change', schedule);
    };
  };
})();

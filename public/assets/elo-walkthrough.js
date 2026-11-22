(() => {
  const demo = document.querySelector('[data-elo-demo]');
  if (!demo) return;

  const scenes = Array.from(demo.querySelectorAll('[data-demo-scene]'));
  const steps = Array.from(demo.querySelectorAll('[data-demo-step]'));
  const toggle = demo.querySelector('[data-demo-toggle]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const durations = [3200, 4200, 2600];
  let current = 0;
  let playing = !reducedMotion.matches;
  let onScreen = false;
  let timer = null;
  let startedAt = 0;
  let remaining = durations[0];

  function stopClock() {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;
    remaining = Math.max(0, remaining - (performance.now() - startedAt));
  }

  function updatePlayback() {
    const finished = current === scenes.length - 1;
    toggle.textContent = finished ? '重播演示' : playing ? '暂停演示' : '播放演示';
    if (!playing || !onScreen || document.hidden || finished) {
      stopClock();
      return;
    }
    if (timer !== null) return;
    startedAt = performance.now();
    timer = setTimeout(() => {
      timer = null;
      show(current + 1);
    }, remaining);
  }

  function show(index) {
    stopClock();
    current = index;
    remaining = durations[index] ?? 0;
    scenes.forEach((scene, i) => { scene.hidden = i !== index; });
    steps.forEach((step, i) => {
      if (i === index) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    updatePlayback();
  }

  steps.forEach((step, index) => {
    step.addEventListener('click', () => {
      playing = false;
      show(index);
    });
  });

  demo.querySelectorAll('[data-demo-advance]').forEach(button => {
    button.addEventListener('focus', () => {
      playing = false;
      updatePlayback();
    });
    button.addEventListener('click', () => {
      const next = Number(button.dataset.demoAdvance);
      playing = next === 2;
      show(next);
      steps[current].focus({ preventScroll: true });
    });
  });

  toggle.addEventListener('click', () => {
    if (current === scenes.length - 1) {
      playing = true;
      show(0);
      return;
    }
    playing = !playing;
    updatePlayback();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.intersectionRatio >= 0.28;
      updatePlayback();
    }, { threshold: [0, 0.28] }).observe(demo);
  } else {
    onScreen = true;
    playing = false;
  }
  document.addEventListener('visibilitychange', updatePlayback);
  reducedMotion.addEventListener('change', ({ matches }) => {
    if (matches) playing = false;
    updatePlayback();
  });
  demo.dataset.ready = '';
  updatePlayback();
})();

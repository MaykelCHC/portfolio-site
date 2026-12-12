(() => {
  const root = document.documentElement;
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const motionToggle = document.querySelector('.ambient-motion-toggle');
  const motionLabel = motionToggle?.querySelector('[data-motion-label]');
  const capabilities = document.querySelector('.capabilities-section');
  const nodes = capabilities ? [...capabilities.querySelectorAll('.capability-node')] : [];
  const approachSteps = [...document.querySelectorAll('.approach-steps')];
  const ambientSections = [...document.querySelectorAll('.hero, .founders-section, .contact-section')];
  let userPaused = false;
  let viewportEffectsStarted = false;

  function clearNodeHighlight() {
    nodes.forEach((node) => node.classList.remove('is-near'));
    if (capabilities) {
      capabilities.style.removeProperty('--network-glow-x');
      capabilities.style.removeProperty('--network-glow-y');
    }
  }

  function updateMotionControl() {
    if (!motionToggle || !motionLabel) return;
    const paused = root.classList.contains('ambient-motion-paused');
    motionLabel.textContent = paused
      ? motionToggle.dataset.labelPaused
      : motionToggle.dataset.labelRunning;
  }

  function setupViewportEffects() {
    if (viewportEffectsStarted) return;
    viewportEffectsStarted = true;

    if ('IntersectionObserver' in window) {
      const viewportObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.target.matches('.approach-steps')) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
            return;
          }
          entry.target.classList.toggle('ambient-in-view', entry.isIntersecting);
        });
      }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });

      [...ambientSections, ...approachSteps].forEach((element) => viewportObserver.observe(element));
      return;
    }

    approachSteps.forEach((steps) => steps.classList.add('is-visible'));
  }

  function applyMotionPreference() {
    if (motionPreference.matches) {
      root.classList.remove('ambient-motion-enabled', 'ambient-motion-paused');
      if (motionToggle) motionToggle.hidden = true;
      clearNodeHighlight();
      return;
    }

    root.classList.add('ambient-motion-enabled');
    root.classList.toggle('ambient-motion-paused', userPaused);
    if (motionToggle) motionToggle.hidden = false;
    updateMotionControl();
    setupViewportEffects();
  }

  motionToggle?.addEventListener('click', () => {
    userPaused = !userPaused;
    root.classList.toggle('ambient-motion-paused', userPaused);
    if (userPaused) clearNodeHighlight();
    updateMotionControl();
  });

  applyMotionPreference();
  if (motionPreference.addEventListener) {
    motionPreference.addEventListener('change', applyMotionPreference);
  } else {
    motionPreference.addListener(applyMotionPreference);
  }

  if (!capabilities || !nodes.length || !finePointer.matches) return;

  let bounds = null;
  let pointerX = 0;
  let pointerY = 0;
  let pointerActive = false;
  let geometryDirty = false;
  let frame = 0;

  function updateNetwork() {
    frame = 0;
    if (!pointerActive || userPaused || motionPreference.matches || !bounds) return;

    if (geometryDirty) {
      bounds = capabilities.getBoundingClientRect();
      geometryDirty = false;
    }

    const x = Math.max(0, Math.min(1, (pointerX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (pointerY - bounds.top) / bounds.height));
    capabilities.style.setProperty('--network-glow-x', `${(x * 100).toFixed(1)}%`);
    capabilities.style.setProperty('--network-glow-y', `${(y * 100).toFixed(1)}%`);

    let nearestNode = null;
    let nearestDistance = 0.0144;
    nodes.forEach((node) => {
      const dx = x - Number(node.dataset.x);
      const dy = y - Number(node.dataset.y);
      const distance = dx * dx + dy * dy;
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestNode = node;
      }
    });
    nodes.forEach((node) => node.classList.toggle('is-near', node === nearestNode));
  }

  function queueNetworkUpdate() {
    if (!frame) frame = window.requestAnimationFrame(updateNetwork);
  }

  capabilities.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch' || userPaused || motionPreference.matches) return;
    bounds = capabilities.getBoundingClientRect();
    pointerActive = true;
    pointerX = event.clientX;
    pointerY = event.clientY;
    queueNetworkUpdate();
  }, { passive: true });

  capabilities.addEventListener('pointermove', (event) => {
    if (!pointerActive || userPaused || motionPreference.matches || event.pointerType === 'touch') return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    queueNetworkUpdate();
  }, { passive: true });

  capabilities.addEventListener('pointerleave', () => {
    pointerActive = false;
    bounds = null;
    clearNodeHighlight();
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (!pointerActive) return;
    geometryDirty = true;
    queueNetworkUpdate();
  }, { passive: true });

  window.addEventListener('scroll', () => {
    if (!pointerActive) return;
    geometryDirty = true;
    queueNetworkUpdate();
  }, { passive: true });
})();

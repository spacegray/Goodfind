(() => {
  const cover = document.querySelector('.brand-cover');
  if (cover && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      cover.classList.toggle('cover-in-view', entry.isIntersecting);
    });
    observer.observe(cover);
  }

  const navigation = document.querySelector('.section-jumps');
  const sections = Array.from(document.querySelectorAll('.brand-book > section'));
  const step = navigation.querySelector('[data-jump="step"]');
  const topButton = navigation.querySelector('[data-jump="top"]');
  const bottomButton = navigation.querySelector('[data-jump="bottom"]');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let goingUp = false;

  function pageEnd() {
    return document.documentElement.scrollHeight - document.documentElement.clientHeight;
  }

  function updateNavigation() {
    const atTop = window.scrollY <= 2;
    const atBottom = window.scrollY >= pageEnd() - 2;
    if (atBottom) goingUp = true;
    if (atTop) goingUp = false;
    const label = goingUp ? 'Previous section' : 'Next section';
    step.dataset.direction = goingUp ? 'up' : 'down';
    step.title = label;
    step.setAttribute('aria-label', label);
    topButton.disabled = atTop;
    bottomButton.disabled = atBottom;
    navigation.hidden = atTop && atBottom;
  }

  navigation.addEventListener('click', event => {
    const button = event.target.closest('[data-jump]');
    if (!button) return;
    const end = pageEnd();
    let target = button === topButton ? 0 : end;
    if (button === step) {
      const positions = sections.map(section => section.getBoundingClientRect().top + window.scrollY - 16);
      target = goingUp
        ? positions.reverse().find(y => y < window.scrollY - 3) ?? 0
        : positions.find(y => y > window.scrollY + 3) ?? end;
    }
    window.scrollTo({top: target, behavior: motion.matches ? 'instant' : 'smooth'});
  });
  window.addEventListener('scroll', updateNavigation, {passive: true});
  window.addEventListener('resize', updateNavigation);
  window.addEventListener('pageshow', updateNavigation);
  updateNavigation();

  const brief = document.querySelector('#brief');
  if (typeof brief.showModal !== 'function') return;
  const form = brief.querySelector('form');
  let opener;
  for (const trigger of document.querySelectorAll('[data-open-brief]')) {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', brief.id);
    trigger.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = trigger;
      brief.showModal();
      form.elements.name.focus();
    });
  }
  brief.querySelector('[data-close-brief]').addEventListener('click', () => brief.close());
  brief.addEventListener('close', () => opener?.focus());
  form.addEventListener('formdata', ({formData}) => {
    const lines = [formData.get('message').trim()];
    for (const [key, label] of Object.entries({audience:'Audience and goals', stage:'Project stage', timeline:'Target timeline', constraints:'Planning notes'})) {
      const value = formData.get(key)?.trim();
      if (value) lines.push(label + ': ' + value);
      formData.delete(key);
    }
    formData.set('message', lines.join('\n\n'));
  });
})();

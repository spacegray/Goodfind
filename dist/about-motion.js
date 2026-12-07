if ('IntersectionObserver' in window) {
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('in-view', entry.isIntersecting);
    }
  });
  document.querySelectorAll('.about-cover, .origin-heading h2').forEach(element => {
    entrance.observe(element);
  });
}

const board = document.querySelector('.look-board');
const slides = Array.from(board.querySelectorAll('.look-slide'));
const dots = Array.from(board.querySelectorAll('[data-look]'));
const rotation = board.querySelector('[data-rotation]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let active = 0;
let playing = !reduced.matches;
let visible = false;
let hovering = false;
let firstChange = true;
let timer;

function scheduleLook() {
  rotation.textContent = playing ? 'Pause' : 'Play';
  rotation.setAttribute('aria-label', playing ? 'Pause automatic looks' : 'Play automatic looks');
  if (!playing || !visible || hovering || document.hidden) {
    clearTimeout(timer);
    timer = undefined;
    return;
  }
  if (timer === undefined) {
    timer = setTimeout(() => {
      timer = undefined;
      showLook((active + 1) % slides.length);
    }, firstChange ? 1600 : 6500);
  }
}

function showLook(index) {
  if (index !== active) firstChange = false;
  active = index;
  slides.forEach((slide, i) => {
    slide.inert = i !== active;
    slide.toggleAttribute('data-current', i === active);
    slide.hidden = false;
    if (i === active) dots[i].setAttribute('aria-current', 'true');
    else dots[i].removeAttribute('aria-current');
  });
  board.querySelector('[data-look-name]').textContent = dots[index].dataset.title;
  scheduleLook();
}

dots.forEach((button, index) => {
  button.addEventListener('click', () => {
    playing = false;
    showLook(index);
  });
});
rotation.addEventListener('click', () => {
  playing = !playing;
  scheduleLook();
});
board.addEventListener('focusin', event => {
  if (event.target === rotation) return;
  playing = false;
  scheduleLook();
});
// Let the photos rotate under a resting pointer. Hold the current look while a link or control is targeted.
board.addEventListener('pointerover', event => {
  if (event.pointerType !== 'mouse') return;
  hovering = Boolean(event.target.closest('a, button'));
  scheduleLook();
});
board.addEventListener('pointerleave', () => {
  hovering = false;
  scheduleLook();
});
reduced.addEventListener('change', () => {
  if (reduced.matches) playing = false;
  scheduleLook();
});
document.addEventListener('visibilitychange', scheduleLook);
board.querySelector('.look-controls').hidden = false;
showLook(0);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= 0.1;
    scheduleLook();
  }, {threshold:0.1}).observe(board);
} else {
  visible = true;
  scheduleLook();
}

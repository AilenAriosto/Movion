// ============================================
// MOVION - Main JavaScript
// ============================================

'use strict';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Hamburger / mobile menu ----
const hamburger = document.querySelector('.hamburger');
const closeMenu = document.querySelector('.close');
const mobileMenu = document.getElementById('mobile-menu');


function setMenuOpen(open) {
  hamburger.setAttribute('aria-expanded', String(open));
  closeMenu.setAttribute('aria-expanded', String(open));

  mobileMenu.classList.toggle('is-open', open);
  document.body.classList.toggle('menu-open', open);
}

if (hamburger && closeMenu && mobileMenu) {
  hamburger.addEventListener('click', () => {
    setMenuOpen(true);
  });

  closeMenu.addEventListener('click', () => {
    setMenuOpen(false);
  });

  mobileMenu.addEventListener('click', e => {
    if (e.target.closest('a')) setMenuOpen(false);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') setMenuOpen(false);
  });

  window.matchMedia('(min-width: 768px)').addEventListener('change', e => {
    if (e.matches) setMenuOpen(false);
  });
}

function animateCounter(el, target, suffix) {
  const duration = 1800;
  const start = performance.now();
  const isDecimal = target % 1 !== 0;

  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    const current = target * ease;

    if (isDecimal) {
      el.textContent = current.toFixed(1) + suffix;
    } else {
      el.textContent = Math.round(current).toLocaleString() + suffix;
    }

    if (progress < 1) requestAnimationFrame(update);
  }

  requestAnimationFrame(update);
}

function parseStatValue(text) {
  const cleaned = text.trim().replace(/,/g, '');
  const match = cleaned.match(/([\d.]+)\s*([KMB]?)/i);
  if (!match) return { value: 0, suffix: '' };

  const num = parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  let suffix = '';

  if (unit === 'K') { suffix = 'K'; }
  else if (unit === 'M') { suffix = ' M'; }
  else if (unit === 'B') { suffix = 'B'; }

  return { value: num, suffix };
}

if (!prefersReducedMotion) {
  const statsObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      const valueEl = entry.target.querySelector('.stats__value');
      if (valueEl && !valueEl.dataset.animated) {
        valueEl.dataset.animated = 'true';
        const { value, suffix } = parseStatValue(valueEl.textContent);
        animateCounter(valueEl, value, suffix);
      }
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.3 });

  document.querySelectorAll('.stats__item').forEach(item => {
    statsObserver.observe(item);
  });
}

document.querySelectorAll('a[href="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => e.preventDefault());
});

const header = document.querySelector('.header');
if (header) {
  const handleScroll = () => {
    if (window.scrollY > 60) {
      header.style.background = 'rgba(0,0,0,0.9)';
      header.style.backdropFilter = 'blur(12px)';
      header.style.transition = 'background 0.3s ease';
    } else {
      header.style.background = 'transparent';
      header.style.backdropFilter = 'none';
    }
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
}



// ------------------------------Login 
// ---------------------------------------
// ----------------------------------------
(() => {
  const showcase = document.querySelector('.showcase');
  if (!showcase) return;

  const INTERVAL = 3000;
  const mobile = window.matchMedia('(max-width: 767px)');

  let timer = null;
  let busy = false;
  let fallback = null;

  function getDuration() {
    const v = getComputedStyle(showcase).getPropertyValue('--duration').trim();
    return v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000;
  }

  function updateDistances() {
    const items = Array.from(showcase.children);
    const featured = items.findIndex((el) => el.classList.contains('is-featured'));
    if (featured < 0) return;
    items.forEach((el, i) => el.style.setProperty('--d', Math.abs(i - featured)));
  }

  function withoutTransitions(fn) {
    showcase.classList.add('is-resetting');
    fn();
    void showcase.offsetWidth; 
    showcase.classList.remove('is-resetting');
  }

  function finish() {
    if (!busy) return;
    clearTimeout(fallback);
    showcase.removeEventListener('transitionend', onEnd);

    withoutTransitions(() => {
      showcase.classList.remove('is-shifting');
      showcase.append(showcase.firstElementChild);
      updateDistances();
    });
    busy = false;
  }

  function onEnd(e) {
    if (e.target === showcase && e.propertyName === 'transform') finish();
  }

  function step() {
    if (busy) return;
    busy = true;

    const current = showcase.querySelector('.is-featured');
    const next = current && current.nextElementSibling;
    if (next) {
      current.classList.remove('is-featured');
      next.classList.add('is-featured');
    }

    updateDistances();
    showcase.classList.add('is-shifting');

    showcase.addEventListener('transitionend', onEnd);
    fallback = setTimeout(finish, getDuration() + 150); // respaldo (pestaña en segundo plano, etc.)
  }

  function sync() {
    const shouldRun = !mobile.matches && !document.hidden;
    if (shouldRun && !timer) timer = setInterval(step, INTERVAL);
    if (!shouldRun && timer) { clearInterval(timer); timer = null; }
  }

  mobile.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);

  withoutTransitions(updateDistances); // estado inicial sin animar
  sync();
})();


//---------------- JS actor slider

(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function init(root) {
    const track = root.querySelector('.castCarousel__track');
    const next = root.querySelector('.castCarousel__next');
    if (!track || !next) return;

    const behavior = () => (reduceMotion.matches ? 'auto' : 'smooth');
    const atEnd = () => track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;

    function sync() {
      const end = atEnd();
      next.dataset.end = String(end);
      next.setAttribute('aria-label', end ? 'Back to first cast member' : 'Show more cast');
    }

    next.addEventListener('click', () => {
      if (atEnd()) {
        track.scrollTo({ left: 0, behavior: behavior() });
        return;
      }
      const [first, second] = track.children;
      const step = second ? second.offsetLeft - first.offsetLeft : track.clientWidth;
      track.scrollBy({ left: step, behavior: behavior() });
    });

    track.addEventListener('scroll', sync, { passive: true });
    new ResizeObserver(sync).observe(track);
    sync();
  }

  document.querySelectorAll('.castCarousel').forEach(init);
})();


//  ------------------------ JS Trailer movie  
(() => {
  document.querySelectorAll('.movieTrailer [data-video]').forEach((button) => {
    button.addEventListener('click', () => {
      const frame = document.createElement('iframe');
      frame.className = 'movieTrailer__frame';
      frame.src = `https://www.youtube-nocookie.com/embed/${button.dataset.video}?autoplay=1`;
      frame.title = 'Trailer';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      button.replaceWith(frame);
    });
  });
})();

// ============================================================
// HEADLIGHT RESCUE — Main Page Logic
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  initComparison();
  initScrollAnimations();
  initNavbar();
  initNavToggle();
  initVideo();
});

// ── Comparison Slider ──────────────────────────────────────
function initComparison() {
  const slider = document.getElementById('comparison-slider');
  if (!slider) return;

  const before = slider.querySelector('.comparison-before');
  const handle = document.getElementById('comparison-handle');
  let dragging = false;

  function setPosition(pct) {
    pct = Math.max(5, Math.min(95, pct));
    before.style.width = pct + '%';
    handle.style.left = pct + '%';
  }

  function getPercent(e) {
    const rect = slider.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    return ((clientX - rect.left) / rect.width) * 100;
  }

  // Start at 50%
  setPosition(50);

  slider.addEventListener('mousedown', e => { dragging = true; setPosition(getPercent(e)); e.preventDefault(); });
  slider.addEventListener('touchstart', e => { dragging = true; setPosition(getPercent(e)); }, { passive: true });
  window.addEventListener('mousemove', e => { if (dragging) setPosition(getPercent(e)); });
  window.addEventListener('touchmove', e => { if (dragging) setPosition(getPercent(e)); }, { passive: true });
  window.addEventListener('mouseup', () => dragging = false);
  window.addEventListener('touchend', () => dragging = false);
}

// ── Scroll Animations ──────────────────────────────────────
function initScrollAnimations() {
  // First: add data-animate + stagger delay to grid children
  const staggerParents = [
    '.benefits-grid', '.results-cards', '.services-cards-grid',
    '.testimonials-row', '.pricing-grid', '.why-features', '.stat-card-group',
    '.contact-details', '.footer-social'
  ];
  staggerParents.forEach(sel => {
    document.querySelectorAll(sel).forEach(parent => {
      [...parent.children].forEach((child, i) => {
        if (!child.hasAttribute('data-animate')) {
          child.setAttribute('data-animate', '');
        }
        child.style.transitionDelay = (i * 70) + 'ms';
      });
    });
  });

  // Now observe ALL data-animate elements
  const els = document.querySelectorAll('[data-animate]');
  if (!els.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('animated');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });

  els.forEach(el => observer.observe(el));
}

// ── Navbar scroll ──────────────────────────────────────────
function initNavbar() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });
}

// ── Mobile nav toggle ─────────────────────────────────────
function initNavToggle() {
  const toggle = document.getElementById('nav-toggle');
  const links  = document.getElementById('nav-links');
  if (!toggle || !links) return;

  toggle.addEventListener('click', () => {
    links.classList.toggle('open');
    const isOpen = links.classList.contains('open');
    toggle.setAttribute('aria-expanded', isOpen);
    const spans = toggle.querySelectorAll('span');
    if (isOpen) {
      spans[0].style.transform = 'rotate(45deg) translate(5px,5px)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'rotate(-45deg) translate(5px,-5px)';
    } else {
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    }
  });

  links.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      links.classList.remove('open');
      toggle.querySelectorAll('span').forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    });
  });
}

// ── Video: muted by default, sound only in fullscreen ─────
function initVideo() {
  const video   = document.getElementById('work-video');
  const overlay = document.getElementById('video-overlay');
  const playBtn = document.getElementById('video-play-btn');
  if (!video) return;

  // Start muted & try autoplay
  video.muted = true;
  video.play().catch(() => {
    // Autoplay blocked — show overlay so user can tap to play
    if (overlay) overlay.classList.remove('hidden');
  });

  // Play/pause on overlay button click
  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (video.paused) {
        video.play();
        if (overlay) overlay.classList.add('hidden');
      } else {
        video.pause();
        if (overlay) overlay.classList.remove('hidden');
      }
    });
  }

  // Hide overlay when playing via other means
  video.addEventListener('play',  () => { if (overlay) overlay.classList.add('hidden'); });
  video.addEventListener('pause', () => { if (overlay) overlay.classList.remove('hidden'); });

  // Unmute when entering fullscreen, remute on exit
  function onFullscreenChange() {
    const isFS = !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );
    video.muted = !isFS;
  }

  document.addEventListener('fullscreenchange',       onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);
  document.addEventListener('mozfullscreenchange',    onFullscreenChange);
  document.addEventListener('MSFullscreenChange',     onFullscreenChange);
}

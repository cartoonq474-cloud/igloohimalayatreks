/**
 * Interactive Horizontal Scroll & Arrow Navigation for Verified Himalayan Summit Moments
 * Displays 3 large cards per frame on desktop, 2 on tablet, and horizontally scrollable cards on mobile.
 */

document.addEventListener('DOMContentLoaded', () => {
  const track = document.getElementById('milestones-carousel-track');
  const prevBtn = document.getElementById('milestones-prev-btn');
  const nextBtn = document.getElementById('milestones-next-btn');

  if (!track) return;

  const getScrollStep = () => {
    const card = track.querySelector('.milestone-card');
    if (!card) return track.clientWidth;
    const style = window.getComputedStyle(track);
    const gap = parseFloat(style.columnGap || style.gap) || 24;
    return card.offsetWidth + gap;
  };

  const updateArrowState = () => {
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const atStart = track.scrollLeft <= 4;
    const atEnd = track.scrollLeft >= maxScroll - 4;

    if (prevBtn) {
      prevBtn.classList.toggle('is-disabled', atStart);
      prevBtn.setAttribute('aria-disabled', atStart ? 'true' : 'false');
    }
    if (nextBtn) {
      nextBtn.classList.toggle('is-disabled', atEnd);
      nextBtn.setAttribute('aria-disabled', atEnd ? 'true' : 'false');
    }
  };

  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (prevBtn.classList.contains('is-disabled')) return;
      track.scrollBy({
        left: -getScrollStep(),
        behavior: 'smooth'
      });
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (nextBtn.classList.contains('is-disabled')) return;
      track.scrollBy({
        left: getScrollStep(),
        behavior: 'smooth'
      });
    });
  }

  // Drag-to-scroll on desktop while preserving card link clicks
  let isDown = false;
  let hasDragged = false;
  let startX = 0;
  let startScrollLeft = 0;

  track.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    isDown = true;
    hasDragged = false;
    startX = e.pageX - track.offsetLeft;
    startScrollLeft = track.scrollLeft;
    track.classList.add('dragging');
  });

  window.addEventListener('mouseup', () => {
    if (!isDown) return;
    isDown = false;
    track.classList.remove('dragging');
    setTimeout(() => {
      hasDragged = false;
    }, 50);
  });

  track.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    const x = e.pageX - track.offsetLeft;
    if (Math.abs(x - startX) > 5) {
      hasDragged = true;
    }
    if (!hasDragged) return;
    e.preventDefault();
    const walk = (x - startX) * 1.3;
    track.scrollLeft = startScrollLeft - walk;
  });

  track.addEventListener('click', (e) => {
    if (hasDragged) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  track.addEventListener('scroll', updateArrowState, { passive: true });
  window.addEventListener('resize', updateArrowState);
  updateArrowState();
});

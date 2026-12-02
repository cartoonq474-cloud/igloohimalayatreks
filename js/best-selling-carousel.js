/**
 * Interactive Horizontal Scroll & Arrow Navigation for Bestseller-Style Carousels
 * (Best Selling Packages, Short Treks Packages, Peak Climbing Packages, and Tour Packages).
 * Displays 3 cards per frame on desktop, 2 on tablet, and 1 on mobile.
 */

function initBestsellerCarousel({ trackId, prevBtnId, nextBtnId }) {
  const track = document.getElementById(trackId);
  const prevBtn = document.getElementById(prevBtnId);
  const nextBtn = document.getElementById(nextBtnId);

  if (!track) return;

  const getScrollStep = () => {
    const card = track.querySelector('.bestseller-card');
    if (!card) return track.clientWidth;
    const style = window.getComputedStyle(track);
    const gap = parseFloat(style.columnGap || style.gap) || 24;
    return card.offsetWidth + gap;
  };

  const updateArrowState = () => {
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const hasOverflow = maxScroll > 4;
    const atStart = track.scrollLeft <= 12;
    const atEnd = hasOverflow && track.scrollLeft >= maxScroll - 12;

    if (prevBtn) {
      prevBtn.classList.toggle('is-disabled', atStart);
      prevBtn.setAttribute('aria-disabled', atStart ? 'true' : 'false');
      prevBtn.disabled = atStart;
    }
    if (nextBtn) {
      nextBtn.classList.toggle('is-disabled', atEnd);
      nextBtn.setAttribute('aria-disabled', atEnd ? 'true' : 'false');
      nextBtn.disabled = atEnd;
    }
  };

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      const step = getScrollStep();
      if (track.scrollLeft - step <= 16) {
        track.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        track.scrollBy({
          left: -step,
          behavior: 'smooth'
        });
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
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
    startX = e.clientX;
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
    const x = e.clientX;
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
  window.addEventListener('load', updateArrowState);
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(updateArrowState);
    ro.observe(track);
  }
  requestAnimationFrame(updateArrowState);
  updateArrowState();
}

document.addEventListener('DOMContentLoaded', () => {
  initBestsellerCarousel({
    trackId: 'bestselling-carousel-track',
    prevBtnId: 'bestselling-prev-btn',
    nextBtnId: 'bestselling-next-btn'
  });

  initBestsellerCarousel({
    trackId: 'short-treks-carousel-track',
    prevBtnId: 'short-treks-prev-btn',
    nextBtnId: 'short-treks-next-btn'
  });

  initBestsellerCarousel({
    trackId: 'peak-climbing-carousel-track',
    prevBtnId: 'peak-prev-btn',
    nextBtnId: 'peak-next-btn'
  });

  initBestsellerCarousel({
    trackId: 'tour-packages-carousel-track',
    prevBtnId: 'tour-prev-btn',
    nextBtnId: 'tour-next-btn'
  });
});

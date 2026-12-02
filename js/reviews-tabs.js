/**
 * Interactive Review Section Handler for Homepage (index.html)
 * Controls Main Tabs (Video, Customer, Platform) & Platform Subtabs (Google, TripAdvisor, Trustpilot, Facebook)
 */

document.addEventListener('DOMContentLoaded', () => {
  // Main 3-Tab Switcher (.review-tab-btn)
  const tabBtns = document.querySelectorAll('.review-tab-btn');
  const tabPanels = document.querySelectorAll('.review-tab-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-tab');

      tabBtns.forEach(b => b.classList.remove('active'));
      tabPanels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const container = btn.closest('.review-tabs-container');
      if (container && container.scrollWidth > container.clientWidth) {
        const btnLeft = btn.offsetLeft;
        const btnWidth = btn.offsetWidth;
        const containerWidth = container.clientWidth;
        container.scrollTo({
          left: btnLeft - (containerWidth / 2) + (btnWidth / 2),
          behavior: 'smooth'
        });
      }
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) {
        targetPanel.classList.add('active');
      }
    });
  });

  // Platform Sub-Tabs Switcher (.platform-subtab-btn)
  const subtabBtns = document.querySelectorAll('.platform-subtab-btn');
  const platformContents = document.querySelectorAll('.platform-reviews-content');

  subtabBtns.forEach(subBtn => {
    subBtn.addEventListener('click', () => {
      const platformKey = subBtn.getAttribute('data-platform');

      subtabBtns.forEach(b => b.classList.remove('active'));
      platformContents.forEach(c => c.classList.remove('active'));

      subBtn.classList.add('active');
      const targetContent = document.querySelector(`.platform-reviews-content[data-platform="${platformKey}"]`);
      if (targetContent) {
        targetContent.classList.add('active');
      }
    });
  });

  // FAQ Category Pill Switcher
  const faqCatBtns = document.querySelectorAll('.faq-category-btn');
  const faqPanels = document.querySelectorAll('.faq-category-panel');

  faqCatBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const catKey = btn.getAttribute('data-faq-cat');

      faqCatBtns.forEach(b => b.classList.remove('active'));
      faqPanels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const targetFaqPanel = document.getElementById(`faq-cat-${catKey}`);
      if (targetFaqPanel) {
        targetFaqPanel.classList.add('active');
      }
    });
  });

  // FAQ Accordion Card Toggle
  const accordionItems = document.querySelectorAll('.faq-accordion-item');
  accordionItems.forEach(item => {
    const header = item.querySelector('.faq-accordion-header');
    if (header) {
      header.addEventListener('click', () => {
        const isOpen = item.classList.contains('active');
        
        const parentPanel = item.closest('.faq-category-panel');
        if (parentPanel) {
          parentPanel.querySelectorAll('.faq-accordion-item').forEach(sibling => {
            sibling.classList.remove('active');
          });
        }

        if (!isOpen) {
          item.classList.add('active');
        }
      });
    }
  });

  // Resources Subtab Handler
  const resTabBtns = document.querySelectorAll('.res-tab-btn');
  const resourceData = {
    webinars: [
      {
        title: "Everest Base Camp High Altitude Expedition & Khumbu Glacier Webinar",
        img: "images/everest-base-camp-trek.webp",
        videoSrc: "video/gallery/treks/everest-base-camp.mp4",
        sub: "By Igloo Himalaya Sherpa Experts"
      },
      {
        title: "Revealing Altitude Tactics You Already Know To Pass Thorong La In Annapurna Circuit",
        img: "images/annapurna-circuit-trek.webp",
        videoSrc: "video/gallery/treks/annapurna-circuit-trek.mp4",
        sub: "Annapurna Circuit Technical Preparation"
      },
      {
        title: "Manaslu Circuit Wilderness Trek & Larkya La Pass Masterclass",
        img: "images/manaslu-circuit-trek.webp",
        videoSrc: "video/gallery/treks/manaslu-circuit-trek.mp4",
        sub: "Manaslu Alpine Safety Protocol"
      },
      {
        title: "Mardi Himal High Camp Ridge Trek: Trail Highlights & Acclimatization",
        img: "images/mardi-himal-trek.webp",
        videoSrc: "video/gallery/treks/mardi-himal-trek.mp4",
        sub: "Annapurna Sanctuary Panorama Planning"
      },
      {
        title: "Crossing Kongma La, Cho La & Renjo La: High Pass Route Strategy",
        img: "images/everest-three-passes-trek-route-tips-and-best-itinerary.webp",
        videoSrc: "video/gallery/treks/everest-three-passes-trek.mp4",
        sub: "Everest High Passes Expedition Guide"
      },
      {
        title: "Annapurna Circuit via Tilicho Lake (4,919m): Glacial Lake Route Guide",
        img: "images/annapurna-circuit-with-tilicho-lake-trek.webp",
        videoSrc: "video/gallery/treks/annapurna-circuit-via-tilicho-lake.mp4",
        sub: "High Alpine Acclimatization Webinar"
      }
    ],
    blogs: [
      {
        title: "Top 10 Essential Teahouse Etiquette Tips Every First-Time Everest Trekker Must Know",
        img: "images/gallery-1-4.webp"
      },
      {
        title: "Autumn vs Spring in Nepal: How to Pick the Perfect Trekking Season for Clear Mountain Views",
        img: "images/gallery-1-5.webp"
      },
      {
        title: "Manaslu Circuit vs Annapurna Circuit: Comprehensive Route Breakdown and Permit Guide",
        img: "images/gallery-1-6.webp"
      }
    ]
  };

  // Resources Carousel Scroll & Arrow Navigation
  const resourcesTrack = document.getElementById('resources-carousel-track');
  const resourcesPrevBtn = document.getElementById('resources-prev-btn');
  const resourcesNextBtn = document.getElementById('resources-next-btn');

  const getResourcesScrollStep = () => {
    if (!resourcesTrack) return 360;
    const cards = Array.from(resourcesTrack.querySelectorAll('.resource-card'));
    const visibleCard = cards.find((c) => window.getComputedStyle(c).display !== 'none');
    if (!visibleCard) return resourcesTrack.clientWidth;
    const style = window.getComputedStyle(resourcesTrack);
    const gap = parseFloat(style.columnGap || style.gap) || 28;
    return visibleCard.offsetWidth + gap;
  };

  const updateResourcesArrowState = () => {
    if (!resourcesTrack) return;
    const maxScroll = Math.max(0, resourcesTrack.scrollWidth - resourcesTrack.clientWidth);
    const hasOverflow = maxScroll > 4;
    const atStart = resourcesTrack.scrollLeft <= 8;
    const atEnd = !hasOverflow || resourcesTrack.scrollLeft >= maxScroll - 8;

    if (resourcesPrevBtn) {
      resourcesPrevBtn.classList.toggle('is-disabled', atStart);
      resourcesPrevBtn.setAttribute('aria-disabled', atStart ? 'true' : 'false');
      resourcesPrevBtn.disabled = atStart;
    }
    if (resourcesNextBtn) {
      resourcesNextBtn.classList.toggle('is-disabled', atEnd);
      resourcesNextBtn.setAttribute('aria-disabled', atEnd ? 'true' : 'false');
      resourcesNextBtn.disabled = atEnd;
    }
  };

  if (resourcesTrack) {
    if (resourcesPrevBtn) {
      resourcesPrevBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (resourcesPrevBtn.classList.contains('is-disabled')) return;
        const step = getResourcesScrollStep();
        if (resourcesTrack.scrollLeft - step <= 12) {
          resourcesTrack.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          resourcesTrack.scrollBy({ left: -step, behavior: 'smooth' });
        }
      });
    }

    if (resourcesNextBtn) {
      resourcesNextBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (resourcesNextBtn.classList.contains('is-disabled')) return;
        resourcesTrack.scrollBy({ left: getResourcesScrollStep(), behavior: 'smooth' });
      });
    }

    let resIsDown = false;
    let resHasDragged = false;
    let resStartX = 0;
    let resStartScrollLeft = 0;

    resourcesTrack.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      resIsDown = true;
      resHasDragged = false;
      resStartX = e.clientX;
      resStartScrollLeft = resourcesTrack.scrollLeft;
      resourcesTrack.classList.add('dragging');
    });

    window.addEventListener('mouseup', () => {
      if (!resIsDown) return;
      resIsDown = false;
      resourcesTrack.classList.remove('dragging');
      setTimeout(() => {
        resHasDragged = false;
      }, 50);
    });

    resourcesTrack.addEventListener('mousemove', (e) => {
      if (!resIsDown) return;
      const x = e.clientX;
      if (Math.abs(x - resStartX) > 5) {
        resHasDragged = true;
      }
      if (!resHasDragged) return;
      e.preventDefault();
      const walk = (x - resStartX) * 1.3;
      resourcesTrack.scrollLeft = resStartScrollLeft - walk;
    });

    resourcesTrack.addEventListener('click', (e) => {
      if (resHasDragged) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    resourcesTrack.addEventListener('scroll', updateResourcesArrowState, { passive: true });
    window.addEventListener('resize', updateResourcesArrowState);
    window.addEventListener('load', updateResourcesArrowState);
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateResourcesArrowState);
      ro.observe(resourcesTrack);
    }
    requestAnimationFrame(updateResourcesArrowState);
    updateResourcesArrowState();
  }

  const resourcesWrapper = document.getElementById('resources-carousel-wrapper');
  const blogsBento = document.getElementById('resources-blogs-bento');

  resTabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const catKey = btn.getAttribute('data-res-cat');
      resTabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      if (catKey === 'blogs') {
        if (resourcesWrapper) resourcesWrapper.classList.add('is-hidden');
        if (blogsBento) blogsBento.classList.add('active');
      } else {
        if (blogsBento) blogsBento.classList.remove('active');
        if (resourcesWrapper) resourcesWrapper.classList.remove('is-hidden');
        if (resourcesTrack) {
          resourcesTrack.scrollLeft = 0;
          requestAnimationFrame(updateResourcesArrowState);
        }
      }

      // Update footer button if present
      const ctaBtn = document.getElementById('resources-view-all-btn');
      if (ctaBtn) {
        if (catKey === 'blogs') {
          ctaBtn.href = 'blog/';
          ctaBtn.className = 'btn btn-secondary';
          ctaBtn.removeAttribute('data-trek-title');
          ctaBtn.innerHTML = `<span>Explore All 76 Himalayan Trekking Guides</span> <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>`;
        } else {
          ctaBtn.href = '#inquiry-modal';
          ctaBtn.className = 'btn btn-secondary open-inquiry-btn';
          ctaBtn.setAttribute('data-trek-title', 'Expedition Webinars & Custom Preparation');
          ctaBtn.innerHTML = `<span>Request Custom Expedition Webinar</span> <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>`;
        }
      }
    });
  });
});

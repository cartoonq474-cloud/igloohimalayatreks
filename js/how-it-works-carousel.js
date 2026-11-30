/**
 * How It Works — Interactive Split Stepper Controller
 * Syncs the active right-column step with the single left-column showcase photo
 * and floating step pill.
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const section = document.getElementById('how-it-works');
    if (!section) return;

    const steps = section.querySelectorAll('.how-step-item');
    const pillEl = document.getElementById('how-visual-pill');
    const photoWrapEl = section.querySelector('.how-visual-photo-wrap');
    const photoImgEl = document.getElementById('how-visual-photo-img');

    if (!steps.length) return;

    function activateStep(stepItem) {
      const pillText = stepItem.getAttribute('data-pill') || '';
      const stepImg = stepItem.getAttribute('data-card-img') || '';
      const stepAlt = stepItem.getAttribute('data-card-alt') || '';
      const fitMode = stepItem.getAttribute('data-fit') || 'cover';

      steps.forEach(function (item) {
        const isCurrent = item === stepItem;
        item.classList.toggle('active', isCurrent);
        item.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
      });

      if (pillEl && pillText) {
        pillEl.textContent = pillText;
      }

      if (photoWrapEl) {
        photoWrapEl.classList.toggle('is-ui-preview', fitMode === 'contain');
      }

      if (photoImgEl && stepImg) {
        photoImgEl.src = stepImg;
        if (stepAlt) {
          photoImgEl.alt = stepAlt;
        }
      }
    }

    steps.forEach(function (stepItem) {
      stepItem.addEventListener('click', function () {
        activateStep(stepItem);
      });
    });
  });
})();

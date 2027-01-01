(function () {
  'use strict';
  if (!document.getElementById('gcPanel')) return;
  var frame = 0;
  function fitActiveGame() {
    frame = 0;
    var panel = document.getElementById('gcPanel');
    var card = panel && panel.querySelector('.gc-card');
    if (!card) return;
    var viewportWidth = Math.max(1, document.documentElement.clientWidth || window.innerWidth || 1);
    var viewportHeight = Math.max(1, document.documentElement.clientHeight || window.innerHeight || 1);
    card.style.zoom = '1';
    card.style.width = viewportWidth + 'px';
    card.style.maxWidth = 'none';
    card.style.height = 'auto';
    card.style.maxHeight = 'none';
    var contentWidth = Math.max(card.scrollWidth, card.getBoundingClientRect().width, 1);
    var contentHeight = Math.max(card.scrollHeight, card.getBoundingClientRect().height, 1);
    var scale = Math.min(1, (viewportWidth - 8) / contentWidth, (viewportHeight - 8) / contentHeight);
    if (!Number.isFinite(scale) || scale <= 0) scale = 1;
    scale = Math.max(0.1, scale);
    card.style.width = (viewportWidth / scale) + 'px';
    card.style.height = (viewportHeight / scale) + 'px';
    card.style.minHeight = '0';
    card.style.zoom = String(scale);
    card.dataset.gamewaveFitScale = scale.toFixed(4);
  }
  function scheduleFit() {
    if (frame) return;
    frame = window.requestAnimationFrame(fitActiveGame);
  }
  window.GameWaveFitActiveGame = function () {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    fitActiveGame();
  };
  var observer = new MutationObserver(scheduleFit);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  if (window.ResizeObserver) {
    var resizeObserver = new ResizeObserver(scheduleFit);
    resizeObserver.observe(document.documentElement);
  }
  window.addEventListener('resize', scheduleFit, { passive: true });
  window.addEventListener('orientationchange', scheduleFit, { passive: true });
  document.addEventListener('fullscreenchange', scheduleFit);
  window.addEventListener('load', scheduleFit, { once: true });
  scheduleFit();
  window.setTimeout(scheduleFit, 120);
  window.setTimeout(scheduleFit, 500);
  window.setTimeout(scheduleFit, 1200);
})();

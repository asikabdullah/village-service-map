// Runs before first paint: low data mode is on if chosen, or if the phone itself asks to save data.
(function () {
  try {
    var c = localStorage.getItem('lite'), n = navigator.connection;
    if (c === '1' || (c === null && n && (n.saveData || /2g/.test(n.effectiveType || '')))) document.documentElement.classList.add('lite');
  } catch (e) {}
})();

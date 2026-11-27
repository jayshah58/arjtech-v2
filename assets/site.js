(function () {
  var toggle = document.getElementById('nav-toggle');
  var nav = document.getElementById('main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
})();

window.ARJTECH = window.ARJTECH || {};
window.ARJTECH.root = function () {
  var r = document.documentElement.getAttribute('data-root');
  return r || '.';
};
window.ARJTECH.assetUrl = function (relativePath) {
  var root = window.ARJTECH.root().replace(/\/+$/, '');
  var clean = relativePath.replace(/^\/+/, '');
  return root + '/' + clean;
};
window.ARJTECH.escapeHtml = function (str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

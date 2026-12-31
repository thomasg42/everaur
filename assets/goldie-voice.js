// Gives Goldie (the ElevenLabs website voice) one site tool: connect_to_thomas.
// A website voice chat cannot forward a phone call, so this opens the visitor's
// dialer to Thomas's number. The Call and Text buttons on the page still work as the fallback.
(function () {
  var TEL = 'tel:+14066986693';

  function connectToThomas() {
    try { window.location.href = TEL; } catch (e) { /* the page's Call button still works */ }
    return 'Opened the phone dialer for Thomas at 406-698-6693. If it did not open, the visitor can call or text that number.';
  }

  function attach(widget) {
    widget.addEventListener('elevenlabs-convai:call', function (event) {
      var config = event.detail && event.detail.config;
      if (!config) return;
      config.clientTools = Object.assign({}, config.clientTools, { connect_to_thomas: connectToThomas });
    });
  }

  // Her button must not sit on the boxes a visitor fills in, so it steps aside while a form is under
  // her corner (bottom right). Once a visitor has used her she stays, so a call can always be ended.
  function stepAside(widget) {
    var forms = document.querySelectorAll('form[data-lead], [data-calc]');
    if (!forms.length || !window.IntersectionObserver) return;
    var under = [];
    var used = false;
    function show() { widget.classList.toggle('is-aside', !used && under.length > 0); }
    ['pointerdown', 'focusin', 'elevenlabs-convai:call'].forEach(function (name) {
      widget.addEventListener(name, function () { used = true; show(); });
    });
    var watch = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        under = under.filter(function (form) { return form !== entry.target; });
        if (entry.isIntersecting) under.push(entry.target);
      });
      show();
    }, { rootMargin: '-70% 0px -64px -75%' });
    Array.prototype.forEach.call(forms, function (form) { watch.observe(form); });
  }

  // Her code is large and freezes the page for a moment while it starts, so it never starts during a scroll.
  // It waits until the page has loaded and the visitor has been still for 2.5 seconds
  // (8 seconds if nobody has touched the page yet).
  var SRC = document.currentScript && document.currentScript.getAttribute('data-widget');
  var EVENTS = ['touchstart', 'touchmove', 'scroll', 'wheel', 'keydown'];
  var STILL = 2500;
  var timer = 0;
  var loaded = false;
  function load() {
    if (loaded || !SRC) return;
    loaded = true;
    EVENTS.forEach(function (name) { window.removeEventListener(name, wait); });
    var s = document.createElement('script');
    s.src = SRC;
    s.async = true;
    document.body.appendChild(s);
  }

  function wait() {
    clearTimeout(timer);
    timer = setTimeout(load, STILL);
  }

  function init() {
    var widget = document.querySelector('elevenlabs-convai');
    if (!widget) return;
    attach(widget);
    stepAside(widget);
    var begin = function () {
      EVENTS.forEach(function (name) { window.addEventListener(name, wait, { passive: true }); });
      timer = setTimeout(load, 8000);
    };
    if (document.readyState === 'complete') begin();
    else window.addEventListener('load', begin);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

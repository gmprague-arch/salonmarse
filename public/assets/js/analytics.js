/* Google Analytics 4 se souhlasem. Bez kliknutí na „Povolit“ se od Googlu nic nenačte. */
(function () {
  'use strict';
  var GA_ID = 'G-CB1FJJ8WQ6'; // ID měření ze služby Google Analytics (G-XXXXXXXXXX); prázdné = měření vypnuté
  var KEY = 'souhlas-analytika';
  if (!GA_ID) return;

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  var loaded = false;
  function load() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('js', new Date());
    gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }

  function clearCookies() {
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name.indexOf('_ga') !== 0) return;
      ['', '; domain=.' + host].forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; path=/' + d;
      });
    });
  }

  var banner = null;
  function close() { if (banner) { banner.remove(); banner = null; } }

  function choose(yes) {
    save(yes ? 'ano' : 'ne');
    close();
    if (yes) { load(); return; }
    clearCookies();
    if (loaded) location.reload();
  }

  function button(text, yes) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'consent-btn';
    b.textContent = text;
    b.addEventListener('click', function () { choose(yes); });
    return b;
  }

  function open() {
    if (banner) return;
    banner = document.createElement('div');
    banner.className = 'consent';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Souhlas s cookies');
    var p = document.createElement('p');
    p.textContent = 'Smím měřit návštěvnost webu pomocí Google Analytics? Ukládá to cookies do vašeho zařízení. ';
    var a = document.createElement('a');
    a.href = 'ochrana-udaju.html';
    a.textContent = 'Podrobnosti';
    p.appendChild(a);
    var row = document.createElement('div');
    row.className = 'consent-row';
    row.appendChild(button('Odmítnout', false));
    row.appendChild(button('Povolit', true));
    banner.appendChild(p);
    banner.appendChild(row);
    document.body.appendChild(banner);
  }

  var place = document.querySelector('.footer-copy') || document.querySelector('main.legal');
  if (place) {
    var link = document.createElement('button');
    link.type = 'button';
    link.className = 'consent-link';
    link.textContent = 'Nastavení cookies';
    link.addEventListener('click', open);
    place.appendChild(document.createTextNode(' · '));
    place.appendChild(link);
  }

  if (read() === 'ano') load();
  else if (read() !== 'ne') open();
})();

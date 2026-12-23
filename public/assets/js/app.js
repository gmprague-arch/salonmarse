  (function () {
    'use strict';

    /* =====================================================================
       NASTAVENÍ
       ===================================================================== */
    const WA = '420734543120';
    const CALENDAR_URL = 'https://salonmarse-kalendar.salonmarse.workers.dev';   // Cloudflare Worker (worker/kalendar-worker.js); prázdné = kalendář vypnutý
    const RATE_PER_KM = 10;
    const FREE_KM = 10;              // do 10 km od Loděnice doprava zdarma, dál 10 Kč za každý km
    // Pravidla rezervací (z domluvy s majitelkou)
    const MAX_CLIENTS_PER_DAY = 2;   // nejvýše 2 klienti za den
    const BUFFER_NEAR = 30;          // min. mezi klienty, do 15 km
    const BUFFER_FAR = 60;           // min. mezi klienty, 15 km a více
    const FAR_KM = 15;
    const SERVICE_MIN = 60;          // přístrojová pedikúra 50–60 min
    const SERVICE_MIN_LONG = 75;     // kompletní péče s lakováním
    const MIN_LEAD_HOURS = 2;        // nejblíže za 2 hodiny od teď
    const SLOTS = ['09:30','10:00','10:30','11:00','11:30','12:00','12:30','13:00'];   // Po–Pá 9:30–16:00, poslední začátek ve 13:00
    const DAYS = ['neděle','pondělí','úterý','středa','čtvrtek','pátek','sobota'];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Obce: km od Loděnice, freeBase = doprava zdarma, map = pozice na mapě (%)
    const VILLAGES = [
      { id:'lodenice', name:'Loděnice', km:0, free:true, base:true, info:'Domovská základna Salónu MarSe', map:[48.3,48.8] },
      { id:'opava', name:'Opava (celé město)', short:'OPAVA', km:13, city:true, major:true, info:'Město, Předměstí, Kateřinky, Jaktař, Kylešovice a další části', map:[83,63] },
      { id:'holasovice', name:'Holasovice', km:1, free:true, major:true, info:'Sousední obec', map:[60,35] },
      { id:'brumovice', name:'Brumovice', km:7, major:true, info:'Severozápadně od Loděnice', map:[32,26] },
      { id:'velke-heraltice', name:'Velké Heraltice', km:10, major:true, info:'', map:[30,60] },
      { id:'steborice', name:'Stěbořice', km:9, major:true, info:'Jižně od Loděnice', map:[49,68] },
      { id:'neplachovice', name:'Neplachovice', km:4, free:true, major:true, info:'Směrem na Opavu', map:[70,51] },
      { id:'slavkov', name:'Slavkov u Opavy', short:'Slavkov', km:13, major:true, info:'', map:[55,83] },
      { id:'otice', name:'Otice', km:16, major:true, info:'', map:[73,82] },
      { id:'branka', name:'Branka u Opavy', short:'Branka', km:18, major:true, info:'Jižně od Opavy', map:[88,85] },
      { id:'uvalno', name:'Úvalno', km:9, major:true, info:'Za Brumovicemi', map:[20,15] },
      { id:'litultovice', name:'Litultovice', km:16, major:true, info:'', map:[26,83] },
      { id:'sosnova', name:'Sosnová', km:14, major:true, info:'U Velkých Heraltic', map:[20,49] },
      { id:'dolni-zivotice', name:'Dolní Životice', km:15, major:true, info:'', map:[41,90] },
      { id:'hlavnice', name:'Hlavnice', km:16, major:true, info:'', map:[38,75] },
      { id:'skrochovice', name:'Skrochovice', km:4, info:'Směrem na Brumovice', map:[38,36] },
      { id:'ublo', name:'Úblo', km:10, info:'Západně u Brumovic', map:[21,34] },
      { id:'stemplovec', name:'Štemplovec', km:3, free:true, info:'Sousední obec', map:[40,59] },
      { id:'brezova', name:'Březová', km:12, info:'' },
      { id:'kamenec', name:'Kamenec', km:4, free:true, info:'Sousední obec' },
      { id:'tabor', name:'Tábor (Velké Heraltice)', km:3, free:true, info:'Těsně u Loděnice' },
      { id:'jezdkovice', name:'Jezdkovice', km:12, info:'U Stěbořic' },
      { id:'sadek', name:'Sádek', km:11, info:'U Velkých Heraltic' },
      { id:'kosetice', name:'Košetice', km:12, info:'U Velkých Heraltic' },
      { id:'jina', name:'Jiná obec (upřesním ve zprávě)', short:'Jiná obec', km:null, info:'Ráda za vámi po domluvě přijedu i jinam' }
    ];

    const $ = (id) => document.getElementById(id);
    const fee = (v) => v.km == null ? null : (v.km <= FREE_KM ? 0 : Math.round(v.km * RATE_PER_KM));
    let currentVillage = 'lodenice';

    /* =====================================================================
       MENU, HLAVIČKA, PRŮBĚH ČTENÍ, SPODNÍ LIŠTA
       ===================================================================== */
    const header = $('header');
    $('menuBtn').addEventListener('click', () => {
      const open = header.classList.toggle('menu-open');
      $('menuBtn').setAttribute('aria-expanded', String(open));
    });
    document.querySelectorAll('.mobile-nav a').forEach(a => a.addEventListener('click', () => {
      header.classList.remove('menu-open'); $('menuBtn').setAttribute('aria-expanded', 'false');
    }));

    const navLinks = [...document.querySelectorAll('.nav a')];
    const sections = navLinks.map(a => document.querySelector(a.getAttribute('href')));
    function onScroll() {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - innerHeight;
      $('progress').style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      header.classList.toggle('scrolled', y > 20);
      $('dock').classList.toggle('show', y > 500);
      let active = -1;
      sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.4) active = i; });
      navLinks.forEach((a, i) => a.classList.toggle('active', i === active));
    }
    let scrollQueued = false;
    addEventListener('scroll', () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(() => { scrollQueued = false; onScroll(); });
    }, { passive: true });
    onScroll();

    /* =====================================================================
       PLYNULÉ ROLOVÁNÍ KOLEČKEM MYŠI
       Dotyk, klávesnice a posuvník zůstávají, jak je má prohlížeč.
       ===================================================================== */
    if (!reduceMotion) {
      let target = 0, current = 0, raf = 0, last = 0;
      const stop = () => { cancelAnimationFrame(raf); raf = 0; };
      const scrollsItself = (el) => {
        for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
          if (el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) return true;
        }
        return false;
      };
      const step = (now) => {
        const k = 1 - Math.pow(0.91, Math.min(64, now - last) / 16.7);   // stejně plynulé při 60 i 120 Hz
        last = now;
        current += (target - current) * k;
        if (Math.abs(target - current) < 0.5) current = target;
        window.scrollTo({ top: current, behavior: 'instant' });
        raf = current === target ? 0 : requestAnimationFrame(step);
      };
      addEventListener('wheel', (e) => {
        if (e.defaultPrevented || e.ctrlKey || e.shiftKey || !e.deltaY || document.body.style.overflow === 'hidden' || scrollsItself(e.target)) return;
        e.preventDefault();
        if (!raf) { target = current = window.scrollY; }
        const delta = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
        const max = document.documentElement.scrollHeight - innerHeight;
        target = Math.max(0, Math.min(max, target + delta));
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
      }, { passive: false });
      ['mousedown', 'keydown', 'touchstart'].forEach(type => addEventListener(type, stop, { passive: true }));
    }

    /* =====================================================================
       SCROLL REVEAL + POČÍTADLA
       ===================================================================== */
    function countUp(el) {
      const target = +el.dataset.count;
      if (reduceMotion) { el.textContent = target; return; }
      const start = performance.now(), dur = 1800;
      (function tick(t) {
        const p = Math.min(1, (t - start) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      })(start);
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        e.target.querySelectorAll('[data-count]').forEach(countUp);
        io.unobserve(e.target);
      });
    }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
    // Úvod animovat hned po načtení
    requestAnimationFrame(() => $('heroText').classList.add('in'));

    /* =====================================================================
       FOTKA MARCELY (s elegantní náhradou, pokud soubor chybí)
       ===================================================================== */
    const photo = $('heroPhoto');
    photo.addEventListener('error', function onErr() {
      $('heroArch').classList.add('no-photo');
      photo.removeEventListener('error', onErr);
    });
    if (photo.complete && photo.naturalWidth === 0 && photo.src) photo.dispatchEvent(new Event('error'));
    $('heroArch').classList.add('in');

    /* =====================================================================
       OSVĚDČENÍ (modal)
       ===================================================================== */
    const modal = $('certModal');
    $('openCert').addEventListener('click', () => { modal.classList.add('open'); document.body.style.overflow = 'hidden'; });
    function closeModal() { modal.classList.remove('open', 'raw'); document.body.style.overflow = ''; $('toggleRaw').textContent = 'Originál PDF'; }
    $('closeCert').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });
    $('toggleRaw').addEventListener('click', () => {
      const raw = modal.classList.toggle('raw');
      if (raw && !$('pdfFrame').src) $('pdfFrame').src = 'assets/doc/osvedceni-seiplova.pdf';
      $('toggleRaw').textContent = raw ? 'Přehledný náhled' : 'Originál PDF';
    });

    /* =====================================================================
       OBCE: mapa, výběr, cena dopravy
       ===================================================================== */
    const sorted = VILLAGES.filter(v => v.id !== 'jina').sort((a, b) => a.name.localeCompare(b.name, 'cs'));
    sorted.push(VILLAGES.find(v => v.id === 'jina'));
    [$('mapSelect'), $('fVillage')].forEach(sel => {
      sorted.forEach(v => {
        const o = document.createElement('option');
        o.value = v.id;
        const price = fee(v), dist = v.km > 0 ? `${String(v.km).replace('.', ',')} km, ` : '';
        o.textContent = v.name + (price == null ? '' : ` (${dist}${price === 0 ? 'zdarma' : `celkem ${price} Kč`})`);
        sel.appendChild(o);
      });
    });
    $('seoList').textContent = sorted.filter(v => v.id !== 'jina').map(v => v.name).join(' · ');

    const pinsWrap = $('pins');
    VILLAGES.filter(v => v.map).forEach((v, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pin' + (v.major ? ' major' : '') + (v.city ? ' city' : '') + (v.base ? ' base' : '');
      b.style.left = v.map[0] + '%';
      b.style.top = v.map[1] + '%';
      b.style.transitionDelay = (0.4 + idx * 0.04) + 's';
      b.dataset.id = v.id;
      b.setAttribute('aria-label', v.name);
      b.innerHTML = `<span class="dot"></span><span class="lbl">${v.short || v.name}</span>`;
      b.addEventListener('click', () => selectVillage(v.id));
      pinsWrap.appendChild(b);
    });

    // Popisky obcí se nesmí překrývat (ani na úzkém displeji): méně důležité se skryjí
    // (zobrazí se po najetí / výběru obce, bod na mapě zůstává).
    function declutterLabels() {
      const map = $('map'), W = map.clientWidth, H = map.clientHeight;
      if (!W) return;
      const pins = [...pinsWrap.querySelectorAll('.pin')];
      pins.forEach(p => p.classList.remove('lbl-off'));
      const hit = (a, b, pad) => a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad;
      const items = pins.map(p => {
        const lbl = p.querySelector('.lbl'), dot = p.querySelector('.dot');
        const cx = parseFloat(p.style.left) / 100 * W, cy = parseFloat(p.style.top) / 100 * H;
        const top = cy - p.offsetHeight / 2;
        const lt = top + lbl.offsetTop, dt = top + dot.offsetTop;
        const rank = p.classList.contains('sel') ? 0 : p.classList.contains('base') ? 1 : p.classList.contains('city') || p.dataset.id === 'stemplovec' ? 2 : p.classList.contains('major') ? 3 : 4;
        return {
          p, rank, shown: lbl.offsetWidth > 0,
          lab: { l: cx - lbl.offsetWidth / 2, r: cx + lbl.offsetWidth / 2, t: lt, b: lt + lbl.offsetHeight },
          dot: { l: cx - dot.offsetWidth / 2, r: cx + dot.offsetWidth / 2, t: dt, b: dt + dot.offsetHeight }
        };
      });
      const accepted = [];
      const shift = (r, dx) => ({ l: r.l + dx, r: r.r + dx, t: r.t, b: r.b });
      [...items].sort((a, b) => a.rank - b.rank).forEach(it => {
        const lbl = it.p.querySelector('.lbl');
        lbl.style.transform = '';
        if (!it.shown) return;
        const free = (r) => !accepted.some(o => hit(r, o.lab, 2)) && !items.some(o => o !== it && hit(r, o.dot, 1)) && r.l >= 0 && r.r <= W;
        if (it.rank <= 2) { accepted.push(it); return; }
        // nejdřív zkusit popisek posunout do strany, teprve potom ho skrýt
        for (const dx of [0, -34, 34, -64, 64]) {
          const r = shift(it.lab, dx);
          if (free(r)) { if (dx) lbl.style.transform = `translateX(${dx}px)`; it.lab = r; accepted.push(it); return; }
        }
        it.p.classList.add('lbl-off');
      });
    }
    requestAnimationFrame(declutterLabels);
    let declutterTimer;
    addEventListener('resize', () => { clearTimeout(declutterTimer); declutterTimer = setTimeout(declutterLabels, 120); });

    function selectVillage(id) {
      const v = VILLAGES.find(x => x.id === id) || VILLAGES[0];
      currentVillage = v.id;
      $('mapSelect').value = v.id;
      $('fVillage').value = v.id;
      pinsWrap.querySelectorAll('.pin').forEach(p => p.classList.toggle('sel', p.dataset.id === v.id));
      $('vName').textContent = v.short && !v.city ? v.short : v.name.replace(' (celé město)', '');
      $('vInfo').textContent = v.info || 'Obec v mém okruhu působnosti';
      const f = fee(v);
      $('vKm').textContent = v.km == null ? 'dle domluvy' : (String(v.km).replace('.', ',') + ' km');
      $('vFee').textContent = f === 0 ? 'zdarma' : (f == null ? 'dle domluvy' : `celkem ${f} Kč (${RATE_PER_KM} Kč/km)`);
      $('vFee').className = f === 0 ? 'free' : '';
      $('mapBook').textContent = 'Objednat: ' + (v.short && !v.city ? v.short : v.name.replace(' (celé město)', ''));
      // trasa z Loděnice
      const line = $('routeLine');
      if (v.map && !v.base) { line.setAttribute('x2', v.map[0]); line.setAttribute('y2', v.map[1] * 0.82); }
      else { line.setAttribute('x2', 48.3); line.setAttribute('y2', 40); }
      declutterLabels();
      if (calendarLoaded) fillDates(); else updateMessage();   // vzdálenost mění rezervu mezi klienty
    }
    $('mapSelect').addEventListener('change', (e) => selectVillage(e.target.value));
    $('fVillage').addEventListener('change', (e) => selectVillage(e.target.value));
    $('mapBook').addEventListener('click', () => $('rezervace').scrollIntoView({ behavior: 'smooth' }));

    document.querySelectorAll('.price-book').forEach(b => b.addEventListener('click', () => {
      $('fService').value = b.dataset.service;
      updateMessage();
      $('rezervace').scrollIntoView({ behavior: 'smooth' });
    }));

    /* =====================================================================
       KALENDÁŘ: volné termíny podle pravidel salónu
       Zdroj = vlastní adresa CALENDAR_URL (Cloudflare Worker, viz worker/).
       Vrací jen „obsazeno“ (čas, bez jmen a adres klientů).
       Celodenní událost v kalendáři = zavřeno. Událost s časem = klient.
       ===================================================================== */
    let days = {};   // { 'YYYY-MM-DD': { closed: bool, timed: [{ s: Date, e: Date }] } }
    let calendarLoaded = false;   // dokud kalendář nenačteme, neslibujeme volné časy
    let nearest = null;
    let dateChosen = false;
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    // Co potřebuje právě vybraná objednávka (délka, rezerva na cestu, počet osob)
    function bookingNeeds() {
      const v = VILLAGES.find(x => x.id === currentVillage) || VILLAGES[0];
      const persons = $('fPersons').selectedIndex + 1;                 // 1, 2, 3 (= 3 a více)
      const base = $('fService').value.startsWith('Kompletní') ? SERVICE_MIN_LONG : SERVICE_MIN;
      return {
        persons,
        minutes: base * Math.min(persons, 2),
        buffer: (v.km == null || v.km >= FAR_KM) ? BUFFER_FAR : BUFFER_NEAR
      };
    }

    function freeSlots(date) {
      // bez kalendáře se nabízejí všechny časy jako přání, termín potvrzuje Marcela
      if (date.getDay() === 0 || date.getDay() === 6) return [];   // víkend jen po domluvě
      const d= days[iso(date)] || { closed: false, timed: [] };
      const need = bookingNeeds();
      // 3 a více osob se domlouvá telefonicky; zavřeno = celodenní událost; max. klientů za den
      if (d.closed || need.persons > 2 || d.timed.length + need.persons > MAX_CLIENTS_PER_DAY) return [];
      const now = Date.now(), buf = need.buffer * 60000;
      return SLOTS.filter(slot => {
        const st = new Date(date.getFullYear(), date.getMonth(), date.getDate(), +slot.slice(0, 2), +slot.slice(3, 5)).getTime();
        if (st < now + MIN_LEAD_HOURS * 3600000) return false;
        const en = st + need.minutes * 60000;
        // mezi klienty musí být rezerva na přejezd (30 min do 15 km, jinak 60 min)
        return d.timed.every(ev => en + buf <= ev.s.getTime() || st >= ev.e.getTime() + buf);
      });
    }

    function fillDates() {
      const sel = $('fDate');
      const prev = dateChosen ? sel.value : '';   // dokud den nevybere člověk, předvybere se nejbližší volný
      sel.innerHTML = '';
      nearest = null;
      const base = new Date(); base.setHours(12, 0, 0, 0);
      for (let i = 0; i < 35; i++) {
        const d = new Date(base); d.setDate(base.getDate() + i);
        const slots = freeSlots(d);
        if (!slots.length) continue;
        const label = `${DAYS[d.getDay()]} ${d.getDate()}. ${d.getMonth() + 1}.`;
        const o = document.createElement('option');
        o.value = iso(d); o.dataset.label = label;
        o.textContent = label.charAt(0).toUpperCase() + label.slice(1);
        sel.appendChild(o);
        if (!nearest) nearest = { iso: iso(d), label, time: slots[0] };
      }
      if (!calendarLoaded) nearest = null;   // bez kalendáře nepředvybíráme žádný den
      const c = document.createElement('option');
      c.value = 'custom'; c.dataset.label = 'dle domluvy'; c.textContent = 'Jiný termín nebo víkend — domluvíme se';
      sel.appendChild(c);
      sel.value = [...sel.options].some(o => o.value === prev) ? prev : (nearest ? nearest.iso : 'custom');
      fillTimes();
    }

    function fillTimes() {
      const sel = $('fTime');
      const prev = sel.value;
      sel.innerHTML = '';
      const v = $('fDate').value;
      const list = v === 'custom' ? [] : freeSlots(new Date(v + 'T12:00:00'));
      list.forEach(s => { const o = document.createElement('option'); o.value = s; o.textContent = s; sel.appendChild(o); });
      const any = document.createElement('option'); any.value = ''; any.textContent = 'Kdykoliv / dle domluvy'; sel.appendChild(any);
      sel.value = list.includes(prev) ? prev : (list[0] || '');
      updateMessage();
    }

    $('fDate').addEventListener('change', () => { dateChosen = true; fillTimes(); });
    // Změna služby / počtu osob / obce mění délku a rezervu → přepočítat nabídku termínů
    ['fService', 'fPersons'].forEach(id => $(id).addEventListener('change', () => fillDates()));

    function applyEvents(list) {
      days = {};
      const dayOf = (key) => (days[key] = days[key] || { closed: false, timed: [] });
      list.forEach(ev => {
        if (ev.allDay) {
          const end = new Date(ev.end + 'T12:00:00');
          for (const c = new Date(ev.start + 'T12:00:00'); c < end; c.setDate(c.getDate() + 1)) dayOf(iso(c)).closed = true;
        } else {
          const s = new Date(ev.start), e = new Date(ev.end);
          if (!isNaN(s) && !isNaN(e)) dayOf(iso(s)).timed.push({ s, e });
        }
      });
    }

    async function fetchWithTimeout(url, ms = 7000) {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), ms);
      try { const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return await r.json(); }
      finally { clearTimeout(t); }
    }

    async function loadCalendar() {
      // Bez vlastní adresy se kalendář nepoužije (Google ho přímo z prohlížeče vydat nemůže)
      // a žádné cizí „proxy“ služby se nepoužívají.
      if (!CALENDAR_URL) { fillDates(); return; }
      try {
        const data = await fetchWithTimeout(CALENDAR_URL);
        if (Array.isArray(data.events)) { applyEvents(data.events); calendarLoaded = true; }
      } catch (e) { /* kalendář nedostupný → termín se domluví */ }
      fillDates();
    }

    /* =====================================================================
       ZPRÁVA PRO WHATSAPP
       ===================================================================== */
    function updateMessage() {
      const dOpt = $('fDate').selectedOptions[0];
      const dateLabel = dOpt ? dOpt.dataset.label : 'dle domluvy';
      const time = $('fTime').value;
      const service = $('fService').value;
      const persons = $('fPersons').value;
      const gift = service === 'Dárkový poukaz';
      $('fGiftWrap').hidden = !gift;
      $('fExtras').hidden = gift;
      const extras = gift ? [] : [...document.querySelectorAll('#fExtras input:checked')].map(x => x.value);
      const amount = Math.max(0, parseInt($('fGift').value, 10) || 0);
      const v = VILLAGES.find(x => x.id === currentVillage) || VILLAGES[0];
      const f = fee(v);

      const bonus = $('bonus');
      
      if (f === 0) { bonus.className = 'bonus'; bonus.textContent = `✓ Doprava do obce ${v.short || v.name} je zdarma`; }
      else if (f == null) { bonus.className = 'bonus neutral'; bonus.textContent = 'Cenu dopravy domluvíme'; }
      else { bonus.className = 'bonus neutral'; bonus.textContent = `Doprava ${String(v.km).replace('.', ',')} km, celkem ${f} Kč (${RATE_PER_KM} Kč/km)`; }

      if (!gift && $('fPersons').selectedIndex > 0) bonus.textContent += ' · Druhá osoba ve stejné domácnosti: sleva 100 Kč';

      const when = dateLabel === 'dle domluvy' ? 'dle domluvy' : `${dateLabel}${time ? ' v ' + time : ''}`;
      const extraTxt = extras.length ? ` Příplatky: ${extras.join(', ')}.` : '';
      const msg = gift
        ? `Dobrý den, paní Seiplová, mám zájem o dárkový poukaz na částku ${amount} Kč. Obec: ${v.name}. Děkuji!`
        : `Dobrý den, paní Seiplová, ráda/rád bych se objednal/a na: ${service}.${extraTxt} Termín: ${when}. Obec: ${v.name}. Počet osob: ${persons}. Děkuji!`;
      $('msgPreview').textContent = msg;
      $('waSend').href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
      // SMS: kratší znění (čeština s diakritikou má 70 znaků na SMS, delší text se pošle jako víc SMS)
      const svc = service.split(' (')[0];
      const smsMsg = gift
        ? `Darkovy poukaz ${amount} Kc, ${v.name}. Dekuji.`
        : `Objednávka: ${svc}${extras.length ? ' + ' + extras.map(x => x.split(' (')[0]).join(', ') : ''}, ${when}, ${v.name}, ${persons}. Děkuji.`;
      const plain = smsMsg.normalize('NFD').replace(/[\u0300-\u036f]/g, '');   // SMS bez diakritiky = 160 znaků na SMS
      $('smsSend').href = `sms:+${WA}?&body=${encodeURIComponent(plain)}`;
    }
    ['fTime', 'fService', 'fPersons'].forEach(id => $(id).addEventListener('change', updateMessage));
    $('fGift').addEventListener('input', updateMessage);
    document.querySelectorAll('#fExtras input').forEach(x => x.addEventListener('change', updateMessage));

    /* =====================================================================
       START
       ===================================================================== */
    $('year').textContent = new Date().getFullYear();
    fillDates();
    selectVillage('lodenice');
    loadCalendar();
  })();

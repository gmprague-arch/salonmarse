/* Dotazník pro Marcelu (dotaznik.html).
   Otázky jsou v poli SETS níže: úprava textu = úprava tady.
   Odpovědi se ukládají jen v prohlížeči (localStorage). Tlačítko Odeslat je pošle přes Web3Forms
   na e-mail gmprague@gmail.com (stejný klíč jako minulý dotazník). Klíč je veřejný, jen určuje, kam mail dorazí. */
(function () {
  'use strict';

  const STORE = 'marse-dotaznik-v1';
  const KEY = 'a6655ebc-4e0a-4e82-a96c-0a6bb2c7967d';

  // typ: 'one' = jedna z možností, 'many' = více možností, 'text' = jen text
  const SETS = {
    marketing: {
      title: 'MARKETING A PROPAGACE',
      items: [
        { id: 'm-sluzby', type: 'many', q: 'Které služby chceš nabízet navíc ke stávajícím?', opts: ['Mokrá (klasická) pedikúra', 'Parafínový zábal nohou', 'P-shine (japonské leštění nehtů)', 'Odstranění starého gel laku', 'Nehtová spona (korekce zarůstajícího nehtu)', 'Masáž chodidel', 'Péče o popraskané paty', 'Manikúra u klientů doma', 'Pedikúra pro diabetiky'] },
        { id: 'm-kurioko', type: 'one', q: 'Kuří oka a zarůstající nehty: jak je nabízet?', opts: ['Samostatná služba od 350 Kč (jako teď)', 'Příplatek k pedikúře, 80 Kč za kus', 'Obojí'] },
        { id: 'm-gellak', type: 'one', q: 'Odstranění starého gel laku jako příplatek', opts: ['100 Kč', '150 Kč', 'Nechci nabízet'] },
        { id: 'm-parafin', type: 'one', q: 'Parafínový zábal nohou jako příplatek', opts: ['150 Kč', '200 Kč', 'Nechci nabízet'] },
        { id: 'm-cena', type: 'one', q: 'Základní cena přístrojové pedikúry', opts: ['Nechat 650 Kč', 'Zvýšit na 690 Kč', 'Zvýšit na 750 Kč'] },
        { id: 'm-vecer', type: 'one', q: 'Termíny večer a o víkendu', opts: ['Po domluvě bez příplatku', 'Ano, s příplatkem 100 Kč', 'Nechci'] },
        { id: 'm-druha', type: 'one', q: 'Druhá osoba ve stejné domácnosti', opts: ['Sleva 50 Kč', 'Sleva 100 Kč', 'Bez slevy'] },
        { id: 'm-doprava', type: 'one', q: 'Doprava', opts: ['Jako teď: zdarma v Loděnici a nejbližším okolí, jinak 10 Kč/km', 'Zdarma do 10 km od Loděnice, dál 10 Kč/km', 'Paušál 50 Kč, Loděnice zdarma'] },
        { id: 'm-dojezd', type: 'one', q: 'Jak daleko chceš jezdit?', opts: ['Do 15 km', 'Do 25 km', 'Celé Opavsko po domluvě'] },
        { id: 'm-kapacita', type: 'one', q: 'Kolik klientů týdně zvládneš?', opts: ['Do 5', '6 až 10', 'Víc než 10'] },
        { id: 'm-zdravi', type: 'one', q: 'Diabetici a zdravotní stav nohou', opts: ['Mám na to kurz a diabetiky ošetřuji', 'Jen bez komplikací (bez ran a zánětů)', 'Diabetiky neošetřuji, posílám k podologovi'] },
        { id: 'm-google', type: 'one', q: 'Google firemní profil a Firmy.cz (kvůli recenzím a vyhledávání)', opts: ['Už mám', 'Založte mi ho', 'Nechci'] },
        { id: 'm-recenze', type: 'one', q: 'Recenze od spokojených klientů', opts: ['Požádám klienty sama', 'Pošlete mi hotový text zprávy pro klienty', 'Zatím ne'] },
        { id: 'm-site', type: 'one', q: 'Sociální sítě', opts: ['Jen Facebook', 'Facebook i Instagram', 'Sítě nechci'] },
        { id: 'm-fotky', type: 'one', q: 'Fotky na web (nástroje, sterilizace, práce se souhlasem klienta)', opts: ['Mám a pošlu', 'Nafotím', 'Fotky nechci'] },
        { id: 'm-poukaz', type: 'one', q: 'Dárkový poukaz', opts: ['Ano, na částku', 'Ano, na konkrétní službu', 'Nechci'] },
        { id: 'm-balicek', type: 'one', q: 'Balíček opakovaných návštěv', opts: ['3 návštěvy se slevou 10 %', '5 návštěv, šestá zdarma', 'Nechci'] },
        { id: 'm-sms', type: 'one', q: 'Připomínka klientům, že je čas na další pedikúru', opts: ['Po 4 týdnech', 'Po 6 týdnech', 'Nechci'] },
        { id: 'm-spoluprace', type: 'one', q: 'Spolupráce, která přivede víc klientů', opts: ['Domov seniorů nebo pečovatelská služba', 'Ordinace nebo lékárna', 'Zatím ne'] },
        { id: 'm-web', type: 'text', q: 'Co ti na webu chybí nebo vadí? Na co se tě klienti nejčastěji ptají?' }
      ]
    },
    letak: {
      title: 'LETÁK A6',
      items: [
        { id: 'l-logo', type: 'one', q: 'Logo nahoře', opts: ['Monogram MS s nápisem Salón MarSe (jako teď)', 'Jen monogram MS, větší', 'Logo v rámečku jako na webu'] },
        { id: 'l-nadpis', type: 'one', q: 'Nadpis', opts: ['Mobilní pedikúra u vás doma', 'Pedikúra, která přijede za vámi', 'Pěkné nohy bez cestování'] },
        { id: 'l-oblast', type: 'one', q: 'Oblast pod nadpisem', opts: ['Opava, Loděnice a okolí', 'Loděnice, Opava, Holasovice, Neplachovice a okolí', 'Opava a okolí do 20 km'] },
        { id: 'l-sleva', type: 'one', q: 'Výše slevy na první návštěvu', opts: ['10 % (asi 65 Kč)', '15 % (asi 100 Kč)', '20 % (130 Kč)'] },
        { id: 'l-platnost', type: 'one', q: 'Platnost slevy', opts: ['Do 31. 1. 2027', 'Do 28. 2. 2027 (jako teď)', 'Do 31. 3. 2027'] },
        { id: 'l-sluzby', type: 'one', q: 'Služby na letáku', opts: ['3 služby jako teď (přístrojová, s lakem, pánská a seniorská)', '3 služby + pedikúra pro diabetiky', '3 služby + dárkový poukaz'] },
        { id: 'l-doprava', type: 'one', q: 'Doprava na letáku', opts: ['Zdarma v Loděnici, jinak 10 Kč/km (jako teď)', 'Zdarma v Loděnici a okolí, jinak dle ceníku na webu', 'Paušál 50 Kč, Loděnice zdarma'] },
        { id: 'l-pata', type: 'one', q: 'Text dole na letáku (jméno, podmínky slevy, IČO, adresa)', opts: ['Nechat jako teď', 'Zkrátit: jen jméno a „sleva jednou na osobu“', 'Místo podmínek „Těším se na vás, Marcela“'] },
        { id: 'l-kontakt', type: 'one', q: 'Kontakt na letáku: telefon 734 543 120, info@salonmarse.cz, QR kód na rezervaci', opts: ['Vše v pořádku', 'E-mail info@ ještě nefunguje, dát jiný', 'Chci změnit něco jiného (napiš)'] },
        { id: 'l-pocet', type: 'text', q: 'Kolik letáků chceš roznést a do kterých obcí?' },
        { id: 'l-jine', type: 'text', q: 'Chceš na letáku ještě něco přidat nebo ubrat?' }
      ]
    }
  };
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];

  let state = {};
  try { state = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { state = {}; }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* bez úložiště jen nepamatuje */ } }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function render(setKey) {
    const set = SETS[setKey];
    const list = document.querySelector('.quiz-list[data-set="' + setKey + '"]');
    set.items.forEach((item, i) => {
      const fs = el('fieldset', 'quiz-q');
      fs.appendChild(el('legend', '', (i + 1) + '. ' + item.q));
      const a = state[item.id] || (state[item.id] = { pick: item.type === 'many' ? [] : '', note: '' });

      if (item.type !== 'text') {
        const box = el('div', 'quiz-opts');
        if (item.type === 'many') box.appendChild(el('p', 'quiz-hint', 'Můžeš zaškrtnout víc možností.'));
        item.opts.forEach((o, k) => {
          const label = el('label', 'quiz-opt');
          const inp = document.createElement('input');
          inp.type = item.type === 'many' ? 'checkbox' : 'radio';
          inp.name = item.id;
          inp.value = String(k);
          inp.checked = item.type === 'many' ? a.pick.indexOf(k) > -1 : a.pick === k;
          inp.addEventListener('change', () => {
            if (item.type === 'many') {
              a.pick = [...box.querySelectorAll('input:checked')].map(x => +x.value);
            } else {
              a.pick = k;
            }
            save(); update();
          });
          label.appendChild(inp);
          label.appendChild(el('span', 'quiz-letter', item.type === 'many' ? '' : LETTERS[k]));
          label.appendChild(el('span', '', o));
          box.appendChild(label);
        });
        fs.appendChild(box);
      }

      const nl = el('label', 'quiz-note-label', item.type === 'text' ? 'Odpověď' : 'Poznámka nebo vlastní návrh (nepovinné)');
      const ta = document.createElement('textarea');
      ta.className = 'quiz-note';
      ta.rows = item.type === 'text' ? 3 : 2;
      ta.value = a.note || '';
      const tid = 'note-' + item.id;
      ta.id = tid; nl.htmlFor = tid;
      ta.addEventListener('input', () => { a.note = ta.value; save(); update(); });
      fs.appendChild(nl);
      fs.appendChild(ta);
      list.appendChild(fs);
    });
  }

  function answered(item) {
    const a = state[item.id] || {};
    const hasPick = item.type === 'many' ? (a.pick || []).length > 0 : a.pick !== '' && a.pick != null;
    return hasPick || !!(a.note && a.note.trim());
  }

  function buildText() {
    const out = ['Dotazník Salón MarSe – odpovědi od Marcely', ''];
    Object.keys(SETS).forEach(key => {
      const set = SETS[key];
      out.push('== ' + set.title + ' ==');
      set.items.forEach((item, i) => {
        const a = state[item.id] || {};
        let ans = '';
        if (item.type === 'many') {
          ans = (a.pick || []).map(k => item.opts[k]).join(', ');
        } else if (item.type === 'one' && a.pick !== '' && a.pick != null) {
          ans = LETTERS[a.pick] + ') ' + item.opts[a.pick];
        }
        const note = (a.note || '').trim();
        if (!ans && !note) ans = '(bez odpovědi)';
        out.push((i + 1) + '. ' + item.q);
        if (ans) out.push('   → ' + ans);
        if (note) out.push('   Poznámka: ' + note);
      });
      out.push('');
    });
    return out.join('\n');
  }

  function update() {
    let done = 0, all = 0;
    Object.keys(SETS).forEach(k => SETS[k].items.forEach(it => { all++; if (answered(it)) done++; }));
    document.getElementById('quiz-progress').textContent = 'Zodpovězeno ' + done + ' z ' + all + ' otázek.';
  }

  // záložky
  const tabs = [...document.querySelectorAll('.quiz-tab')];
  function show(tab) {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        show(n); n.focus();
      }
    });
  });
  document.getElementById('go-letak').addEventListener('click', () => {
    const t = document.getElementById('tab-letak');
    show(t); t.scrollIntoView({ block: 'start' }); t.focus();
  });

  const sendBtn = document.getElementById('send-answers');
  const sendStatus = document.getElementById('send-status');
  sendBtn.addEventListener('click', async () => {
    sendBtn.disabled = true;
    sendStatus.textContent = 'Odesílám…';
    let ok = false;
    try {
      const r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: KEY, subject: 'Salón MarSe: dotazník marketing a leták – odpovědi od Marcely', from_name: 'Dotazník Salón MarSe', message: buildText() })
      });
      ok = r.ok && (await r.json()).success;
    } catch (e) { ok = false; }
    sendBtn.disabled = false;
    if (ok) {
      sendStatus.textContent = 'Hotovo, odpovědi jsou odeslané. Díky, Marcelo! Když něco změníš, můžeš je poslat znovu.';
      document.getElementById('send-fallback').hidden = true;
    } else {
      sendStatus.textContent = 'Odeslání se nepovedlo. Odpovědi zůstaly uložené, zkus to za chvíli znovu, nebo je zkopíruj a pošli Mirkovi zprávou.';
      document.getElementById('send-fallback').hidden = false;
    }
  });

  document.getElementById('copy-answers').addEventListener('click', () => {
    const status = document.getElementById('copy-status');
    const text = buildText();
    const done = () => { status.textContent = 'Odpovědi jsou zkopírované. Vlož je do zprávy nebo e-mailu Mirkovi.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, () => fallback(text, done, status));
    } else {
      fallback(text, done, status);
    }
  });
  function fallback(text, done, status) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.className = 'quiz-offscreen';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy') ? done() : (status.textContent = 'Kopírování se nepovedlo.'); }
    catch (e) { status.textContent = 'Kopírování se nepovedlo.'; }
    ta.remove();
  }

  document.getElementById('reset-answers').addEventListener('click', () => {
    if (!window.confirm('Opravdu smazat všechny odpovědi?')) return;
    state = {}; save();
    document.querySelectorAll('.quiz-list').forEach(l => { l.textContent = ''; });
    render('marketing'); render('letak'); update();
  });

  render('marketing');
  render('letak');
  update();
})();

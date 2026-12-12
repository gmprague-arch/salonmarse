/**
 * Cloudflare Worker: bezpečný „most“ mezi soukromým Google Kalendářem a webem.
 *
 * - Kalendář zůstává SOUKROMÝ. Worker si ho čte přes tajnou adresu (proměnná ICS_URL).
 * - Webu vrací jen časy „obsazeno“ – bez názvů, jmen, adres a poznámek.
 * - Odpověď smí číst jen web ze seznamu ALLOWED_ORIGIN.
 *
 * Nastavení (Cloudflare → Workers → Settings → Variables):
 *   ICS_URL         = tajná adresa ve formátu iCal z Google Kalendáře (uložit jako Secret)
 *   ALLOWED_ORIGIN  = https://adresa-webu.cz   (bez lomítka na konci; pro test lze dočasně *)
 *
 * Opakované události (denně, týdně, měsíčně, ročně, výjimky) se rozbalují.
 * Celodenní událost = zavřeno, událost s časem = klient.
 */
export default {
  async fetch(request, env, ctx) {
    const origin = env.ALLOWED_ORIGIN || '';
    const cors = {
      'Access-Control-Allow-Origin': origin,
      'Vary': 'Origin',
      'Cache-Control': 'public, max-age=120',
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff'
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'GET') return new Response('{}', { status: 405, headers: cors });

    try {
      const r = await fetch(env.ICS_URL, { cf: { cacheTtl: 120, cacheEverything: true } });
      if (!r.ok) throw new Error('ics ' + r.status);
      const events = parseIcs(await r.text());
      return new Response(JSON.stringify({ events }), { headers: cors });
    } catch (e) {
      return new Response(JSON.stringify({ events: [], error: true }), { status: 502, headers: cors });
    }
  }
};

const DAY = 86400000;
const WD = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const PRAGUE = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Prague', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
});

// "Zdi" čas = pražské hodiny zapsané jako UTC číslo; pracujeme v nich, aby opakování drželo stejnou hodinu i přes letní čas.
function utcToWall(ms) {
  const p = Object.fromEntries(PRAGUE.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
}
function wallToUtc(w) { return w - (utcToWall(w) - w); }
function wall(v) {
  const t = Date.UTC(+v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6, 8), +v.slice(9, 11) || 0, +v.slice(11, 13) || 0, +v.slice(13, 15) || 0);
  return v.endsWith('Z') ? utcToWall(t) : t;
}

function readEvents(text) {
  return text.replace(/\r?\n[ \t]/g, '').split('BEGIN:VEVENT').slice(1).map(raw => {
    const ev = { uid: '', ds: '', de: '', allDay: false, status: '', transp: '', rrule: null, exdates: [], recId: '' };
    raw.split('END:VEVENT')[0].split('BEGIN:VALARM')[0].split(/\r?\n/).forEach(line => {
      const i = line.indexOf(':');
      if (i < 0) return;
      const name = line.slice(0, i).split(';')[0], val = line.slice(i + 1).trim();
      if (name === 'UID') ev.uid = val;
      else if (name === 'DTSTART') { ev.ds = val; ev.allDay = val.length === 8; }
      else if (name === 'DTEND') ev.de = val;
      else if (name === 'STATUS') ev.status = val.toUpperCase();
      else if (name === 'TRANSP') ev.transp = val.toUpperCase();
      else if (name === 'RRULE') ev.rrule = Object.fromEntries(val.split(';').map(x => x.split('=')));
      else if (name === 'EXDATE') ev.exdates.push(...val.split(','));
      else if (name === 'RECURRENCE-ID') ev.recId = val;
    });
    return ev;
  }).filter(ev => ev.ds);
}

// Padne den d (půlnoc) do pravidla opakování, které začíná dnem s?
function matches(d, s, r) {
  const x = new Date(d), y = new Date(s), step = +(r.INTERVAL || 1);
  const byDay = r.BYDAY ? r.BYDAY.split(',') : null;
  const months = r.BYMONTH ? r.BYMONTH.split(',').map(Number) : null;
  if (months && !months.includes(x.getUTCMonth() + 1)) return false;
  if (r.FREQ === 'DAILY') return Math.round((d - s) / DAY) % step === 0 && (!byDay || byDay.includes(WD[x.getUTCDay()]));
  if (r.FREQ === 'WEEKLY') {
    const first = WD.indexOf(r.WKST || 'MO');
    const weekStart = t => t - ((new Date(t).getUTCDay() - first + 7) % 7) * DAY;
    const days = byDay || [WD[y.getUTCDay()]];
    return Math.round((weekStart(d) - weekStart(s)) / (7 * DAY)) % step === 0 && days.includes(WD[x.getUTCDay()]);
  }
  const yearDiff = x.getUTCFullYear() - y.getUTCFullYear();
  if (r.FREQ === 'MONTHLY') { if ((yearDiff * 12 + x.getUTCMonth() - y.getUTCMonth()) % step !== 0) return false; }
  else if (r.FREQ === 'YEARLY') { if (yearDiff % step !== 0 || (!months && x.getUTCMonth() !== y.getUTCMonth())) return false; }
  else return false;
  const dim = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate(), dom = x.getUTCDate();
  if (r.BYMONTHDAY) return r.BYMONTHDAY.split(',').map(Number).some(n => dom === (n > 0 ? n : dim + n + 1));
  if (byDay) return byDay.some(code => {
    const n = parseInt(code, 10) || 0;
    if (code.slice(-2) !== WD[x.getUTCDay()]) return false;
    return !n || (n > 0 ? Math.ceil(dom / 7) === n : -Math.ceil((dim - dom + 1) / 7) === n);
  });
  return dom === y.getUTCDate();
}

// Začátky všech výskytů (ve "zdi" čase) do konce sledovaného období.
function occurrences(ev, horizon) {
  const s = wall(ev.ds);
  if (!ev.rrule) return [s];
  const r = ev.rrule, out = [];
  const s0 = Math.floor(s / DAY) * DAY, time = s - s0;
  const until = r.UNTIL ? (r.UNTIL.length === 8 ? wall(r.UNTIL) + DAY - 1 : wall(r.UNTIL)) : Infinity;
  const count = r.COUNT ? +r.COUNT : Infinity;
  const skip = new Set(ev.exdates.map(wall));
  let n = 0;
  for (let d = s0, i = 0; d <= horizon && i < 20000 && n < count; d += DAY, i++) {
    if (d !== s0 && !matches(d, s0, r)) continue;
    const t = d + time;
    if (t > until) break;
    n++;                                  // vynechané výskyty se do COUNT počítají
    if (!skip.has(t)) out.push(t);
  }
  return out;
}

function parseIcs(text) {
  const now = Date.now();
  const from = now - DAY, horizon = now + 60 * DAY;   // jen příštích 60 dní
  const events = readEvents(text);
  const moved = new Set(events.filter(e => e.recId).map(e => e.uid + '|' + wall(e.recId)));
  const out = [];
  events.forEach(ev => {
    if (ev.status === 'CANCELLED') return;
    // Celodenní = zavřeno vždy (Google je výchozím nastavením značí jako "volno").
    if (!ev.allDay && ev.transp === 'TRANSPARENT') return;
    const start = wall(ev.ds);
    const length = ev.de ? wall(ev.de) - start : (ev.allDay ? DAY : 3600000);
    occurrences(ev, horizon).forEach(t => {
      if (ev.rrule && moved.has(ev.uid + '|' + t)) return;   // tento výskyt byl upraven zvlášť
      if (t + length < from || t > horizon) return;
      if (ev.allDay) out.push({ allDay: true, start: new Date(t).toISOString().slice(0, 10), end: new Date(t + length).toISOString().slice(0, 10) });
      else out.push({ allDay: false, start: new Date(wallToUtc(t)).toISOString(), end: new Date(wallToUtc(t + length)).toISOString() });
    });
  });
  return out;
}

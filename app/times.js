// حساب مواقيت الصلاة فلكيًا. كل الأوقات الناتجة طوابع زمنية بالمللي ثانية (UTC).
(function (g) {
  const R = Math.PI / 180, H = 3600000;
  const sin = d => Math.sin(d * R), cos = d => Math.cos(d * R), mod = (a, n) => ((a % n) + n) % n;

  // fajr / isha: زاوية الشمس تحت الأفق، mins: دقائق ثابتة بعد المغرب بدل زاوية العشاء
  const METHODS = {
    awqaf: { name: 'هيئة الأوقاف الليبية (جداول المدن)', fajr: 18.5, isha: 18.5 }, // الزاويتان لما هو خارج الجداول فقط
    makkah: { name: 'أم القرى، مكة', fajr: 18.5, mins: 90, ramadan: 120 },
    egypt: { name: 'الهيئة المصرية للمساحة', fajr: 19.5, isha: 17.5 },
    mwl: { name: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
    karachi: { name: 'جامعة كراتشي', fajr: 18, isha: 18 },
    isna: { name: 'أمريكا الشمالية (ISNA)', fajr: 15, isha: 15 },
    kuwait: { name: 'الكويت', fajr: 18, isha: 17.5 },
    qatar: { name: 'قطر', fajr: 18, mins: 90 },
    dubai: { name: 'الإمارات', fajr: 18.2, isha: 18.2 },
    morocco: { name: 'المغرب', fajr: 19, isha: 17 }
  };

  function sun(ms) {
    const D = ms / 86400000 + 2440587.5 - 2451545;
    const M = 357.529 + 0.98560028 * D, q = 280.459 + 0.98564736 * D;
    const L = q + 1.915 * sin(M) + 0.02 * sin(2 * M), e = 23.439 - 0.00000036 * D;
    const ra = Math.atan2(cos(e) * sin(L), cos(L)) / R / 15;
    return { dec: Math.asin(sin(e) * sin(L)) / R, eqt: mod(q / 15 - ra + 12, 24) - 12 };
  }

  function altitude(ms, lat, lon) {
    const s = sun(ms), h = (mod(ms / H, 24) + lon / 15 + s.eqt - 12) * 15;
    return Math.asin(sin(lat) * sin(s.dec) + cos(lat) * cos(s.dec) * cos(h)) / R;
  }

  function hijriMonth(y, m, d) {
    return +new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, d, 12)).replace(/\D/g, '');
  }

  // جدول أقرب مدينة ليبية ضمن 40 كم. ليبيا على UTC+2 طوال السنة
  function near(lat, lon) {
    let best = null, min = 40;
    for (const r of g.LIBYA || []) { const d = Math.hypot((r[1] - lat) * 111.2, (r[2] - lon) * 111.2 * cos(lat)); if (d < min) { min = d; best = r; } }
    return best;
  }
  function table(r, y, m, d) {
    const day = (Date.UTC(2024, m - 1, d) - Date.UTC(2024, 0, 1)) / 86400000;
    return ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].reduce((o, k, j) => {
      let v = +r[4].substr(j * 369, 4);
      for (let i = 1; i <= day; i++) v += r[4].charCodeAt(j * 369 + 3 + i) - 109;
      o[k] = Date.UTC(y, m - 1, d) + (v - 120) * 60000;
      return o;
    }, {});
  }

  // o: {lat, lon, method, hanafi, offsets:{fajr..}}
  function times(y, m, d, o) {
    const k = METHODS[o.method], base = Date.UTC(y, m - 1, d, 12) - o.lon / 15 * H;
    const noon = base - sun(base).eqt * H;
    const at = (alt, dir) => {
      let t = noon;
      for (let i = 0; i < 5; i++) {
        const s = sun(t), a = typeof alt === 'function' ? alt(s.dec) : alt;
        const c = (sin(a) - sin(o.lat) * sin(s.dec)) / (cos(o.lat) * cos(s.dec));
        if (!(Math.abs(c) <= 1)) return NaN;
        t = base - s.eqt * H + dir * Math.acos(c) / R / 15 * H;
      }
      return t;
    };
    const r = { dhuhr: noon, sunrise: at(-0.833, -1), maghrib: at(-0.833, 1) };
    r.asr = at(dec => Math.atan(1 / ((o.hanafi ? 2 : 1) + Math.tan(Math.abs(o.lat - dec) * R))) / R, 1);
    // خطوط العرض العالية: لا يتجاوز الفجر والعشاء جزءًا من الليل يتناسب مع الزاوية
    const night = 24 * H - (r.maghrib - r.sunrise);
    const f = at(-k.fajr, -1), fLim = r.sunrise - night * k.fajr / 60;
    r.fajr = f >= fLim ? f : fLim;
    if (k.mins) r.isha = r.maghrib + (k.ramadan && hijriMonth(y, m, d) === 9 ? k.ramadan : k.mins) * 60000;
    else {
      const i = at(-k.isha, 1), iLim = r.maghrib + night * k.isha / 60;
      r.isha = i <= iLim ? i : iLim;
    }
    const row = o.method === 'awqaf' && near(o.lat, o.lon);
    if (row) { const asr = r.asr; Object.assign(r, table(row, y, m, d)); if (o.hanafi) r.asr = asr; }
    for (const n in r) r[n] = Math.round(r[n] / 60000 + ((o.offsets || {})[n] || 0)) * 60000;
    return r;
  }

  function qibla(lat, lon) {
    const a = 21.4225, d = 39.8262 - lon;
    return mod(Math.atan2(sin(d), cos(lat) * Math.tan(a * R) - sin(lat) * cos(d)) / R, 360);
  }
  g.Prayer = { METHODS, times, altitude, qibla, near };
})(globalThis);

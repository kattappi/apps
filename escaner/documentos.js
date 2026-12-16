// Documentos que NO son el DNI español: pasaportes, TIE, carnés de otros países (2 o 3 líneas <<<<) y permisos de conducir.
// Nada sale de este dispositivo. Lo que lleva número de control solo se da por bueno si cuadra.
(function (g) {
  const ISO = new Set(('ABW AFG AGO AIA ALA ALB AND ARE ARG ARM ASM ATA ATF ATG AUS AUT AZE BDI BEL BEN BES BFA BGD BGR BHR BHS BIH BLM BLR BLZ BMU BOL BRA BRB BRN BTN BVT BWA CAF CAN CCK CHE CHL CHN CIV CMR COD COG COK COL COM CPV CRI CUB CUW CXR CYM CYP CZE DEU DJI DMA DNK DOM DZA ECU EGY ERI ESH ESP EST ETH FIN FJI FLK FRA FRO FSM GAB GBR GEO GGY GHA GIB GIN GLP GMB GNB GNQ GRC GRD GRL GTM GUF GUM GUY HKG HMD HND HRV HTI HUN IDN IMN IND IOT IRL IRN IRQ ISL ISR ITA JAM JEY JOR JPN KAZ KEN KGZ KHM KIR KNA KOR KWT LAO LBN LBR LBY LCA LIE LKA LSO LTU LUX LVA MAC MAF MAR MCO MDA MDG MDV MEX MHL MKD MLI MLT MMR MNE MNG MNP MOZ MRT MSR MTQ MUS MWI MYS MYT NAM NCL NER NFK NGA NIC NIU NLD NOR NPL NRU NZL OMN PAK PAN PCN PER PHL PLW PNG POL PRI PRK PRT PRY PSE PYF QAT REU ROU RUS RWA SAU SDN SEN SGP SGS SHN SJM SLB SLE SLV SMR SOM SPM SRB SSD STP SUR SVK SVN SWE SWZ SXM SYC SYR TCA TCD TGO THA TJK TKL TKM TLS TON TTO TUN TUR TUV TWN TZA UGA UKR UMI URY USA UZB VAT VCT VEN VGB VIR VNM VUT WLF WSM YEM ZAF ZMB ZWE').split(' '));
  const RARO = { D: 'DEU', GBD: 'GBR', GBN: 'GBR', GBO: 'GBR', GBP: 'GBR', GBS: 'GBR', ROM: 'ROU', ZAR: 'COD', TMP: 'TLS', DDR: 'DEU', BUR: 'MMR' };
  const num = s => s.replace(/[OQD]/g, '0').replace(/[IL]/g, '1').replace(/Z/g, '2').replace(/S/g, '5').replace(/B/g, '8').replace(/G/g, '6');
  const let_ = s => s.replace(/0/g, 'O').replace(/1/g, 'I').replace(/2/g, 'Z').replace(/5/g, 'S').replace(/8/g, 'B').replace(/6/g, 'G');
  const control = s => { let t = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; t += (c === '<' ? 0 : /\d/.test(c) ? +c : c.charCodeAt(0) - 55) * [7, 3, 1][i % 3]; } return String(t % 10); };
  const letraOk = d => /^\d{8}[A-Z]$/.test(d) && 'TRWAGMYFPDXBNJZSQVHLCKE'[+d.slice(0, 8) % 23] === d[8];
  const nieOk = d => /^[XYZ]\d{7}[A-Z]$/.test(d) && letraOk('XYZ'.indexOf(d[0]) + d.slice(1));
  const fechaOk = (a, m, d) => { const x = new Date(Date.UTC(a, m - 1, d)); return x.getUTCFullYear() === a && x.getUTCMonth() === m - 1 && x.getUTCDate() === d; };
  const iso = (a, m, d) => a + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  const sin = s => s.replace(/</g, '');
  // País de la nacionalidad: '' si el código no existe (apátridas, organismos…) → se pone a mano
  function pais(t) { const x = sin(let_(t)), y = RARO[x] || x; return ISO.has(y) ? y : ''; }
  // Fecha AAMMDD con su número de control. null = no cuadra; {v:''} = el documento no la lleva completa
  function fecha(z, c, futura) {
    if (/^[0-9OQDILZSBG<]{6}$/.test(z) && /</.test(z)) return control(num(z)) === num(c) || (c === '<' && z === '<<<<<<') ? { v: '' } : null;
    const n = num(z); if (!/^\d{6}$/.test(n) || control(n) !== num(c)) return null;
    const hy = new Date().getFullYear() % 100, yy = +n.slice(0, 2), a = futura ? 2000 + yy : (yy > hy ? 1900 : 2000) + yy, m = +n.slice(2, 4), d = +n.slice(4);
    return fechaOk(a, m, d) ? { v: iso(a, m, d) } : (m === 0 || d === 0) ? { v: '' } : null;
  }
  // Número de documento: tal cual, o cambiando UNA letra/número parecido si además cuadra el control general del documento
  const PAR = { O: '0', '0': 'O', I: '1', '1': 'I', Z: '2', '2': 'Z', S: '5', '5': 'S', B: '8', '8': 'B', Q: '0', D: '0' };
  function numero(z, c, general) {
    if (!/^[A-Z0-9][A-Z0-9<]{8}$/.test(z) || !/\d/.test(num(z)) || /<[A-Z0-9]/.test(z.replace(/<+$/, '').replace(/^.{1,8}<(?=.)/, ''))) return '';
    c = num(c); if (control(z) === c) return z;
    const v = []; for (let i = 0; i < 9; i++) if (PAR[z[i]]) { const y = z.slice(0, i) + PAR[z[i]] + z.slice(i + 1); if (control(y) === c && general(y)) v.push(y); }
    return v.length === 1 ? v[0] : '';
  }
  const limN = x => x.replace(/<[KCLS<]{3,}$/, '<').replace(/</g, ' ').replace(/\s+/g, ' ').trim();
  // «APELLIDOS<<NOMBRE<SEGUNDO<<<<». Hay países con un solo nombre: va en apellidos.
  function nombres(t, largo) {
    t = let_(t || ''); if (!/^[A-Z][A-Z<]+$/.test(t)) return null;
    const p = t.indexOf('<<'), a = limN(p < 0 ? t : t.slice(0, p)), r = p < 0 ? '' : t.slice(p + 2).replace(/<<.*$/, '<'), n = limN(r).replace(/ [KCLS]{2,}$/, '');
    if (!a || a.length < 2 || /(.)\1\1/.test(a + ' ' + n)) return null; if (p < 0 && t.length < largo - 1) return null;
    return { apellidos: a, nombre: /^[KCLS]{3,}$/.test(n) ? '' : n, cortado: t.length >= largo && !/<$/.test(t) };
  }
  const base = o => Object.assign({ tipo: 'OTRO', numero: '', soporte: '', apellidos: '', nombre: '', nacionalidad: '', nacimiento: '', caducidad: '', sexo: '', emisor: '' }, o);
  const sx = c => c === '<' ? 'X' : c;

  // Pasaporte (2 × 44) y carné de 2 líneas (2 × 36): la segunda línea empieza igual
  function dos(ls) {
    for (let i = 0; i < ls.length; i++) for (let k = 0; k <= 2; k++) {
      const z = ls[i].slice(k); if (z.length < 28 || !/^[MFX<]$/.test(z[20])) continue;
      const f = fecha(z.slice(13, 19), z[19]), c = fecha(z.slice(21, 27), z[27], 1); if (!f || !c) continue;
      let l1 = null, a = 0; for (const q of [i - 1, i - 2]) { const m = q >= 0 && /^.{0,2}?([PIACV1])([A-Z0-9<])([A-Z0-9<]{3})(.{8,})$/.exec(ls[q]); if (m && /<</.test(m[4])) { l1 = m; a = ls[q].length; break; } }
      const t = l1 ? l1[1] : '', L = t === 'P' ? 44 : 36, gen = y => z.length >= L && control(y + z[9] + num(z.slice(13, 20)) + num(z.slice(21, 28)) + z.slice(28, L - 1)) === num(z[L - 1]);
      const n = numero(z.slice(0, 9), z[9], gen); if (!n) continue;
      if (t === 'V') return { visado: 1 }; if (!t) return { parcial: 1 };
      const nm = nombres(l1[4], t === 'P' ? 39 : 31) || {}, em = pais(l1[3]);
      return base({ tipo: t === 'P' ? 'PAS' : 'OTRO', numero: sin(n), nacionalidad: cerca(z.slice(10, 13), em), nacimiento: f.v, caducidad: c.v, sexo: sx(z[20]), emisor: em, ...nm });
    }
    return null;
  }
  // Carné francés antiguo (2 × 36, orden propio)
  function frances(ls) {
    for (let i = 1; i < ls.length; i++) {
      const m = /^.{0,2}?[I1]DFRA([A-Z<]{2,25})/.exec(ls[i - 1]); if (!m) continue;
      for (let k = 0; k <= 2; k++) { const z = ls[i].slice(k); if (z.length < 35) continue; const n = num(z.slice(0, 4)) + z.slice(4, 7) + num(z.slice(7, 12)), f = fecha(z.slice(27, 33), z[33]); if (!/^\d{4}[A-Z0-9]{3}\d{5}$/.test(n) || !/^[MF]$/.test(z[34]) || !f) continue;
        const nn = [n, n.slice(0, 4) + num(n.slice(4, 7)) + n.slice(7)].find(x => control(x) === num(z[12])); if (!nn) continue;
        return base({ numero: nn, nacionalidad: 'FRA', emisor: 'FRA', nacimiento: f.v, sexo: z[34], apellidos: limN(let_(m[1])), nombre: limN(let_(z.slice(13, 27)).replace(/<<+(?=[A-Z])/g, '<')), cortado: !/<$/.test(z.slice(13, 27)) }); }
    }
    return null;
  }
  // Carnés y tarjetas de 3 líneas (3 × 30): TIE español y carnés de casi todo el mundo
  function tres(ls) {
    for (let i = 1; i < ls.length; i++) {
      const b = /^.{0,2}?([0-9OQDILZSBG<]{6})([0-9OQDILZSBG<])([MFX<])([0-9OQDILZSBG<]{6})([0-9OQDILZSBG<])([A-Z0-9<]{3})(.*)$/.exec(ls[i]); if (!b) continue;
      const f = fecha(b[1], b[2]), c = fecha(b[4], b[5], 1); if (!f || !c || (!f.v && !c.v)) continue;
      const m = /^.{0,2}?([IAC1LNPR])([A-Z0-9<])([A-Z0-9<]{3})([A-Z0-9<]{9})([A-Z0-9<])([A-Z0-9<]*)/.exec(ls[i - 1]); if (!m) continue;
      const op = m[6].slice(0, 15), gen = y => op.length === 15 && b[7].length >= 12 && control(y + num(m[5]) + op + num(b[1] + b[2]) + num(b[4] + b[5]) + b[7].slice(0, 11)) === num(b[7][11]);
      let n = ''; const la = m[5] === '<' && /^([A-Z0-9]{1,13})([0-9OQDILZSBG])(<|$)/.exec(op);       // número de más de 9 cifras (Bélgica, Portugal…)
      if (la && [m[4] + la[1], m[4] + '<' + la[1]].some(x => control(x) === num(la[2]))) n = m[4] + la[1]; else n = numero(m[4], m[5], gen);
      if (!n) continue; const em = pais(m[3]), nm = nombres(ls[i + 1], 30) || {}, o = { nacionalidad: cerca(b[6], em), emisor: em, nacimiento: f.v, caducidad: c.v, sexo: sx(b[3]), ...nm };
      if (em === 'ESP') { // TIE: el NIE va en los datos opcionales y lleva su letra. El DNI español lo lee lector.js
        const q = /^([XYZ])(.{7})(.)/.exec(op), d = q && q[1] + num(q[2]) + let_(q[3]); if (d && nieOk(d)) return base({ ...o, tipo: 'NIE', numero: d, soporte: sin(n) }); continue; }
      return base({ ...o, numero: sin(n) });
    }
    return null;
  }
  const cerca = (z, em) => { const y = pais(z), x = let_(z); return y || (em && [...x].filter((q, i) => q === em[i]).length === 2 ? em : ''); };
  // Une los trozos de una misma línea y la deja en A-Z 0-9 <
  function lineas(it) {
    const s = it.filter(x => !x.v).slice().sort((a, b) => a.y - b.y), f = [];
    for (const x of s) { const u = f.find(r => Math.abs(r.y - x.y) < Math.min(r.h, x.h) * .45); if (u) { u.p.push(x); } else f.push({ y: x.y, h: x.h, p: [x] }); }
    return f.flatMap(r => { const p = r.p.sort((a, b) => a.x - b.x), li = t => t.toUpperCase().replace(/[«»]/g, '<<').replace(/[‹›≤＜〈({\[]/g, '<').replace(/[^A-Z0-9<]/g, ''), j = li(p.map(x => x.t).join('')); return /^<*\d?<*$/.test(j) ? [] : (j.length >= 10 && (/</.test(j) || j.length >= 24 || /^[I1]DFRA/.test(j) || (x => x && !/[a-z ,.]/.test(x))(p.map(x => x.t).join('')))) ? [j] : []; });
  }
  function mrz(it) { const ls = lineas(it); return frances(ls) || tres(ls) || dos(ls); }

  // ---- Permiso de conducir (modelo europeo): datos numerados 1, 2, 3, 4a, 4b, 5. Sin números de control → todo «confirma»
  const fold = s => s.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const txt = s => s.toUpperCase().replace(/[^A-ZÀ-ÖØ-ÞĀ-Ž' \-]/g, ' ').replace(/\s+/g, ' ').replace(/^[-' ]+|[-' ]+$/g, '');
  const fech = s => [...s.matchAll(/(\d{2})[ .\-\/]{1,2}(\d{2})[ .\-\/]{1,2}(\d{4}|\d{2})(?!\d)/g)].map(m => { const a = m[3].length === 4 ? +m[3] : null; return { a, d: +m[1], m: +m[2], c: +m[3] }; });
  function permiso(it) {
    const s = it.filter(x => !x.v), r = {}, todo = fold(s.map(x => x.t).join(' '));
    for (const x of s) { const m = /^\s*(4\s?[abcdABCD]|[1235])\s*[.,:)]?\s*(.*)$/.exec(x.t); if (!m || !/^\s*(4\s?[abcdABCD]|[1235]\s*[.,:)]|[1235]$|[1235]\s+[A-ZÀ-Þ0-9])/.test(x.t)) continue; const k = m[1].toLowerCase().replace(/\s/g, ''); if (r[k]) continue;
      const de = s.filter(z => z !== x && Math.abs(z.y - x.y) < x.h * .5 && z.x > x.x + x.w * .5 && !/^\s*(4\s?[abcd]|[1235])\s*[.,:)]/i.test(z.t)).sort((a, b) => a.x - b.x); r[k] = { x, t: [m[2], ...de.map(z => z.t)].join(' ').trim() }; }
    const rot = /PERMISO DE CONDU|PERMIS DE CONDU|DRIVING LICEN|FUHRERSCHEIN|PATENTE DI GUIDA|CARTA DE CONDU|RIJBEWIJS|PRAWO JAZDY|PERMIS DE CONDUCERE|KORKORT|KOREKORT|FORERKORT|AJOKORTTI|CEADUNAS TIOMANA|VEZETOI ENGED|VODICSKY|RIDICSKY|VOZNISKO|VOZACKA/.test(todo);
    if (!r[1] || !r[2] || !r[3] || !r[5] || !(rot || r['4b'] || r['4a'])) return null;
    const ali = [1, 2, 3].map(k => r[k].x.x); if (Math.max(...ali) - Math.min(...ali) > .06 || !(r[1].x.y < r[2].x.y && r[2].x.y < r[3].x.y)) return null;
    // los apellidos y el nombre pueden ocupar dos líneas
    const sig = (a, b) => s.filter(z => z.y > a.x.y + a.x.h * .5 && z.y < b.x.y - b.x.h * .5 && z.x >= a.x.x - .01 && z.x < a.x.x + .12 && !/\d/.test(z.t)).sort((p, q) => p.y - q.y).map(z => z.t).join(' ');
    const hy = new Date().getFullYear(), na = fech(r[3].t)[0], ca = fech((r['4b'] || { t: '' }).t)[0], ff = (q, fut) => { if (!q) return ''; const a = q.a || (fut ? 2000 + q.c : (q.c > hy % 100 ? 1900 : 2000) + q.c); return a > 1900 && fechaOk(a, q.m, q.d) ? iso(a, q.m, q.d) : ''; };
    const n = r[5].t.toUpperCase().replace(/[^A-Z0-9]/g, ''), ap = txt(r[1].t + ' ' + sig(r[1], r[2])), no = txt(r[2].t + ' ' + sig(r[2], r[3])); if (!ap || !no || n.length < 5 || !/\d/.test(n)) return null;
    const es = /ESPANA|CONDUCCION/.test(todo), q = num(n.slice(0, -1)) + let_(n.slice(-1)), dn = letraOk(q) ? q : /^[XYZ]/.test(n) && nieOk(n[0] + num(n.slice(1, -1)) + let_(n.slice(-1))) ? n[0] + num(n.slice(1, -1)) + let_(n.slice(-1)) : ''; if (es && !dn) return null;
    return base({ permiso: 1, numero: es ? dn : n, apellidos: ap, nombre: no, nacimiento: ff(na), caducidad: ff(ca, 1), emisor: es ? 'ESP' : '' });
  }
  // Tildes, ñ y diéresis: las líneas <<<< no las llevan; se toman de lo impreso si es la misma palabra
  const TR = [['Ä', 'AE'], ['Ö', 'OE'], ['Ü', 'UE'], ['ß', 'SS'], ['Å', 'AA'], ['Ø', 'OE'], ['Æ', 'AE'], ['Ñ', 'N'], ['Ł', 'L'], ['Đ', 'D'], ['Þ', 'TH'], ['Œ', 'OE'], ['Ð', 'D'], ['ẞ', 'SS'], ['İ', 'I'], ['I', 'I']];
  const icao = s => { let t = s.replace(/ß/g, 'ẞ').toUpperCase(); TR.forEach(([a, b]) => t = t.split(a).join(b)); return fold(t).replace(/[^A-Z]+/g, ' ').trim(); }, simple = s => fold(s.replace(/ß/g, 'ss').toUpperCase().replace(/Ł/g, 'L').replace(/Ø/g, 'O').replace(/Đ/g, 'D')).replace(/[^A-Z]+/g, ' ').trim();
  function bonito(v, it) { if (!v) return ''; const c = it.filter(x => !x.v && !/</.test(x.t)).flatMap(x => [x.t, x.t.replace(/^\s*\d[.\s]+/, '')]).map(txt).filter(t => /[^\x00-\x7f]/.test(t) && (icao(t) === v.replace(/-/g, ' ') || simple(t) === v)); return c[0] || ''; }
  function lee(it) {
    const o = mrz(it) || permiso(it); if (!o || o.visado || o.parcial) return o;
    const vis = it.filter(x => !x.v && !/</.test(x.t)).flatMap(x => [x.t, ...x.t.split('/')]).map(x => simple(txt(x))).filter(x => x.length > 1);
    if (!o.permiso && o.apellidos && !o.nombre) { // se han perdido los «<<» del medio: lo parte lo impreso
      const j = o.apellidos.replace(/ /g, ''), a = vis.find(x => j.startsWith(x.replace(/ /g, '')) && vis.some(y => x.replace(/ /g, '') + y.replace(/ /g, '') === j)); if (a) { const y = vis.find(y => a.replace(/ /g, '') + y.replace(/ /g, '') === j); o.apellidos = a; o.nombre = y; } }
    o._visto = !!o.nombre && vis.includes(o.apellidos) && vis.includes(o.nombre);
    if (!o.permiso) { o._bonito = { apellidos: bonito(o.apellidos, it), nombre: bonito(o.nombre, it) }; }
    return o;
  }
  // Varias lecturas del mismo documento: cada dato, el que más se repite (mínimo 2 iguales)
  class Votos {
    constructor() { this.d = {}; }
    suma(o) {
      const k = (o.permiso ? 'c' : o.tipo) + o.numero, u = this.d[k] = this.d[k] || { n: 0, v: {}, b: {}, m: {}, o: o }; u.n++;
      for (const c of ['nacionalidad', 'nacimiento', 'caducidad', 'sexo', 'soporte', 'emisor']) { const m = u.v[c] = u.v[c] || {}; m[o[c]] = (m[o[c]] || 0) + 1; }
      if (o.apellidos) { const q = o.apellidos + '<<' + o.nombre + '<<' + (o.cortado ? 1 : ''); u.m[q] = (u.m[q] || 0) + (o._visto ? 2 : 1); }   // visto también impreso: vale por dos
      if (o._bonito) for (const c in o._bonito) if (o._bonito[c]) { const m = u.b[c] = u.b[c] || {}; m[o._bonito[c]] = (m[o._bonito[c]] || 0) + 1; }
      return this.listo(u);
    }
    listo(u) {
      const min = u.o.permiso ? 3 : 2, top = m => Object.entries(m || {}).sort((a, b) => b[1] - a[1]); if (u.n < min) return null;
      const r = base({ tipo: u.o.tipo, numero: u.o.numero, permiso: u.o.permiso }); r.dudas = []; r.faltan = [];
      for (const c in u.v) { const t = top(u.v[c]).filter(x => x[0]); if (t.length && (t[0][1] >= 2 || u.n >= 8) && (!t[1] || t[0][1] > t[1][1])) r[c] = t[0][0]; else if (u.n < 5 && c !== 'soporte' && c !== 'emisor' && !(c === 'sexo' && u.o.permiso) && !(c === 'nacionalidad' && u.o.permiso)) return null; }
      let t = top(u.m), con = t.filter(x => x[0].split('<<')[1]); if (con.length && con[0][1] >= 2) t = con; else if (u.n < 6) return null;   // un solo nombre: solo tras insistir
      if (!t.length || (t[1] && t[0][1] < 1.5 * t[1][1]) || t[0][1] < min) { if (u.n < 10) return null; r.dudas.push('apellidos y nombre'); }
      if (t.length) { const q = t[0][0].split('<<'); r.apellidos = q[0]; r.nombre = q[1]; r.cortado = !!q[2]; } else r.faltan.push('apellidos');
      for (const c of ['apellidos', 'nombre']) { const b = top(u.b[c])[0]; if (b && (icao(b[0]) === r[c] || simple(b[0]) === r[c])) { r[c] = b[0]; r.tildes = 1; } }
      if (r.cortado) r.dudas.push('nombre y apellidos (el documento los lleva recortados)');
      if (u.o.permiso) r.dudas.push('todos los datos (el permiso de conducir no lleva comprobación)');
      if (!r.nacimiento) r.faltan.push('fecha de nacimiento'); if (!r.nacionalidad) r.faltan.push('nacionalidad');
      if (!r.nombre) r.faltan.push('nombre (en el documento solo se ve uno)');
      r.caducado = !!r.caducidad && r.caducidad < new Date().toISOString().slice(0, 10); return r;
    }
  }
  // Ficha del hotel
  function ficha(x) {
    const t = x.apellidos.split(' '), es = x.nacionalidad === 'ESP' || (x.permiso && x.emisor === 'ESP' && /^\d/.test(x.numero)), par = es && t.length === 2;
    if (es && t.length > 2) x.dudas.push('dónde acaba el primer apellido');
    return { tipoDocumento: x.tipo, numeroDocumento: x.numero, soporteDocumento: x.soporte || '', nombre: x.nombre, apellido1: par ? t[0] : x.apellidos, apellido2: par ? t[1] : '', fechaNacimiento: x.nacimiento, nacionalidad: x.nacionalidad, sexo: { M: 'H', F: 'M', X: 'O' }[x.sexo] || '', dudas: [...new Set(x.dudas)].concat(x.caducado ? ['está CADUCADO'] : []), faltan: x.faltan };
  }
  g.Docs = { mrz, permiso, lee, Votos, ficha, pais, control, lineas };
})(typeof window === 'undefined' ? globalThis : window);

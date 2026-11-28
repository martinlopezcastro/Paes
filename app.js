(() => {
'use strict';
/* ========= utilidades ========= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS = {prog:'paesm1.v3.prog', cl:'paesm1.v3.claves', set:'paesm1.v3.set', theme:'paesm1.theme'};
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const today = () => new Date().toLocaleDateString('sv');
const LET = ['A','B','C','D'];
const NIVEL = {1:'Básico', 2:'Intermedio', 3:'Avanzado', 0:'Guía', 4:'MateAnto'};
const EJES = ['Números','Álgebra y Funciones','Geometría','Probabilidad y Estadística'];
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const fmt = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; };
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
function download(name, obj) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], {type:'application/json'}));
  a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 500);
}
const pickFile = cb => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
  i.onchange = () => { const f = i.files[0]; if (!f) return; f.text().then(t => { try { cb(JSON.parse(t)); } catch { toast('Archivo no válido'); } }); }; i.click(); };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const imgSrc = e => e.b === 'M' ? `./img/ma/${e.id}.webp` : `./img/${e.id}.webp`;

/* ========= estado ========= */
let DATA = [], BYID = new Map(), FORM = [], BASE_CL = {};
let LOCAL_CL = load(LS.cl, {});
let P = load(LS.prog, {res:{}, days:{}});
let SET = Object.assign({meta:10, showRight:true, f:{b:'all', eje:'all', u:'all', v:'all', est:'pend', ord:'sec', q:''}}, load(LS.set, {}));
const key = id => LOCAL_CL[id] || BASE_CL[id] || null;
const status = id => P.res[id]?.s || null;
const saveP = () => save(LS.prog, P);
const saveS = () => save(LS.set, SET);

function record(id, ok, ans) {
  const r = P.res[id] || {n:0, k:0};
  r.n++; if (ok) r.k++; r.s = ok ? 'ok' : 'bad'; r.ans = ans || null; r.t = Date.now();
  P.res[id] = r;
  const d = (P.days[today()] ||= {ok:0, bad:0}); ok ? d.ok++ : d.bad++;
  saveP();
}
function streak() {
  let n = 0; const d = new Date();
  if (!P.days[d.toLocaleDateString('sv')]) d.setDate(d.getDate() - 1);
  while (P.days[d.toLocaleDateString('sv')]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function totals(list = DATA) {
  let ok = 0, bad = 0;
  for (const e of list) { const s = status(e.id); if (s === 'ok') ok++; else if (s === 'bad') bad++; }
  return {total:list.length, ok, bad, nw:list.length - ok - bad};
}

/* ========= tema ========= */
function setTheme(t) {
  document.documentElement.dataset.theme = t; $('#themeBtn').textContent = t === 'dark' ? '☀' : '☾';
  $('#themeColor').content = t === 'dark' ? '#12151c' : '#f6f5f1'; save(LS.theme, t);
}
setTheme(load(LS.theme, matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
$('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

/* ========= navegación ========= */
let curView = 'home';
function go(v) {
  if (curView === 'exam' && v !== 'exam') stopTimer();
  curView = v;
  $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.view === v));
  ({home:renderHome, practice:renderPractice, exam:renderExamHome, progress:renderProgress, formulas:renderFormulas, teacher:renderTeacher}[v] || (() => {}))();
  if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
  window.scrollTo({top:0});
}
$('#nav').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.view); };

/* ========= inicio ========= */
function ringSVG(p) {
  const r = 40, c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="10"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c * Math.min(p,100) / 100} ${c}" transform="rotate(-90 50 50)"/><text x="50" y="57" text-anchor="middle" font-size="22">${p}%</text></svg>`;
}
function renderHome() {
  const t = totals(), hoy = P.days[today()] || {ok:0, bad:0}, hechas = hoy.ok + hoy.bad;
  const falladas = t.bad;
  $('#v-home').innerHTML = `
  <div class="hero"><div><span class="small">Preparación PAES · Matemática 1</span><h1>${t.ok ? 'Sigue así, vas ' + pct(t.ok, t.total) + '% del banco' : 'Entrena M1, una pregunta a la vez'}</h1>
    <p>${t.total.toLocaleString('es')} preguntas con figuras reales. Las que resuelves bien no vuelven a aparecer.</p>
    <div class="row" style="margin-top:12px"><button class="btn" data-go="practice">${t.ok || t.bad ? 'Continuar' : 'Empezar'} →</button>
    ${falladas ? `<button class="btn" data-fail="1">Repasar ${falladas} fallada${falladas>1?'s':''}</button>` : ''}</div></div>${ringSVG(pct(t.ok, t.total))}</div>
  <div class="stats">
    <div class="stat"><b>${t.ok}</b><span>resueltas</span></div>
    <div class="stat"><b>${t.bad}</b><span>por repasar</span></div>
    <div class="stat"><b>${hechas}/${SET.meta}</b><span>meta de hoy</span></div>
    <div class="stat"><b>${streak()} 🔥</b><span>días seguidos</span></div>
  </div>
  <h2>Por eje</h2><div class="axes">${EJES.map(ej => { const l = DATA.filter(e => e.eje === ej), x = totals(l);
    return `<button class="axis" data-eje="${esc(ej)}"><b>${ej}</b><div class="bar"><i class="o" style="width:${pct(x.ok,x.total)}%"></i><i class="b" style="width:${pct(x.bad,x.total)}%"></i></div><small>${x.ok} de ${x.total} resueltas${x.bad ? ' · ' + x.bad + ' falladas' : ''}</small></button>`; }).join('')}</div>`;
}
$('#v-home').onclick = e => {
  const g = e.target.closest('[data-go]'), f = e.target.closest('[data-fail]'), a = e.target.closest('[data-eje]');
  if (g) go(g.dataset.go);
  else if (f) { Object.assign(SET.f, {est:'falladas', eje:'all', u:'all', v:'all', b:'all', q:''}); saveS(); go('practice'); }
  else if (a) { Object.assign(SET.f, {eje:a.dataset.eje, u:'all', est:'pend'}); saveS(); go('practice'); }
};

/* ========= práctica ========= */
let Q = {ids:[], i:0}, CS = {sel:null, done:false, ok:null};
const F = () => SET.f;
function matches(e) {
  const f = F();
  if (f.b !== 'all' && e.b !== f.b) return false;
  if (f.eje !== 'all' && e.eje !== f.eje) return false;
  if (f.u !== 'all' && e.u !== f.u) return false;
  if (f.v !== 'all' && String(e.v) !== f.v) return false;
  if (f.q) { const q = f.q.toLowerCase(); if (!(`${e.t} ${e.u} ${e.eje} ${e.g}`.toLowerCase().includes(q))) return false; }
  return estOK(e.id);
}
function estOK(id) {
  const s = status(id), est = F().est;
  return est === 'todas' || (est === 'pend' && s !== 'ok') || (est === 'nuevas' && !s) || (est === 'falladas' && s === 'bad') || (est === 'resueltas' && s === 'ok');
}
function fillUnits() {
  const f = F(), seen = new Set(), opts = ['<option value="all">Todas</option>'];
  for (const e of DATA) {
    if ((f.b !== 'all' && e.b !== f.b) || (f.eje !== 'all' && e.eje !== f.eje) || seen.has(e.u)) continue;
    seen.add(e.u); opts.push(`<option value="${esc(e.u)}">${esc((e.b === 'M' ? '🅼 ' : '') + e.u)}</option>`);
  }
  $('#fU').innerHTML = opts.join('');
  if (!seen.has(f.u)) f.u = 'all'; $('#fU').value = f.u;
}
function buildQueue(keepId) {
  const ids = DATA.filter(matches).map(e => e.id);
  Q.ids = F().ord === 'rand' ? shuffle(ids) : ids;
  Q.i = keepId && Q.ids.includes(keepId) ? Q.ids.indexOf(keepId) : 0;
}
let firstPractice = true;
function renderPractice() {
  const f = F();
  if (firstPractice) { firstPractice = false; if (matchMedia('(max-width:700px)').matches) $('#filtersBox').open = false; }
  $('#fB').value = f.b; $('#fEje').value = f.eje; $('#fV').value = f.v; $('#fEst').value = f.est; $('#fOrd').value = f.ord; $('#fQ').value = f.q;
  fillUnits(); buildQueue(); showQ();
}
function summary() {
  const n = Q.ids.length; $('#fSummary').textContent = `${n} pregunta${n === 1 ? '' : 's'}`;
}
function showQ() {
  summary(); drawMap();
  const box = $('#qArea');
  if (!Q.ids.length) {
    box.innerHTML = `<div class="panel empty"><div class="big">${F().est === 'pend' ? '🎉' : '🔍'}</div><h2>${F().est === 'pend' ? '¡No quedan pendientes con este filtro!' : 'No hay preguntas con este filtro'}</h2>
      <p class="muted">${F().est === 'pend' ? 'Resolviste todo lo que filtraste. Cambia de unidad o repasa las resueltas.' : 'Prueba con otro eje, unidad o estado.'}</p>
      <button class="btn pri" id="resetF">Ver todas las pendientes</button></div>`;
    $('#resetF').onclick = () => { SET.f = {b:'all', eje:'all', u:'all', v:'all', est:'pend', ord:'sec', q:''}; saveS(); renderPractice(); };
    return;
  }
  const e = BYID.get(Q.ids[Q.i]); CS = {sel:null, done:false, ok:null};
  const s = status(e.id), k = key(e.id), r = P.res[e.id];
  box.innerHTML = `<article class="qcard" aria-live="polite">
    <div class="row between"><div class="chips"><span class="chip">${e.b === 'L' ? 'Libro 1000' : 'MateAnto'}</span><span class="chip">${esc(e.u)}</span><span class="chip">${e.b === 'L' ? NIVEL[e.v] + ' · ' + esc(e.g) : esc(e.g)}</span><span class="chip">Pregunta ${e.n}</span>
      ${s === 'ok' ? '<span class="chip s-ok">✓ Resuelta</span>' : s === 'bad' ? '<span class="chip s-bad">Fallada</span>' : ''}</div>
      <span class="muted small">${Q.i + 1} de ${Q.ids.length}</span></div>
    <div class="qimg" id="qimg"><img src="${imgSrc(e)}" width="${e.w}" height="${e.h}" alt="Enunciado de la pregunta ${e.n} de ${esc(e.u)}. Contiene figuras o tablas si corresponde."></div>
    <p class="muted small" style="margin:6px 0 0;text-align:center">Toca la imagen para ampliarla</p>
    <div class="alts" role="group" aria-label="Alternativas">${LET.map(l => `<button class="alt" data-l="${l}">${l}</button>`).join('')}</div>
    <div id="fb"></div>
    <div class="nav"><button class="btn" id="prevQ" ${Q.i ? '' : 'disabled'}>← Anterior</button>
      <button class="btn" id="skipQ">Saltar</button><button class="btn pri" id="nextQ">Siguiente →</button></div>
    ${k ? '' : '<p class="muted small" style="margin-top:10px">Esta pregunta aún no tiene clave: resuélvela en tu cuaderno, marca una alternativa si quieres y autoevalúate.</p>'}
  </article>`;
  if (!k) $('#fb').innerHTML = selfEval();
  $('#qimg').onclick = () => zoom(imgSrc(e));
  $$('.alt', box).forEach(b => b.onclick = () => choose(b.dataset.l));
  $('#prevQ').onclick = () => { if (Q.i) { Q.i--; showQ(); } };
  $('#skipQ').onclick = nextQ; $('#nextQ').onclick = nextQ;
  bindSelf();
  const prev = BYID.get(Q.ids[Q.i + 1]); if (prev) new Image().src = imgSrc(prev);
}
const selfEval = () => `<div class="fb info">Sin clave: ¿cómo te fue?<div class="row" style="margin-top:8px"><button class="btn ok" data-self="1">✓ Lo resolví bien</button><button class="btn bad" data-self="0">✗ No me salió</button></div></div>`;
function bindSelf() { $$('[data-self]').forEach(b => b.onclick = () => { finish(b.dataset.self === '1'); }); }
function choose(l) {
  const e = BYID.get(Q.ids[Q.i]), k = key(e.id);
  if (CS.done) return;
  CS.sel = l; $$('#qArea .alt').forEach(b => b.classList.toggle('sel', b.dataset.l === l));
  if (k) finish(l === k, l);
}
function finish(ok, l) {
  const e = BYID.get(Q.ids[Q.i]), k = key(e.id);
  CS.done = true; CS.ok = ok; record(e.id, ok, l || CS.sel);
  $$('#qArea .alt').forEach(b => { b.disabled = true; b.classList.remove('sel'); if (k && b.dataset.l === k && (ok || SET.showRight)) b.classList.add('right'); if (k && b.dataset.l === l && !ok) b.classList.add('wrong'); });
  $('#fb').innerHTML = ok ? `<div class="fb ok">✓ ¡Correcto!${F().est === 'pend' ? ' No volverá a aparecer en pendientes.' : ''}</div>`
    : `<div class="fb bad">✗ ${k && SET.showRight ? 'Incorrecta. La correcta es ' + k + '.' : 'Esta quedó para repasar.'} <button class="btn sm" id="retry" style="margin-left:8px">Reintentar</button></div>`;
  const rt = $('#retry'); if (rt) rt.onclick = () => { CS = {sel:null, done:false, ok:null}; $$('#qArea .alt').forEach(b => { b.disabled = false; b.className = 'alt'; }); $('#fb').innerHTML = ''; };
  const sk = $('#skipQ'); if (sk) sk.style.display = 'none';
  drawMap(); summary();
}
function nextQ() {
  const n = Q.ids.length;
  for (let j = 1; j <= n; j++) {
    const idx = (Q.i + j) % n, id = Q.ids[idx];
    if (id !== Q.ids[Q.i] && estOK(id)) { Q.i = idx; return showQ(); }
  }
  $('#qArea').innerHTML = `<div class="panel empty"><div class="big">🎉</div><h2>¡Terminaste este filtro!</h2><p class="muted">No quedan más preguntas en esta lista.</p><div class="row" style="justify-content:center"><button class="btn pri" id="resetF">Ver todas las pendientes</button><button class="btn" data-go2="progress">Ver mi progreso</button></div></div>`;
  $('#resetF').onclick = () => { SET.f = {b:'all', eje:'all', u:'all', v:'all', est:'pend', ord:'sec', q:''}; saveS(); renderPractice(); };
  $('[data-go2]').onclick = () => go('progress'); drawMap();
}
function drawMap() {
  const cur = Q.ids[Q.i];
  $('#qMap').innerHTML = Q.ids.map((id, i) => `<button class="${status(id) || ''} ${id === cur ? 'cur' : ''}" data-i="${i}" title="${esc(BYID.get(id).u)} · ${BYID.get(id).n}" aria-label="Ir a la pregunta ${i + 1}"></button>`).join('');
}
$('#qMap').onclick = e => { const b = e.target.closest('button'); if (b) { Q.i = +b.dataset.i; showQ(); window.scrollTo({top:0, behavior:'smooth'}); } };
function bindFilters() {
  const ch = (id, k, fn) => $(id).onchange = () => { SET.f[k] = $(id).value; if (fn) fn(); saveS(); renderPractice(); };
  ch('#fB', 'b'); ch('#fEje', 'eje'); ch('#fU', 'u'); ch('#fV', 'v'); ch('#fEst', 'est'); ch('#fOrd', 'ord');
  let t; $('#fQ').oninput = () => { clearTimeout(t); t = setTimeout(() => { SET.f.q = $('#fQ').value.trim(); saveS(); buildQueue(); showQ(); }, 250); };
  $('#fEje').innerHTML = '<option value="all">Todos</option>' + EJES.map(x => `<option>${x}</option>`).join('');
}
document.addEventListener('keydown', e => {
  if (curView !== 'practice' && curView !== 'exam') return;
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toUpperCase(), i = '1234'.indexOf(k), l = LET.includes(k) ? k : (i >= 0 ? LET[i] : null);
  if (curView === 'practice' && Q.ids.length) {
    if (l) choose(l); else if (k === 'N' || e.key === 'ArrowRight') nextQ(); else if (e.key === 'ArrowLeft' && Q.i) { Q.i--; showQ(); }
  } else if (curView === 'exam' && EX && !EX.fin) {
    if (l) examPick(l); else if (e.key === 'ArrowRight') examGo(EX.i + 1); else if (e.key === 'ArrowLeft') examGo(EX.i - 1);
  }
});
function zoom(src) { const z = $('#zoom'); $('img', z).src = src; z.hidden = false; }
$('#zoom').onclick = () => { $('#zoom').hidden = true; };

/* ========= ensayo ========= */
let EX = null, TICK = null;
function stopTimer() { clearInterval(TICK); TICK = null; }
function renderExamHome() {
  stopTimer(); EX = null;
  const keyed = DATA.filter(e => key(e.id)).length;
  const mins = [['1:30', 90], ['2:09', 129], ['2:30', 150], ['3:00', 180]];
  $('#v-exam').innerHTML = `<div class="head"><h1>Modo ensayo</h1><p>Responde contrarreloj sin ver si aciertas. Al terminar recibes tu resultado y las falladas quedan para repaso.</p></div>
  <div class="panel"><div class="fgrid">
    <label>Preguntas<select id="xN"><option>5</option><option selected>10</option><option>20</option><option>30</option><option>65</option></select></label>
    <label>Tiempo por pregunta<select id="xT">${mins.map(m => `<option value="${m[1]}" ${m[1] === 129 ? 'selected' : ''}>${m[0]}${m[1] === 129 ? ' (ritmo PAES)' : ''}</option>`).join('')}</select></label>
    <label>Banco<select id="xB"><option value="all">Todos</option><option value="L">Libro 1000</option><option value="M">MateAnto</option></select></label>
    <label>Eje<select id="xE"><option value="all">Todos</option>${EJES.map(x => `<option>${x}</option>`).join('')}</select></label>
    <label>Incluir<select id="xP"><option value="pend">Solo pendientes</option><option value="todas">También resueltas</option></select></label>
  </div><div class="row" style="margin-top:14px"><button class="btn pri" id="xGo">▶ Comenzar ensayo</button><span id="xInfo" class="muted small"></span></div></div>
  <p class="muted small">El ensayo usa solo preguntas con clave (${keyed} disponibles). El profesor puede cargar más claves en la pestaña «Profesor».</p>`;
  const upd = () => { const n = poolEx().length; $('#xInfo').textContent = `${n} preguntas disponibles con estos filtros`; };
  $$('#v-exam select').forEach(s => s.onchange = upd); upd();
  $('#xGo').onclick = startExam;
}
const poolEx = () => { const b = $('#xB').value, ej = $('#xE').value, p = $('#xP').value;
  return DATA.filter(e => key(e.id) && (b === 'all' || e.b === b) && (ej === 'all' || e.eje === ej) && (p === 'todas' || status(e.id) !== 'ok')); };
function startExam() {
  const pool = poolEx(), n = Math.min(+$('#xN').value, pool.length), per = +$('#xT').value;
  if (!n) return toast('No hay preguntas con clave para estos filtros');
  const ids = shuffle(pool).slice(0, n).map(e => e.id);
  EX = {ids, ans:{}, i:0, total:n * per, start:Date.now(), fin:false};
  stopTimer(); TICK = setInterval(tick, 500); renderExam();
}
function tick() { if (!EX || EX.fin) return stopTimer(); const left = EX.total - (Date.now() - EX.start) / 1000, t = $('#xTimer');
  if (t) { t.textContent = fmt(left); t.classList.toggle('low', left < 60); } if (left <= 0) finishExam(true); }
function renderExam() {
  const e = BYID.get(EX.ids[EX.i]);
  $('#v-exam').innerHTML = `<div class="panel"><div class="row between"><div><b>Pregunta ${EX.i + 1} de ${EX.ids.length}</b><div class="muted small">${Object.keys(EX.ans).length} respondidas</div></div><div class="timer" id="xTimer">${fmt(EX.total - (Date.now() - EX.start) / 1000)}</div></div>
    <div class="exnav">${EX.ids.map((id, i) => `<button class="${EX.ans[id] ? 'ans' : ''} ${i === EX.i ? 'cur' : ''}" data-xi="${i}">${i + 1}</button>`).join('')}</div></div>
  <article class="qcard"><div class="qimg" id="qimg"><img src="${imgSrc(e)}" width="${e.w}" height="${e.h}" alt="Pregunta ${EX.i + 1} del ensayo"></div>
  <div class="alts">${LET.map(l => `<button class="alt ${EX.ans[e.id] === l ? 'sel' : ''}" data-l="${l}">${l}</button>`).join('')}</div>
  <div class="nav"><button class="btn" id="xPrev" ${EX.i ? '' : 'disabled'}>← Anterior</button><button class="btn danger" id="xFin">Terminar ensayo</button><button class="btn pri" id="xNext" ${EX.i < EX.ids.length - 1 ? '' : 'disabled'}>Siguiente →</button></div></article>`;
  $('#qimg').onclick = () => zoom(imgSrc(e));
  $$('#v-exam .alt').forEach(b => b.onclick = () => examPick(b.dataset.l));
  $$('[data-xi]').forEach(b => b.onclick = () => examGo(+b.dataset.xi));
  $('#xPrev').onclick = () => examGo(EX.i - 1); $('#xNext').onclick = () => examGo(EX.i + 1);
  $('#xFin').onclick = () => { const blank = EX.ids.length - Object.keys(EX.ans).length; if (!blank || confirm(`Te quedan ${blank} sin responder. ¿Terminar igual?`)) finishExam(false); };
}
function examPick(l) { const id = EX.ids[EX.i]; EX.ans[id] = EX.ans[id] === l ? undefined : l; if (!EX.ans[id]) delete EX.ans[id]; renderExam(); }
function examGo(i) { if (i < 0 || i >= EX.ids.length) return; EX.i = i; renderExam(); }
function finishExam(timeout) {
  stopTimer(); EX.fin = true; const used = Math.min(EX.total, (Date.now() - EX.start) / 1000);
  let ok = 0; const rows = EX.ids.map(id => { const e = BYID.get(id), k = key(id), a = EX.ans[id] || null, good = a === k; if (good) ok++; record(id, good, a); return {e, k, a, good}; });
  const byEje = EJES.map(ej => { const r = rows.filter(x => x.e.eje === ej); return {ej, n:r.length, ok:r.filter(x => x.good).length}; }).filter(x => x.n);
  $('#v-exam').innerHTML = `<div class="hero"><div><span class="small">${timeout ? '⏱ Se acabó el tiempo' : 'Ensayo terminado'}</span><h1>${ok} de ${rows.length} correctas (${pct(ok, rows.length)}%)</h1><p>Tiempo usado: ${fmt(used)} de ${fmt(EX.total)} · ${fmt(used / rows.length)} por pregunta</p></div>${ringSVG(pct(ok, rows.length))}</div>
  <div class="panel"><h3>Por eje</h3>${byEje.map(x => `<div class="urow"><span>${x.ej}</span><div class="bar"><i class="o" style="width:${pct(x.ok, x.n)}%"></i></div><b>${x.ok}/${x.n}</b></div>`).join('')}</div>
  <div class="panel"><h3>Revisión</h3>${rows.map((r, i) => `<details class="krow" style="display:block"><summary><b>${i + 1}.</b> ${r.good ? '<span class="chip s-ok">✓ Correcta</span>' : r.a ? '<span class="chip s-bad">✗ Marcaste ' + r.a + ' · era ' + r.k + '</span>' : '<span class="chip s-bad">Sin responder · era ' + r.k + '</span>'} <span class="muted small">${esc(r.e.u)}</span></summary><div class="qimg" style="margin-top:8px"><img loading="lazy" src="${imgSrc(r.e)}" alt="Pregunta ${i + 1}"></div></details>`).join('')}</div>
  <div class="row"><button class="btn pri" id="xAgain">Nuevo ensayo</button><button class="btn" id="xFails">Repasar falladas</button></div>`;
  $('#xAgain').onclick = renderExamHome;
  $('#xFails').onclick = () => { Object.assign(SET.f, {est:'falladas', eje:'all', u:'all', v:'all', b:'all', q:''}); saveS(); go('practice'); };
  window.scrollTo({top:0});
}

/* ========= progreso ========= */
function renderProgress() {
  const t = totals(), att = Object.values(P.res).reduce((a, r) => a + r.n, 0), hits = Object.values(P.res).reduce((a, r) => a + r.k, 0);
  // últimos 14 días
  const days = []; for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = d.toLocaleDateString('sv'); days.push({k, d:d.getDate(), ...(P.days[k] || {ok:0, bad:0})}); }
  const mx = Math.max(5, ...days.map(x => x.ok + x.bad)), W = 320, H = 150, bw = W / 14;
  const svg = `<svg viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="Preguntas respondidas por día, últimos 14 días">${days.map((x, i) => { const hb = (x.bad / mx) * H, ho = (x.ok / mx) * H;
    return `<rect x="${i * bw + 3}" y="${H - hb - ho}" width="${bw - 6}" height="${ho}" rx="2" fill="var(--ok)"/><rect x="${i * bw + 3}" y="${H - hb}" width="${bw - 6}" height="${hb}" rx="2" fill="var(--bad)"/><text x="${i * bw + bw / 2}" y="${H + 13}" text-anchor="middle">${x.d}</text>`; }).join('')}<line x1="0" x2="${W}" y1="${H}" y2="${H}" stroke="var(--line)"/></svg>`;
  // por unidad
  const units = new Map(); for (const e of DATA) { const u = units.get(e.u) || {u:e.u, b:e.b, l:[]}; u.l.push(e); units.set(e.u, u); }
  const urows = [...units.values()].map(u => { const x = totals(u.l); const att = u.l.reduce((a, e) => a + (P.res[e.id]?.n || 0), 0), k = u.l.reduce((a, e) => a + (P.res[e.id]?.k || 0), 0); return {...u, ...x, att, k}; });
  const weak = urows.filter(u => u.att >= 3).map(u => ({...u, acc:u.k / u.att})).sort((a, b) => a.acc - b.acc).slice(0, 5);
  $('#v-progress').innerHTML = `<div class="head"><h1>Tu progreso</h1><p>Todo se guarda solo en este dispositivo.</p></div>
  <div class="stats"><div class="stat"><b>${t.ok}</b><span>resueltas de ${t.total}</span></div><div class="stat"><b>${t.bad}</b><span>por repasar</span></div><div class="stat"><b>${att ? pct(hits, att) : 0}%</b><span>acierto en ${att} intentos</span></div><div class="stat"><b>${streak()} 🔥</b><span>racha de días</span></div></div>
  <div class="charts"><div class="panel"><h3>Últimos 14 días</h3>${svg}<p class="muted small"><span style="color:var(--ok)">■</span> correctas <span style="color:var(--bad)">■</span> falladas</p></div>
  <div class="panel"><h3>Por eje</h3>${EJES.map(ej => { const x = totals(DATA.filter(e => e.eje === ej)); return `<div style="margin-bottom:10px"><div class="row between small"><b>${ej}</b><span>${x.ok}/${x.total}</span></div><div class="bar"><i class="o" style="width:${pct(x.ok,x.total)}%"></i><i class="b" style="width:${pct(x.bad,x.total)}%"></i></div></div>`; }).join('')}</div></div>
  ${weak.length ? `<div class="panel"><h3>Para reforzar</h3><p class="muted small">Unidades donde más fallas (mínimo 3 intentos).</p>${weak.map(u => `<div class="urow"><span>${esc(u.u)}</span><div class="bar"><i class="o" style="width:${pct(u.k, u.att)}%"></i></div><b>${pct(u.k, u.att)}%</b></div>`).join('')}<button class="btn sm" id="pWeak" style="margin-top:8px">Practicar la más débil</button></div>` : ''}
  <div class="panel"><h3>Cobertura por unidad</h3>${urows.map(u => `<div class="urow"><span>${u.b === 'M' ? '🅼 ' : ''}${esc(u.u)}</span><div class="bar"><i class="o" style="width:${pct(u.ok,u.total)}%"></i><i class="b" style="width:${pct(u.bad,u.total)}%"></i></div><span class="small">${u.ok}/${u.total}</span></div>`).join('')}</div>
  <div class="panel"><h3>Respaldo</h3><p class="muted small">Descarga tu progreso para guardarlo o enviárselo a tu profesor. También puedes recuperarlo en otro dispositivo.</p><div class="row"><button class="btn" id="pExp">⬇ Exportar progreso</button><button class="btn" id="pImp">⬆ Importar progreso</button><button class="btn danger" id="pRes">Reiniciar progreso</button></div></div>`;
  const w = $('#pWeak'); if (w) w.onclick = () => { Object.assign(SET.f, {u:weak[0].u, b:'all', eje:'all', v:'all', est:'pend', q:''}); saveS(); go('practice'); };
  $('#pExp').onclick = () => download(`progreso-paes-m1-${today()}.json`, {app:'paes-m1', v:3, prog:P});
  $('#pImp').onclick = () => pickFile(j => { const p = j.prog || j; if (!p.res) return toast('Archivo no válido'); if (!confirm('Esto reemplaza tu progreso actual. ¿Continuar?')) return; P = {res:p.res, days:p.days || {}}; saveP(); renderProgress(); toast('Progreso importado'); });
  $('#pRes').onclick = () => { if (confirm('¿Borrar TODO tu progreso en este dispositivo?')) { P = {res:{}, days:{}}; saveP(); renderProgress(); toast('Progreso reiniciado'); } };
}

/* ========= formulario ========= */
let fmEje = 'all';
function renderFormulas() {
  $('#fmChips').innerHTML = ['all', ...EJES].map(x => `<button class="chip ${fmEje === x ? 'on' : ''}" data-e="${esc(x)}">${x === 'all' ? 'Todos' : x}</button>`).join('');
  const q = $('#fmQ').value.trim().toLowerCase();
  const l = FORM.filter(f => (fmEje === 'all' || f.eje === fmEje) && (!q || `${f.nombre} ${f.descripcion} ${f.unidad} ${(f.keywords || []).join(' ')}`.toLowerCase().includes(q)));
  $('#fmList').innerHTML = l.length ? l.map(f => `<article class="fcard"><small>${esc(f.eje)} · ${esc(f.unidad || '')}</small><h3>${esc(f.nombre)}</h3><div class="m">${esc(f.expresion)}</div><p>${esc(f.descripcion)}</p><small>${esc(f.variables || '')}</small></article>`).join('') : '<div class="panel empty">Sin resultados.</div>';
  if (window.renderMathInElement) renderMathInElement($('#fmList'), {delimiters:[{left:'\\(', right:'\\)', display:false}, {left:'\\[', right:'\\]', display:true}, {left:'$$', right:'$$', display:true}], throwOnError:false});
  else if ((renderFormulas.tries = (renderFormulas.tries || 0) + 1) < 12) setTimeout(() => curView === 'formulas' && renderFormulas(), 500);
}
$('#fmChips').onclick = e => { const b = e.target.closest('[data-e]'); if (b) { fmEje = b.dataset.e; renderFormulas(); } };
$('#fmQ').oninput = () => renderFormulas();

/* ========= profesor ========= */
let TSEL = '';
function groupsList() {
  const m = new Map();
  for (const e of DATA) { const k = `${e.b}|${e.u}|${e.g}`; if (!m.has(k)) m.set(k, {k, label:`${e.b === 'M' ? 'MateAnto' : 'Libro 1000'} · ${e.u} · ${e.g}`, ids:[]}); m.get(k).ids.push(e.id); }
  return [...m.values()];
}
function renderTeacher() {
  const gs = groupsList(); if (!TSEL) TSEL = gs[0].k;
  const g = gs.find(x => x.k === TSEL) || gs[0], ids = g.ids;
  const nKeys = DATA.filter(e => key(e.id)).length, nLocal = Object.keys(LOCAL_CL).length;
  $('#v-teacher').innerHTML = `<div class="head"><h1>Panel del profesor</h1><p>Carga las claves de respuesta para que las preguntas se corrijan solas. Hoy hay <b>${nKeys}</b> de ${DATA.length} con clave${nLocal ? ` (${nLocal} cargadas en este navegador)` : ''}.</p></div>
  <div class="panel"><h3>1 · Cargar claves por conjunto</h3>
    <label class="wide">Conjunto<select id="tG">${gs.map(x => `<option value="${esc(x.k)}" ${x.k === g.k ? 'selected' : ''}>${esc(x.label)} (${x.ids.length}${x.ids.every(i => key(i)) ? ' ✓' : ''})</option>`).join('')}</select></label>
    <label class="wide" style="margin-top:10px">Pega las letras en orden (ej. <code>B C A D B…</code>; se ignoran números y símbolos)<textarea id="tBulk" placeholder="BCADBCADBCADBCA"></textarea></label>
    <div class="row" style="margin-top:8px"><button class="btn pri" id="tApply">Aplicar a las ${ids.length} preguntas</button><span class="muted small" id="tCount"></span></div>
    <div style="margin-top:12px">${ids.map(id => { const e = BYID.get(id), k = key(id); return `<div class="krow"><b>${e.n}.</b><img loading="lazy" src="${imgSrc(e)}" alt="Pregunta ${e.n}" data-z="${esc(id)}"><div class="opts" data-id="${esc(id)}">${LET.map(l => `<button class="${k === l ? 'on' : ''}" data-l="${l}">${l}</button>`).join('')}<button data-l="" title="Quitar clave" aria-label="Quitar clave">✕</button></div></div>`; }).join('')}</div></div>
  <div class="panel"><h3>2 · Publicar las claves para todos tus estudiantes</h3><p class="muted small">Tus claves se guardan en este navegador. Para que las vean todos: exporta el archivo, reemplaza <code>data/claves.json</code> en tu repositorio de GitHub y súbelo.</p>
    <div class="row"><button class="btn pri" id="tExp">⬇ Exportar claves.json</button><button class="btn" id="tImp">⬆ Importar claves.json</button><button class="btn danger" id="tClr">Borrar mis claves locales</button></div></div>
  <div class="panel"><h3>Ajustes</h3><div class="row"><label class="small">Meta diaria<input id="sMeta" type="number" min="1" max="200" value="${SET.meta}" style="width:90px"></label>
    <label class="row small"><input type="checkbox" id="sRight" ${SET.showRight ? 'checked' : ''}> Mostrar la alternativa correcta al fallar</label></div></div>`;
  $('#tG').onchange = () => { TSEL = $('#tG').value; renderTeacher(); };
  const cnt = () => { const n = ($('#tBulk').value.toUpperCase().match(/[A-D]/g) || []).length; $('#tCount').textContent = `${n} letras detectadas${n !== ids.length ? ` (se esperaban ${ids.length})` : ' ✓'}`; };
  $('#tBulk').oninput = cnt; cnt();
  $('#tApply').onclick = () => { const ls = $('#tBulk').value.toUpperCase().match(/[A-D]/g) || [];
    if (!ls.length) return toast('No encontré letras A–D');
    if (ls.length !== ids.length && !confirm(`Detecté ${ls.length} letras y hay ${ids.length} preguntas. ¿Aplicar a las primeras ${Math.min(ls.length, ids.length)}?`)) return;
    ids.slice(0, ls.length).forEach((id, i) => LOCAL_CL[id] = ls[i]); save(LS.cl, LOCAL_CL); renderTeacher(); toast('Claves aplicadas'); };
  $$('.opts').forEach(o => o.onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = o.dataset.id;
    if (b.dataset.l) LOCAL_CL[id] = b.dataset.l; else { delete LOCAL_CL[id]; if (BASE_CL[id]) LOCAL_CL[id] = ''; }
    if (!LOCAL_CL[id]) delete LOCAL_CL[id];
    save(LS.cl, LOCAL_CL); $$('button', o).forEach(x => x.classList.toggle('on', x.dataset.l === key(id))); });
  $$('[data-z]').forEach(i => i.onclick = () => zoom(i.src));
  $('#tExp').onclick = () => { const all = {}; DATA.forEach(e => { const k = key(e.id); if (k) all[e.id] = k; }); download('claves.json', all); };
  $('#tImp').onclick = () => pickFile(j => { let n = 0; for (const [id, l] of Object.entries(j)) if (BYID.has(id) && LET.includes(l)) { LOCAL_CL[id] = l; n++; } save(LS.cl, LOCAL_CL); renderTeacher(); toast(`${n} claves importadas`); });
  $('#tClr').onclick = () => { if (confirm('¿Borrar las claves cargadas en este navegador? (las de data/claves.json se mantienen)')) { LOCAL_CL = {}; save(LS.cl, LOCAL_CL); renderTeacher(); } };
  $('#sMeta').onchange = () => { SET.meta = Math.max(1, +$('#sMeta').value || 10); saveS(); };
  $('#sRight').onchange = () => { SET.showRight = $('#sRight').checked; saveS(); };
}

/* ========= arranque ========= */
async function boot() {
  try {
    const [d, f, c] = await Promise.all([fetch('./data/datos.json'), fetch('./data/formulas.json'), fetch('./data/claves.json').catch(() => null)]);
    DATA = (await d.json()).ejercicios; FORM = (await f.json()).formulas;
    BASE_CL = c && c.ok ? await c.json() : {};
  } catch (err) {
    $('#v-home').innerHTML = `<div class="panel empty"><h2>No pude cargar los datos</h2><p class="muted">Si abriste el archivo con doble clic, usa un servidor local (<code>python -m http.server</code>) o la versión publicada en GitHub Pages.</p></div>`; return;
  }
  DATA.forEach(e => BYID.set(e.id, e));
  bindFilters();
  const h = location.hash.slice(1); go(['home','practice','exam','progress','formulas','method','teacher'].includes(h) ? h : 'home');
  if ('serviceWorker' in navigator && /^https:|localhost|127\.0\.0\.1/.test(location.protocol + location.hostname)) navigator.serviceWorker.register('./sw.js').catch(() => {});
}
boot();
})();

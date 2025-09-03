// Sugerencia útil (podés dejarlo): para ver que el script cargó
console.log('app.js cargado ✅');

// =================== Toggle sidebar (mobile) ===================
const sidebar = document.getElementById('sidebar');
const sidebarToggle = document.getElementById('sidebarToggle');

if (sidebar && sidebarToggle) {
  sidebarToggle.addEventListener('click', ()=>{
    const isOpen = sidebar.classList.toggle('open');
    sidebarToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
}

// =================== Plegado de grupos ===================
document.querySelectorAll('.group').forEach(group=>{
  const btn = group.querySelector('.group-toggle');
  const sub = group.querySelector('.subnav');
  if (!btn || !sub) return; // 👈 evita romper si falta algo
  btn.addEventListener('click', ()=>{
    const open = sub.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
});

// =================== Scrollspy ===================
const links = Array.from(document.querySelectorAll('.subnav a'));
const sections = links
  .map(a => document.querySelector(a.getAttribute('href')))
  .filter(Boolean);

const onScroll = () => {
  if (!sections.length || !links.length) return;
  const fromTop = window.scrollY + 80; // offset por topbar
  let currentId = null;
  for (const sec of sections) {
    if (sec.offsetTop <= fromTop) currentId = sec.id;
  }
  links.forEach(a=>{
    a.classList.toggle('active', a.getAttribute('href') === `#${currentId}`);
  });
};
window.addEventListener('scroll', onScroll);
onScroll();

// Cerrar sidebar al hacer click en un link (mobile)
links.forEach(a=>{
  a.addEventListener('click', ()=>{
    if (window.matchMedia('(max-width: 1000px)').matches && sidebar && sidebarToggle) {
      sidebar.classList.remove('open');
      sidebarToggle.setAttribute('aria-expanded','false');
    }
  });
});

// =================== Contador de Truco ===================
(() => {
  const els = {
    nameA: document.getElementById('truco-team-a'),
    nameB: document.getElementById('truco-team-b'),
    scoreA: document.getElementById('truco-score-a'),
    scoreB: document.getElementById('truco-score-b'),
    target: document.getElementById('truco-target'),
    status: document.getElementById('truco-status'),
    undo: document.getElementById('truco-undo'),
    reset: document.getElementById('truco-reset'),
    board: document.getElementById('truco-app'),
  };
  if (!els.board) return; // si la sección no está en esta página, no hacer nada

  const state = { a: 0, b: 0, target: parseInt(els.target.value, 10) || 30, history: [], over: false };

  function render() {
    els.scoreA.textContent = state.a;
    els.scoreB.textContent = state.b;
    els.target.value = String(state.target);

    els.scoreA.parentElement.classList.remove('winner');
    els.scoreB.parentElement.classList.remove('winner');

    if (state.over) {
      const nameA = (els.nameA?.value || 'Equipo A').trim();
      const nameB = (els.nameB?.value || 'Equipo B').trim();
      let msg = '';
      if (state.a >= state.target && state.a > state.b) {
        msg = `¡Ganó ${nameA}! (${state.a} a ${state.b})`;
        els.scoreA.parentElement.classList.add('winner');
      } else if (state.b >= state.target && state.b > state.a) {
        msg = `¡Ganó ${nameB}! (${state.b} a ${state.a})`;
        els.scoreB.parentElement.classList.add('winner');
      } else {
        msg = `Empate en ${state.target} puntos.`;
      }
      els.status.textContent = msg;
    } else {
      els.status.textContent = `Objetivo: ${state.target} puntos. Podés sumar +1, +3, +6, +9, +12 o restar -1 si te equivocaste.`;
    }

    document.querySelectorAll('#truco-app .btn-row button').forEach(btn => { btn.disabled = state.over; });
    els.undo.disabled = state.history.length === 0;
  }

  const clamp = n => Math.max(0, n);
  function checkWinner() {
    if (state.a >= state.target || state.b >= state.target) {
      if (state.a !== state.b) state.over = true;
    }
  }

  document.querySelectorAll('#truco-app .btn-row').forEach(row => {
    row.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-delta]');
      if (!btn || state.over) return;
      const delta = parseInt(btn.getAttribute('data-delta'), 10);
      const team = row.getAttribute('data-team'); // 'A' | 'B'

      if (team === 'A') {
        const before = state.a;
        state.a = clamp(state.a + delta);
        state.history.push({ team: 'A', delta, beforeA: before, beforeB: state.b });
      } else {
        const before = state.b;
        state.b = clamp(state.b + delta);
        state.history.push({ team: 'B', delta, beforeA: state.a, beforeB: before });
      }
      checkWinner();
      render();
    });
  });

  els.target?.addEventListener('change', () => {
    const v = parseInt(els.target.value, 10);
    state.target = Number.isFinite(v) ? v : 30;
    state.over = false;
    checkWinner();
    render();
  });

  els.undo?.addEventListener('click', () => {
    const last = state.history.pop();
    if (!last) return;
    state.a = last.beforeA;
    state.b = last.beforeB;
    state.over = false;
    render();
  });

  els.reset?.addEventListener('click', () => {
    if (!confirm('¿Reiniciar el marcador?')) return;
    state.a = 0; state.b = 0; state.over = false; state.history = [];
    render();
  });

  render();
})();

// =================== Badge de categoría automático ===================
(() => {
  const map = [
    {prefix: 'est-', cat: 'Estudiantes'},
    {prefix: 'fit-', cat: 'Fitness & Salud'},
    {prefix: 'ent-', cat: 'Entretenimiento / Juegos'},
    {prefix: 'ag-',  cat: 'Agenda & Organización'},
    {prefix: 'pro-', cat: 'Profesionales / Productividad'},
    {prefix: 'fin-', cat: 'Finanzas Personales'},
  ];
  document.querySelectorAll('.section').forEach(sec=>{
    if (sec.hasAttribute('data-cat')) return;
    const id = sec.id || '';
    const found = map.find(m => id.startsWith(m.prefix));
    if (found) sec.setAttribute('data-cat', found.cat);
  });
})();

// =================== Generador de horarios ===================
(() => {
  const app = document.getElementById('sched-app');
  if (!app) return;

  const els = {
    start: document.getElementById('sched-start'),
    end: document.getElementById('sched-end'),
    slot: document.getElementById('sched-slot'),
    daysWrap: app.querySelector('.days-list'),
    addBtn: document.getElementById('sched-add'),
    list: document.getElementById('sched-list'),
    gen: document.getElementById('sched-generate'),
    clear: document.getElementById('sched-clear'),
    result: document.getElementById('sched-result'),
  };
  if (!els.start || !els.end || !els.slot || !els.daysWrap || !els.addBtn || !els.list || !els.gen || !els.clear || !els.result) {
    console.warn('Generador de horarios: faltan elementos en el DOM.');
    return;
  }

  const DAY_NAMES = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
  const toMin = t => { const [h,m] = String(t).split(':').map(Number); return (h||0)*60 + (m||0); };
  const toHHMM = m => `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;

  function addRow(name='', hours=1){
    const row = document.createElement('div');
    row.className = 'subj-row';
    row.innerHTML = `
      <input class="subj-name" type="text" placeholder="Nombre de la materia" value="${name}">
      <input class="subj-hours" type="number" min="1" step="1" value="${hours}" title="Horas totales">
      <button class="btn btn-sm btn-ghost subj-del">✕</button>
    `;
    row.querySelector('.subj-del').addEventListener('click', ()=> row.remove());
    els.list.appendChild(row);
  }
  els.addBtn.addEventListener('click', ()=> addRow('', 1));

  els.gen.addEventListener('click', () => {
    const dayChecks = Array.from(els.daysWrap.querySelectorAll('input[type="checkbox"]:checked'));
    const days = dayChecks.map(ch => parseInt(ch.value,10)).sort((a,b)=>a-b);
    if (!days.length) { alert('Seleccioná al menos un día.'); return; }

    const start = toMin(els.start.value || '18:00');
    const end = toMin(els.end.value || '22:00');
    const slot = parseInt(els.slot.value, 10) || 60;
    if (end <= start) { alert('La hora "Hasta" debe ser mayor a "Desde".'); return; }

    const slotsPerDay = Math.floor((end - start)/slot);
    if (slotsPerDay < 1) { alert('El intervalo es muy grande para ese rango horario.'); return; }

    const rows = Array.from(els.list.querySelectorAll('.subj-row'));
    const subjects = rows.map(r => ({
      name: (r.querySelector('.subj-name').value || '').trim() || 'Materia',
      hours: Math.max(0, parseInt(r.querySelector('.subj-hours').value,10) || 0)
    })).filter(s => s.hours > 0);
    if (!subjects.length) { alert('Agregá al menos una materia con horas > 0.'); return; }

    const plan = days.map(d => ({ dayIndex: d, slots: [] }));
    let dIdx = 0, current = start;

    function pushSlot(dayObj, subj, s, e){
      const last = dayObj.slots.at(-1);
      if (last && last.subject === subj && last.end === s) last.end = e;
      else dayObj.slots.push({subject: subj, start: s, end: e});
    }

    let remaining = subjects.reduce((acc,s)=>acc + s.hours, 0);
    outer: for (let i = 0; i < subjects.length; i++){
      let need = subjects[i].hours * 60;
      const subj = subjects[i].name;

      while (need > 0){
        const dayObj = plan[dIdx];
        if (!dayObj) break outer;
        if (current + slot <= end){
          pushSlot(dayObj, subj, current, current + slot);
          current += slot;
          need -= slot;
          remaining -= (slot/60);
        } else {
          dIdx++;
          current = start;
        }
      }
    }

    renderResult(plan, remaining > 0 ? Math.ceil(remaining) : 0);
  });

  function renderResult(plan, leftoverHours){
    const frag = document.createDocumentFragment();

    if (leftoverHours > 0){
      const warn = document.createElement('p');
      warn.className = 'muted';
      warn.innerHTML = `⚠️ Faltaron <strong>${leftoverHours} h</strong> para ubicar (no alcanza el rango horario y días seleccionados).`;
      frag.appendChild(warn);
    }

    plan.forEach(p => {
      const wrap = document.createElement('div');
      wrap.className = 'sched-day';
      const title = document.createElement('h4');
      title.textContent = DAY_NAMES[p.dayIndex];
      wrap.appendChild(title);

      if (!p.slots.length){
        const empty = document.createElement('p');
        empty.className = 'muted';
        empty.textContent = 'Sin bloques asignados.';
        wrap.appendChild(empty);
      } else {
        p.slots.forEach(b => {
          const it = document.createElement('div');
          it.className = 'sched-slot';
          it.textContent = `${toHHMM(b.start)}–${toHHMM(b.end)}  ·  ${b.subject}`;
          wrap.appendChild(it);
        });
      }
      frag.appendChild(wrap);
    });

    els.result.innerHTML = '';
    els.result.appendChild(frag);
  }

  els.clear.addEventListener('click', () => {
    if (!confirm('¿Limpiar materias y resultado?')) return;
    els.list.innerHTML = '';
    addRow('Algoritmos', 4);
    els.result.innerHTML = '<p class="muted">Completá los datos y tocá <strong>Generar horario</strong>.</p>';
  });
})();

// ====== Colapsar/expandir cada sección del main ======
(() => {
  document.querySelectorAll('.section').forEach(sec=>{
    const title = sec.querySelector('h2');
    if(!title) return;
    // botón
    const btn = document.createElement('button');
    btn.className = 'sec-toggle';
    btn.type = 'button';
    btn.setAttribute('aria-expanded','true');
    btn.title = 'Minimizar / expandir';
    btn.textContent = '▾';  // expandido
    title.appendChild(btn);

    // toggle
    const toggle = () => {
      sec.classList.toggle('collapsed');
      const expanded = !sec.classList.contains('collapsed');
      btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      btn.textContent = expanded ? '▾' : '▸';
    };
    btn.addEventListener('click', (e)=>{ e.stopPropagation(); toggle(); });
    // doble click en el título también alterna
    title.addEventListener('dblclick', toggle);
  });
})();

// ====== Contador de palabras ======
(() => {
  const app = document.getElementById('counter-app');
  if (!app) return;

  const els = {
    text: document.getElementById('cnt-text'),
    words: document.getElementById('cnt-words'),
    chars: document.getElementById('cnt-chars'),
    charsNo: document.getElementById('cnt-chars-nospace'),
    lines: document.getElementById('cnt-lines'),
    limitType: document.getElementById('cnt-limit-type'),
    limitValue: document.getElementById('cnt-limit-value'),
    remaining: document.getElementById('cnt-remaining'),
    copy: document.getElementById('cnt-copy'),
    clear: document.getElementById('cnt-clear'),
  };
  if (Object.values(els).some(v => !v)) return;

  const count = () => {
    const t = els.text.value;
    const words = t.trim() ? t.trim().split(/\s+/).length : 0;
    const chars = t.length;
    const charsNo = t.replace(/\s/g,'').length;
    const lines = t.length ? t.split(/\n/).length : 0;

    els.words.textContent = words;
    els.chars.textContent = chars;
    els.charsNo.textContent = charsNo;
    els.lines.textContent = lines;

    // límite (opcional)
    const type = els.limitType.value;       // none | chars | words
    const lim = parseInt(els.limitValue.value, 10);
    els.remaining.className = 'muted';      // reset
    if (type !== 'none' && Number.isFinite(lim) && lim > 0){
      const used = type === 'chars' ? chars : words;
      const left = lim - used;
      if (left >= 0){
        els.remaining.classList.add('ok');
        els.remaining.textContent = `Te quedan ${left} ${type==='chars'?'car.':'pal.'}`;
      } else {
        els.remaining.classList.add('warn');
        els.remaining.textContent = `Te pasaste por ${Math.abs(left)} ${type==='chars'?'car.':'pal.'}`;
      }
    } else {
      els.remaining.textContent = '';
    }
  };

  // eventos
  ['input','change'].forEach(ev => {
    els.text.addEventListener(ev, count);
    els.limitType.addEventListener(ev, count);
    els.limitValue.addEventListener(ev, count);
  });

  els.copy.addEventListener('click', async ()=>{
    try {
      await navigator.clipboard.writeText(els.text.value);
      els.copy.textContent = '¡Copiado!';
      setTimeout(()=> els.copy.textContent = 'Copiar', 1200);
    } catch {
      alert('No se pudo copiar. Permití acceso al portapapeles.');
    }
  });

  els.clear.addEventListener('click', ()=>{
    els.text.value = '';
    els.limitValue.value = '';
    count();
  });

  count(); // inicial
})();

// ====== Inserta badge inline y envuelve el texto del h2 ======
(() => {
  const map = [
    {prefix: 'est-', cat: 'Estudiantes'},
    {prefix: 'fit-', cat: 'Fitness & Salud'},
    {prefix: 'ent-', cat: 'Entretenimiento / Juegos'},
    {prefix: 'ag-',  cat: 'Agenda & Organización'},
    {prefix: 'pro-', cat: 'Profesionales / Productividad'},
    {prefix: 'fin-', cat: 'Finanzas Personales'},
  ];

  document.querySelectorAll('.section').forEach(sec=>{
    // 1) asegura data-cat por prefijo (si no lo tenías ya)
    if (!sec.hasAttribute('data-cat')) {
      const id = sec.id || '';
      const found = map.find(m => id.startsWith(m.prefix));
      if (found) sec.setAttribute('data-cat', found.cat);
    }
    const cat = sec.getAttribute('data-cat') || '';
    const h2 = sec.querySelector('h2');
    if (!h2) return;

    // 2) envuelve el texto del h2 en .title-text para que flex funcione bien
    if (!h2.querySelector('.title-text')) {
      const wrap = document.createElement('span');
      wrap.className = 'title-text';
      // mueve todo lo que NO sea el botón y NO sea un badge ya existente
      const keep = new Set(['sec-toggle','cat-badge']);
      const nodes = Array.from(h2.childNodes);
      nodes.forEach(n=>{
        const cls = (n.nodeType === 1) ? (n.classList || []) : [];
        const isKeep = Array.from(cls).some(c => keep.has(c));
        if (!isKeep) wrap.appendChild(n);
      });
      h2.insertBefore(wrap, h2.firstChild);
    }

    // 3) inserta la chapita .cat-badge antes del botón (si no existe)
    if (cat && !h2.querySelector('.cat-badge')) {
      const badge = document.createElement('span');
      badge.className = 'cat-badge';
      badge.textContent = cat;
      const toggle = h2.querySelector('.sec-toggle');
      if (toggle) h2.insertBefore(badge, toggle);
      else h2.appendChild(badge);
    }
  });
})();

// ====== Calculadora de IMC ======
(() => {
  const app = document.getElementById('bmi-app');
  if (!app) return;

  const els = {
    units: document.getElementById('bmi-units'),
    // metric
    kg: document.getElementById('bmi-weight-kg'),
    cm: document.getElementById('bmi-height-cm'),
    // imperial
    lb: document.getElementById('bmi-weight-lb'),
    ft: document.getElementById('bmi-height-ft'),
    inch: document.getElementById('bmi-height-in'),
    // ui
    calc: document.getElementById('bmi-calc'),
    reset: document.getElementById('bmi-reset'),
    value: document.getElementById('bmi-value'),
    cat: document.getElementById('bmi-category'),
    fill: document.getElementById('bmi-fill'),
    range: document.getElementById('bmi-range'),
    delta: document.getElementById('bmi-delta'),
  };

  const showUnits = (mode) => {
    app.querySelectorAll('.bmi-metric').forEach(el => el.hidden = (mode !== 'metric'));
    app.querySelectorAll('.bmi-imperial').forEach(el => el.hidden = (mode !== 'imperial'));
  };

  // conversión
  const lb2kg = lb => lb * 0.45359237;
  const ftin2cm = (ft, inch) => (ft * 12 + inch) * 2.54;

  function calcBMI() {
    const mode = els.units.value;
    let kg, cm;

    if (mode === 'metric') {
      kg = parseFloat(els.kg.value);
      cm = parseFloat(els.cm.value);
    } else {
      const lb = parseFloat(els.lb.value);
      const ft = parseFloat(els.ft.value);
      const inch = parseFloat(els.inch.value) || 0;
      if (isFinite(lb)) kg = lb2kg(lb);
      if (isFinite(ft)) cm = ftin2cm(ft, isFinite(inch) ? inch : 0);
    }

    if (!isFinite(kg) || !isFinite(cm) || kg <= 0 || cm <= 0) {
      render(null, mode, kg, cm);
      return;
    }

    const m = cm / 100;
    const bmi = kg / (m * m);
    render(bmi, mode, kg, cm);
  }

  function classify(bmi){
    if (bmi == null) return { label: '—', cls: '' };
    if (bmi < 18.5) return { label: 'Bajo peso', cls: 'under' };
    if (bmi < 25)   return { label: 'Normal', cls: 'normal' };
    if (bmi < 30)   return { label: 'Sobrepeso', cls: 'over' };
    if (bmi < 35)   return { label: 'Obesidad I', cls: 'ob1' };
    if (bmi < 40)   return { label: 'Obesidad II', cls: 'ob2' };
    return { label: 'Obesidad III', cls: 'ob3' };
  }

  function kgToUnits(kg, mode){
    if (mode === 'metric') return `${kg.toFixed(1)} kg`;
    const lb = kg / 0.45359237;
    return `${lb.toFixed(1)} lb`;
  }

  function render(bmi, mode, kg, cm){
    // valor
    els.value.textContent = (bmi == null) ? '—' : bmi.toFixed(1);

    // categoría
    const c = classify(bmi);
    els.cat.className = 'kpi-chip ' + (c.cls || '');
    els.cat.textContent = c.label;

    // barra (0–40+)
    const pct = (bmi == null) ? 0 : Math.max(0, Math.min(1, bmi / 40)) * 100;
    els.fill.style.width = pct.toFixed(2) + '%';

    // rango saludable y delta
    if (isFinite(kg) && isFinite(cm) && kg > 0 && cm > 0){
      const m = cm/100;
      const minKg = 18.5 * m * m;
      const maxKg = 24.9 * m * m;
      els.range.innerHTML = `Para tu altura, el rango saludable (18.5–24.9) es <strong>${kgToUnits(minKg, mode)} – ${kgToUnits(maxKg, mode)}</strong>.`;

      if (kg < minKg) {
        const need = (minKg - kg);
        els.delta.textContent = `Te faltan aproximadamente ${kgToUnits(need, mode)} para entrar en rango normal.`;
      } else if (kg > maxKg) {
        const need = (kg - maxKg);
        els.delta.textContent = `Deberías bajar aproximadamente ${kgToUnits(need, mode)} para entrar en rango normal.`;
      } else {
        els.delta.textContent = 'Ya estás dentro del rango normal.';
      }
    } else {
      els.range.textContent = 'Para tu altura, el rango saludable (18.5–24.9) se mostrará acá.';
      els.delta.textContent = '';
    }
  }

  // eventos
  els.units.addEventListener('change', (e) => {
    showUnits(e.target.value);
    calcBMI();
  });
  [els.kg, els.cm, els.lb, els.ft, els.inch].forEach(el=>{
    if (!el) return;
    ['input','change'].forEach(ev => el.addEventListener(ev, calcBMI));
  });
  els.calc.addEventListener('click', calcBMI);
  els.reset.addEventListener('click', () => {
    [els.kg, els.cm, els.lb, els.ft, els.inch].forEach(el => { if (el) el.value = ''; });
    els.units.value = 'metric';
    showUnits('metric');
    render(null);
  });

  // init
  showUnits('metric');
  render(null);
})();

// ====== Tema oscuro / claro ======
(() => {
  const btn = document.getElementById('themeToggle');
  if (!btn) return;

  const KEY = 'theme-preference';

  // Detectar preferencia previa o del sistema
  const systemPrefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  let theme = localStorage.getItem(KEY) || (systemPrefersDark ? 'dark' : 'light');

  const apply = () => {
    document.documentElement.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    btn.setAttribute('aria-label', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    btn.title = isDark ? 'Modo claro' : 'Modo oscuro';
    btn.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem(KEY, theme);
  };

  // Aplicar al cargar
  apply();

  // Toggle manual
  btn.addEventListener('click', ()=>{
    theme = (theme === 'dark') ? 'light' : 'dark';
    apply();
  });

  // Opcional: si el sistema cambia y el usuario no eligió manualmente
  const mm = window.matchMedia('(prefers-color-scheme: dark)');
  if (mm && !localStorage.getItem(KEY)) {
    mm.addEventListener?.('change', e => {
      theme = e.matches ? 'dark' : 'light';
      apply();
    });
  }
})();
// ====== Divisor de gastos en grupo ======
(() => {
  const app = document.getElementById('split-app');
  if (!app) return;

  const els = {
    currency: document.getElementById('split-currency'),
    round: document.getElementById('split-round'),
    addPerson: document.getElementById('split-add-person'),
    peopleList: document.getElementById('split-people-list'),
    addExpense: document.getElementById('split-add-expense'),
    expList: document.getElementById('split-expense-list'),
    calc: document.getElementById('split-calc'),
    clear: document.getElementById('split-clear'),
    result: document.getElementById('split-result'),
  };
  if (Object.values(els).some(v => !v)) return;

  // Utils
  const parseNum = (v) => {
    if (typeof v !== 'string') v = String(v ?? '');
    const s = v.replace(/\s/g,'').replace(',', '.');
    const n = parseFloat(s);
    return Number.isFinite(n) ? n : 0;
  };
  const roundTo = (num, step) => Math.round(num / step) * step;
  const fmtMoney = (num, sym='$', step=0.01) => {
    const n = roundTo(num, step);
    return `${sym}${n.toFixed(step >= 1 ? 0 : step === 0.1 ? 1 : 2)}`;
  };

  // Participantes
  function addPersonRow(name=''){
    const row = document.createElement('div');
    row.className = 'person-row';
    row.innerHTML = `
      <input class="person-name" type="text" placeholder="Nombre" value="${name}">
      <button class="btn btn-sm btn-ghost person-del" title="Quitar">✕</button>
    `;
    row.querySelector('.person-del').addEventListener('click', ()=>{
      row.remove();
      refreshPayerOptions();
    });
    els.peopleList.appendChild(row);
    refreshPayerOptions();
  }

  els.addPerson.addEventListener('click', ()=> addPersonRow(''));

  // Gastos
  function addExpenseRow(payerName='', desc='', amount=''){
    const row = document.createElement('div');
    row.className = 'exp-row';
    row.innerHTML = `
      <select class="exp-payer"></select>
      <input class="exp-desc" type="text" placeholder="Descripción" value="${desc}">
      <input class="exp-amount" type="text" inputmode="decimal" placeholder="0" value="${amount}">
      <button class="btn btn-sm btn-ghost exp-del" title="Quitar">✕</button>
    `;
    row.querySelector('.exp-del').addEventListener('click', ()=> row.remove());
    els.expList.appendChild(row);
    refreshPayerOptions(payerName, row.querySelector('.exp-payer'));
  }

  els.addExpense.addEventListener('click', ()=> addExpenseRow());

  function getPeople(){
    const names = Array.from(els.peopleList.querySelectorAll('.person-name'))
      .map(inp => (inp.value || '').trim())
      .filter(n => n.length > 0);
    // dedup nombres vacíos
    return names;
  }

  function refreshPayerOptions(preselectName=null, selectEl=null){
    const people = getPeople();
    // actualizar todos los selects (o solo uno si se pasa)
    const selects = selectEl ? [selectEl] : Array.from(els.expList.querySelectorAll('.exp-payer'));
    selects.forEach(sel=>{
      const current = sel.value;
      sel.innerHTML = '';
      people.forEach(name=>{
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        sel.appendChild(opt);
      });
      // Seleccionar
      if (preselectName && people.includes(preselectName)) {
        sel.value = preselectName;
      } else if (people.includes(current)) {
        sel.value = current;
      } else if (people.length) {
        sel.value = people[0];
      }
    });
  }

  // Calcular
  els.calc.addEventListener('click', ()=>{
    const people = getPeople();
    if (people.length < 2){
      alert('Agregá al menos 2 participantes.'); return;
    }
    const expenses = Array.from(els.expList.querySelectorAll('.exp-row')).map(row=>{
      const payer = (row.querySelector('.exp-payer').value || '').trim();
      const desc = (row.querySelector('.exp-desc').value || '').trim();
      const amount = parseNum(row.querySelector('.exp-amount').value);
      return { payer, desc, amount };
    }).filter(e => e.payer && e.amount > 0);

    if (expenses.length === 0){
      alert('Agregá al menos un gasto con monto > 0.'); return;
    }

    // Total pagado por persona
    const paid = Object.fromEntries(people.map(p => [p, 0]));
    let total = 0;
    expenses.forEach(e=>{
      paid[e.payer] = (paid[e.payer] || 0) + e.amount;
      total += e.amount;
    });

    // Share igual para todos
    const share = total / people.length;

    // Balance: + cobra, - debe
    const balance = Object.fromEntries(people.map(p => [p, paid[p] - share]));
    const step = parseFloat(els.round.value) || 0.01;
    const sym = (els.currency.value || '$').trim();

    // Armar listas de deudores y acreedores
    const debtors = [];
    const creditors = [];
    for (const p of people){
      const b = roundTo(balance[p], step);
      if (b < -step/2) debtors.push({ name:p, amt: -b });      // debe
      else if (b > step/2) creditors.push({ name:p, amt: b }); // cobra
    }
    debtors.sort((a,b)=> b.amt - a.amt);    // mayores primero
    creditors.sort((a,b)=> b.amt - a.amt);

    // Greedy settlements
    const tx = [];
    let i=0, j=0;
    while (i < debtors.length && j < creditors.length){
      const pay = Math.min(debtors[i].amt, creditors[j].amt);
      const payRounded = roundTo(pay, step);
      if (payRounded >= step/2) {
        tx.push({ from: debtors[i].name, to: creditors[j].name, amount: payRounded });
      }
      debtors[i].amt = roundTo(debtors[i].amt - pay, step);
      creditors[j].amt = roundTo(creditors[j].amt - pay, step);
      if (debtors[i].amt <= step/2) i++;
      if (creditors[j].amt <= step/2) j++;
    }

    renderResult({ people, paid, total, share, balance, tx, sym, step });
  });

  function renderResult({ people, paid, total, share, balance, tx, sym, step }){
    const wrap = document.createElement('div');
    wrap.innerHTML = '';

    // Tabla de resumen
    const table = document.createElement('table');
    table.className = 'split-table';
    const thead = document.createElement('thead');
    thead.innerHTML = `
      <tr>
        <th>Participante</th>
        <th>Pagó</th>
        <th>Le corresponde</th>
        <th>Saldo</th>
      </tr>`;
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    people.forEach(p=>{
      const row = document.createElement('tr');
      const b = balance[p];
      row.innerHTML = `
        <td>${escapeHtml(p)}</td>
        <td>${fmtMoney(paid[p], sym, step)}</td>
        <td>${fmtMoney(share, sym, step)}</td>
        <td>
          ${fmtMoney(b, sym, step)}
          ${b > 0 ? '<span class="badge-pos">cobra</span>' : (b < 0 ? '<span class="badge-neg">debe</span>' : '')}
        </td>
      `;
      tbody.appendChild(row);
    });
    // Total
    const trTot = document.createElement('tr');
    trTot.innerHTML = `
      <td><strong>Total</strong></td>
      <td><strong>${fmtMoney(total, sym, step)}</strong></td>
      <td colspan="2"></td>`;
    tbody.appendChild(trTot);

    table.appendChild(tbody);

    // Transferencias
    const box = document.createElement('div');
    box.className = 'settlements';
    if (tx.length === 0){
      box.innerHTML = `<p>✅ No se requieren transferencias. Todos están equilibrados.</p>`;
    } else {
      const frag = document.createDocumentFragment();
      tx.forEach(t=>{
        const item = document.createElement('div');
        item.className = 'item';
        item.textContent = `${t.from} → ${t.to}: ${fmtMoney(t.amount, sym, step)}`;
        frag.appendChild(item);
      });
      box.appendChild(frag);
    }

    // Render final
    els.result.innerHTML = '';
    els.result.appendChild(table);
    els.result.appendChild(box);
  }

  function escapeHtml(s){
    return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  }

  // Limpiar
  els.clear.addEventListener('click', ()=>{
    if (!confirm('¿Borrar gastos y dejar los participantes iniciales?')) return;
    // Dejar dos participantes demo
    els.peopleList.innerHTML = '';
    addPersonRow('Ana');
    addPersonRow('Bruno');
    els.expList.innerHTML = '';
    addExpenseRow();
    els.result.innerHTML = '<p class="muted">Agregá personas y gastos, y tocá <strong>Calcular</strong>.</p>';
  });

  // Inicial
  // Asegurá que el select de la fila de gasto inicial tenga opciones
  refreshPayerOptions();
})();

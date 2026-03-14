/* js/app.js - SOMALILAND CALCULATOR (interactive)
   Adds live previews, copy/save history, keyboard shortcuts, and improved accessibility.
   Vanilla ES6+, clear helper functions and comments.
*/

// Helpers
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from((ctx || document).querySelectorAll(sel));
const msPerDay = 1000 * 60 * 60 * 24;
const debounce = (fn, wait=250) => { let t; return (...args)=>{ clearTimeout(t); t=setTimeout(()=>fn(...args), wait); }; };

// DOM refs
const navButtons = $$('.nav-btn');
const panels = $$('.panel');
const sidebar = $('#sidebar');
const sidebarToggle = $('#sidebarToggle');
const themeToggleBtn = $('#themeToggleBtn');

// Age refs
const dobInput = $('#dob');
const ageCalcBtn = $('#ageCalcBtn');
const ageResetBtn = $('#ageResetBtn');
const ageResults = $('#ageResults');
const ageError = $('#ageError');
const ageCopyBtn = $('#ageCopyBtn');
const ageSaveBtn = $('#ageSaveBtn');
const ageHistoryEl = $('#ageHistory');

// BMI refs
const heightUnit = $('#heightUnit');
const heightCm = $('#heightCm');
const heightImpRow = $('#heightImpRow');
const heightCmRow = $('#heightCmRow');
const heightFt = $('#heightFt');
const heightIn = $('#heightIn');
const weightKg = $('#weightKg');
const bmiCalcBtn = $('#bmiCalcBtn');
const bmiResetBtn = $('#bmiResetBtn');
const bmiResults = $('#bmiResults');
const bmiError = $('#bmiError');
const bmiStatusFill = $('#bmiStatusFill');
const bmiCopyBtn = $('#bmiCopyBtn');
const bmiSaveBtn = $('#bmiSaveBtn');
const bmiHistoryEl = $('#bmiHistory');

// Date refs
const startDate = $('#startDate');
const endDate = $('#endDate');
const dateDiffBtn = $('#dateDiffBtn');
const dateResetBtn = $('#dateResetBtn');
const dateResults = $('#dateResults');
const dateError = $('#dateError');
const dateCopyBtn = $('#dateCopyBtn');
const dateSaveBtn = $('#dateSaveBtn');
const dateHistoryEl = $('#dateHistory');

// LocalStorage keys
const HIST_PREFIX = 'snm_hist_';
const THEME_KEY = 'snm_theme_pref'; // 'light' | 'dark' | 'system'

// Init
restoreUIState();
attachNavHandlers();
attachCalculatorHandlers();
renderAllHistories();

// Navigation and UI
function attachNavHandlers(){
  navButtons.forEach(btn => btn.addEventListener('click', () => showPanel(btn.dataset.panel)));
  sidebarToggle.addEventListener('click', toggleSidebar);
  themeToggleBtn.addEventListener('click', cycleTheme);

  // Keyboard shortcuts: Alt+1 Age, Alt+2 BMI, Alt+3 Date, Alt+D toggle sidebar, Alt+T toggle theme
  window.addEventListener('keydown', (e)=>{
    if (!e.altKey) return;
    if (e.key === '1') showPanel('age');
    if (e.key === '2') showPanel('bmi');
    if (e.key === '3') showPanel('datediff');
    if (e.key.toLowerCase() === 'd') toggleSidebar();
    if (e.key.toLowerCase() === 't') cycleTheme();
  });
}

function showPanel(name){
  panels.forEach(p=>{
    const is = p.dataset.panel === name;
    p.hidden = !is;
    p.classList.toggle('panel-show', is);
  });
  navButtons.forEach(b => b.classList.toggle('active', b.dataset.panel === name));
  try{ localStorage.setItem('snm_active_panel', name); }catch(e){}
}

function toggleSidebar(){
  const collapsed = sidebar.classList.toggle('collapsed');
  sidebarToggle.setAttribute('aria-expanded', String(!collapsed));
  try{ localStorage.setItem('snm_sidebar_collapsed', collapsed ? '1' : '0'); }catch(e){}
}

// Theme handling: supports 'light', 'dark', 'system'
function applyTheme(pref){
  // pref = 'light' | 'dark' | 'system'
  let actual = pref;
  if (pref === 'system'){
    actual = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  if (actual === 'dark') document.documentElement.setAttribute('data-theme','dark');
  else document.documentElement.removeAttribute('data-theme');
  // update button UI
  const icon = actual === 'dark' ? '🌙' : '☀️';
  const label = (pref === 'system') ? 'System' : (actual === 'dark' ? 'Dark' : 'Light');
  themeToggleBtn.innerHTML = `<span class="icon">${icon}</span><span class="label">${label}</span>`;
}

function setThemePref(pref){
  try{ localStorage.setItem(THEME_KEY, pref); }catch(e){}
  applyTheme(pref);
}

function cycleTheme(){
  const list = ['light','dark','system'];
  const current = localStorage.getItem(THEME_KEY) || 'system';
  const next = list[(list.indexOf(current) + 1) % list.length];
  setThemePref(next);
  showToast(`Theme: ${next}`);
}

function initTheme(){
  // migrate old key if present
  try{
    const legacy = localStorage.getItem('snm_theme_dark');
    if (legacy !== null){
      const pref = legacy === '1' ? 'dark' : 'light';
      localStorage.removeItem('snm_theme_dark');
      localStorage.setItem(THEME_KEY, pref);
    }
  }catch(e){}
  const pref = localStorage.getItem(THEME_KEY) || 'system';
  applyTheme(pref);
  // if system chosen, listen for changes
  if (window.matchMedia){
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener && mq.addEventListener('change', ()=>{
      const stored = localStorage.getItem(THEME_KEY) || 'system';
      if (stored === 'system') applyTheme('system');
    });
  }
}

function restoreUIState(){
  try{
    const collapsed = localStorage.getItem('snm_sidebar_collapsed') === '1';
    if (collapsed) sidebar.classList.add('collapsed');
    const active = localStorage.getItem('snm_active_panel') || 'home';
    showPanel(active);
    initTheme();
  }catch(e){}
}

// Calculator handlers
function attachCalculatorHandlers(){
  // Age: live preview + calc
  dobInput.addEventListener('input', debounce(()=>{ if (dobInput.value) calculateAge(false); } , 250));
  ageCalcBtn.addEventListener('click', ()=>calculateAge(true));
  ageResetBtn.addEventListener('click', ()=>{ dobInput.value=''; ageResults.innerHTML=''; ageError.textContent=''; });
  ageCopyBtn.addEventListener('click', ()=>copyText(ageResults.textContent));
  ageSaveBtn.addEventListener('click', ()=>saveHistoryEntry('age', {inputs:{dob:dobInput.value}, text: ageResults.textContent}));

  // BMI: toggle rows and live preview
  heightUnit.addEventListener('change', ()=>{
    const u = heightUnit.value;
    heightCmRow.hidden = u !== 'cm';
    heightImpRow.hidden = u !== 'imperial';
    debounceCalculateBMI();
  });
  [heightCm, heightFt, heightIn, weightKg].forEach(el => el && el.addEventListener('input', debounceCalculateBMI));
  bmiCalcBtn.addEventListener('click', ()=>calculateBMI(true));
  bmiResetBtn.addEventListener('click', ()=>{ heightCm.value=''; heightFt.value=''; heightIn.value=''; weightKg.value=''; bmiResults.innerHTML=''; bmiError.textContent=''; bmiStatusFill.style.width='0%'; });
  bmiCopyBtn.addEventListener('click', ()=>copyText(bmiResults.textContent));
  bmiSaveBtn.addEventListener('click', ()=>{
    const item = {inputs: currentBMIInputs(), text: bmiResults.textContent};
    saveHistoryEntry('bmi', item);
  });

  // Date difference: live when both present
  [startDate, endDate].forEach(el=>el.addEventListener('input', debounce(()=>{ if (startDate.value && endDate.value) calculateDateDiff(true); } , 250)));
  dateDiffBtn.addEventListener('click', ()=>calculateDateDiff(true));
  dateResetBtn.addEventListener('click', ()=>{ startDate.value=''; endDate.value=''; dateResults.innerHTML=''; dateError.textContent=''; });
  dateCopyBtn.addEventListener('click', ()=>copyText(dateResults.textContent));
  dateSaveBtn.addEventListener('click', ()=>saveHistoryEntry('date', {inputs:{start:startDate.value,end:endDate.value}, text: dateResults.textContent}));

  // history click reuse
  ageHistoryEl.addEventListener('click', (e)=>historyClick(e,'age'));
  bmiHistoryEl.addEventListener('click', (e)=>historyClick(e,'bmi'));
  dateHistoryEl.addEventListener('click', (e)=>historyClick(e,'date'));
}

// Copy to clipboard helper
async function copyText(text){
  if (!text) return;
  try{ await navigator.clipboard.writeText(text); showToast('Copied to clipboard'); }catch(e){ showToast('Copy failed', 'error'); }
}

// --- Age logic
function calculateAge(announce=true){
  ageError.textContent='';
  ageResults.textContent='';
  if (!dobInput.value){ ageError.textContent='Please enter your date of birth.'; return; }
  const dob = new Date(dobInput.value);
  const now = new Date();
  if (isNaN(dob)) { ageError.textContent='Invalid date.'; return; }
  if (dob > now) { ageError.textContent='Date of birth cannot be in the future.'; return; }

  const {years, months, days} = diffYMD(dob, now);
  const nextBirthday = new Date(now.getFullYear(), dob.getMonth(), dob.getDate());
  if (nextBirthday <= now) nextBirthday.setFullYear(nextBirthday.getFullYear()+1);
  const daysUntil = Math.ceil((nextBirthday - now)/msPerDay);
  const totalDays = Math.floor((now - dob)/msPerDay);

  const out = `Age: ${years}y ${months}m ${days}d — Next: ${nextBirthday.toDateString()} (in ${daysUntil}d) — Total days: ${totalDays}`;
  ageResults.textContent = out;
  if (announce) announceLive(out);
}

// --- BMI logic
function currentBMIInputs(){
  const unit = heightUnit.value;
  if (unit === 'cm') return {unit:'cm',cm: heightCm.value || '' , weight: weightKg.value || ''};
  return {unit:'imperial', ft: heightFt.value || '', inch: heightIn.value || '', weight: weightKg.value || ''};
}

function calculateBMI(announce=true){
  bmiError.textContent=''; bmiResults.textContent='';
  const unit = heightUnit.value;
  let meters = null;
  if (unit === 'cm'){
    const cm = parseFloat(heightCm.value);
    if (!cm || cm <= 0) { bmiError.textContent='Please enter a valid height in cm.'; return; }
    meters = cm / 100;
  } else {
    const ft = parseFloat(heightFt.value) || 0;
    const inch = parseFloat(heightIn.value) || 0;
    const totalIn = ft*12 + inch;
    if (!totalIn) { bmiError.textContent='Please enter valid feet/inches.'; return; }
    meters = totalIn * 0.0254;
  }
  const kg = parseFloat(weightKg.value);
  if (!kg || kg <= 0) { bmiError.textContent='Please enter a valid weight in kg.'; return; }

  const bmi = +(kg / (meters*meters)).toFixed(1);
  const {category, color, pct} = bmiCategory(bmi);
  const out = `BMI: ${bmi} — ${category}`;
  bmiResults.textContent = out;
  bmiStatusFill.style.width = pct + '%';
  bmiStatusFill.style.background = color;
  if (announce) announceLive(out);
}

const debounceCalculateBMI = debounce(()=>{ calculateBMI(false); }, 220);

function bmiCategory(bmi){
  if (bmi < 18.5) return {category:'Underweight', color:'#60a5fa', pct:20};
  if (bmi < 25) return {category:'Normal', color:'#22c55e', pct:50};
  if (bmi < 30) return {category:'Overweight', color:'#f59e0b', pct:75};
  return {category:'Obese', color:'#ef4444', pct:100};
}

// --- Date difference logic
function calculateDateDiff(announce=true){
  dateError.textContent=''; dateResults.textContent='';
  if (!startDate.value || !endDate.value){ dateError.textContent='Please enter both dates.'; return; }
  const a = new Date(startDate.value);
  const b = new Date(endDate.value);
  if (isNaN(a) || isNaN(b)) { dateError.textContent='Invalid date(s).'; return; }
  let start = a, end = b;
  if (a > b){ start = b; end = a; }
  const totalDays = Math.abs(Math.floor((end - start)/msPerDay));
  const {years, months, days} = diffYMD(start, end);
  const out = `Total days: ${totalDays} — ${years}y ${months}m ${days}d`;
  dateResults.textContent = out;
  if (announce) announceLive(out);
}

// --- Utilities: diffYMD, announce
function diffYMD(a,b){
  let years = b.getFullYear() - a.getFullYear();
  let months = b.getMonth() - a.getMonth();
  let days = b.getDate() - a.getDate();
  if (days < 0){ months -= 1; const prev = new Date(b.getFullYear(), b.getMonth(), 0); days += prev.getDate(); }
  if (months < 0){ years -=1; months += 12; }
  return {years, months, days};
}

function announceLive(text){
  // Use aria-live regions by writing to results elements (they all have aria-live)
  // No focus stealing; rely on aria-live + visible updates
  console.debug('announce:', text);
}

// Toast helper
function showToast(message, type='info', timeout=2500){
  const container = $('#toast-container');
  if (!container){ try{ alert(message); }catch(e){} return; }
  const div = document.createElement('div');
  div.className = `toast ${type}`;
  div.textContent = message;
  div.addEventListener('click', ()=>{ div.remove(); });
  container.appendChild(div);
  setTimeout(()=>{ div.classList.add('show'); }, 20);
  setTimeout(()=>{ div.classList.remove('show'); setTimeout(()=>div.remove(),300); }, timeout);
}

// --- History (per-calculator)
function saveHistoryEntry(calc, item){
  try{
    const key = HIST_PREFIX + calc;
    const raw = localStorage.getItem(key);
    const arr = raw ? JSON.parse(raw) : [];
    arr.unshift(item);
    if (arr.length>10) arr.length = 10;
    localStorage.setItem(key, JSON.stringify(arr));
    renderHistory(calc);
    showToast('Saved to history');
  }catch(e){ console.warn(e); }
}

function loadHistory(calc){
  try{ const raw = localStorage.getItem(HIST_PREFIX+calc); return raw ? JSON.parse(raw) : []; }catch(e){ return []; }
}

function renderHistory(calc){
  const ul = (calc === 'age') ? ageHistoryEl : (calc === 'bmi' ? bmiHistoryEl : dateHistoryEl);
  ul.innerHTML = '';
  const arr = loadHistory(calc);
  arr.forEach((it, idx)=>{
    const li = document.createElement('li');
    li.tabIndex = 0;
    li.dataset.inputs = JSON.stringify(it.inputs || {});
    li.dataset.calcText = it.text || '';
    li.innerHTML = `<div class="hist-text">${(it.text||'Result').slice(0,120)}</div>`;
    ul.appendChild(li);
  });
}

function renderAllHistories(){ ['age','bmi','date'].forEach(renderHistory); }

function historyClick(e, calc){
  const li = e.target.closest('li'); if(!li) return;
  const inputs = JSON.parse(li.dataset.inputs || '{}');
  if (calc === 'age'){
    if (inputs.dob) { dobInput.value = inputs.dob; calculateAge(true); showPanel('age'); }
    else { copyText(li.dataset.calcText); }
  } else if (calc === 'bmi'){
    if (inputs.unit === 'cm'){
      heightUnit.value = 'cm'; heightCmRow.hidden=false; heightImpRow.hidden=true; heightCm.value = inputs.cm || ''; weightKg.value = inputs.weight || ''; calculateBMI(true); showPanel('bmi');
    } else if (inputs.unit === 'imperial'){
      heightUnit.value = 'imperial'; heightCmRow.hidden=true; heightImpRow.hidden=false; heightFt.value = inputs.ft || ''; heightIn.value = inputs.inch || ''; weightKg.value = inputs.weight || ''; calculateBMI(true); showPanel('bmi');
    } else { copyText(li.dataset.calcText); }
  } else if (calc === 'date'){
    if (inputs.start && inputs.end){ startDate.value = inputs.start; endDate.value = inputs.end; calculateDateDiff(true); showPanel('datediff'); }
    else { copyText(li.dataset.calcText); }
  }
}

// (copy helper is defined earlier and uses showToast)

// Expose helpers
window.SNM = { diffYMD, calculateAge, calculateBMI, calculateDateDiff, saveHistoryEntry, loadHistory };


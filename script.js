const mem = {};
const getS = k => { try { return localStorage.getItem(k); } catch { return mem[k] ?? null; } };
const setS = (k, v) => { try { localStorage.setItem(k, v); } catch { mem[k] = String(v); } };

const $ = id => document.getElementById(id);
const go = id => { document.querySelectorAll('.page').forEach(p => p.classList.remove('active')); $(id)?.classList.add('active'); renderStats(); };

let fMins = +getS('fMins') || 25, bMins = +getS('bMins') || 5, isBreak = false, time = fMins * 60, iv = null;
let sessions = +getS('sessions') || 0, focusTotal = +getS('focusTotal') || 0;
if ($('fMin')) $('fMin').value = fMins;
if ($('bMin')) $('bMin').value = bMins;

function update() {
  if ($('timer')) $('timer').textContent = `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`;
  if ($('mode')) $('mode').textContent = isBreak ? 'Break' : 'Focus';
}

function setPreset(f, b) {
  clearInterval(iv); iv = null;
  fMins = Math.max(1, Math.min(180, +f || 25)); bMins = Math.max(1, Math.min(60, +b || 5));
  setS('fMins', fMins); setS('bMins', bMins);
  if ($('fMin')) $('fMin').value = fMins;
  if ($('bMin')) $('bMin').value = bMins;
  isBreak = false; time = fMins * 60; update();
}

const applyCustom = () => setPreset($('fMin')?.value, $('bMin')?.value);
const switchMode = () => { clearInterval(iv); iv = null; isBreak = !isBreak; time = (isBreak ? bMins : fMins) * 60; update(); };
const resetTimer = () => { clearInterval(iv); iv = null; time = (isBreak ? bMins : fMins) * 60; update(); };

function startTimer() {
  if (iv) return;
  iv = setInterval(() => {
    if (time > 0) { time--; return update(); }
    clearInterval(iv); iv = null;
    if (!isBreak) { sessions++; focusTotal += fMins; setS('sessions', sessions); setS('focusTotal', focusTotal); }
    isBreak = !isBreak; time = (isBreak ? bMins : fMins) * 60; update(); renderStats();
  }, 1000);
}

let tasks = (() => { try { const d = JSON.parse(getS('tasks') || '[]'); return Array.isArray(d) ? d : []; } catch { return []; } })();
const saveTasks = () => setS('tasks', JSON.stringify(tasks));

function renderTasks() {
  const ul = $('taskList'); if (!ul) return;
  ul.innerHTML = '';
  tasks.forEach((t, i) => {
    const li = document.createElement('li');
    if (t.done) li.className = 'done';
    li.innerHTML = `<label><input type="checkbox" ${t.done ? 'checked' : ''}> <span>${t.text.replace(/</g, '<')}</span></label><button type="button">✕</button>`;
    li.querySelector('input').onchange = e => { tasks[i].done = e.target.checked; saveTasks(); renderTasks(); };
    li.querySelector('button').onclick = () => { tasks.splice(i, 1); saveTasks(); renderTasks(); };
    ul.appendChild(li);
  });
}

function addTask(e) {
  e?.preventDefault();
  const inp = $('taskInput'), text = inp?.value.trim();
  if (!text) return;
  tasks.push({ text, done: false }); inp.value = ''; saveTasks(); renderTasks();
}

if ($('note')) $('note').value = getS('note') || '';
const saveNote = () => { if ($('note')) { setS('note', $('note').value); alert('saved!'); } };
const renderStats = () => { if ($('stats')) $('stats').textContent = `Sessions: ${sessions} (${focusTotal}m)`; };

function exportLog() {
  const lines = [
    'TOKI DESK LOG', `Date: ${new Date().toLocaleString()}`, `Sessions: ${sessions} (${focusTotal}m)`, '',
    'TASKS:', ...(tasks.length ? tasks.map(t => `${t.done ? '[x]' : '[ ]'} ${t.text}`) : ['None']), '',
    'NOTES:', $('note')?.value.trim() || 'Empty'
  ].join('\n');
  const url = URL.createObjectURL(new Blob([lines], { type: 'text/plain' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'toki-desk-log.txt' });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

update(); renderTasks(); renderStats();

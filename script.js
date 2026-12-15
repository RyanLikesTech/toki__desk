const memoryStore = {};
function readStore(key) {
  try {
    return localStorage.getItem(key);
  } catch (err) {
    return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null;
  }
}
function writeStore(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    memoryStore[key] = String(value);
  }
}

function go(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) target.classList.add('active');
  renderStats();
}

let fMins = Number(readStore('fMins')) || 25;
let bMins = Number(readStore('bMins')) || 5;
let isBreak = false;
let time = fMins * 60;
let interval = null;
let sessions = Number(readStore('sessions')) || 0;
let focusTotal = Number(readStore('focusTotal')) || 0;

const fMinInput = document.getElementById('fMin');
const bMinInput = document.getElementById('bMin');
if (fMinInput) fMinInput.value = fMins;
if (bMinInput) bMinInput.value = bMins;

function update() {
  const m = String(Math.floor(time / 60)).padStart(2, '0');
  const s = String(time % 60).padStart(2, '0');
  const timerEl = document.getElementById('timer');
  const modeEl = document.getElementById('mode');
  if (timerEl) timerEl.textContent = `${m}:${s}`;
  if (modeEl) modeEl.textContent = isBreak ? 'Break' : 'Focus';
}

function setPreset(f, b) {
  clearInterval(interval);
  interval = null;
  fMins = Math.max(1, Math.min(180, Number(f) || 25));
  bMins = Math.max(1, Math.min(60, Number(b) || 5));
  writeStore('fMins', fMins);
  writeStore('bMins', bMins);
  if (fMinInput) fMinInput.value = fMins;
  if (bMinInput) bMinInput.value = bMins;
  isBreak = false;
  time = fMins * 60;
  update();
}

function applyCustom() {
  setPreset(fMinInput ? fMinInput.value : 25, bMinInput ? bMinInput.value : 5);
}

function switchMode() {
  clearInterval(interval);
  interval = null;
  isBreak = !isBreak;
  time = (isBreak ? bMins : fMins) * 60;
  update();
}

function startTimer() {
  if (interval) return;
  interval = setInterval(() => {
    if (time > 0) {
      time--;
      update();
    } else {
      clearInterval(interval);
      interval = null;
      if (!isBreak) {
        sessions += 1;
        focusTotal += fMins;
        writeStore('sessions', sessions);
        writeStore('focusTotal', focusTotal);
      }
      isBreak = !isBreak;
      time = (isBreak ? bMins : fMins) * 60;
      update();
      renderStats();
    }
  }, 1000);
}

function resetTimer() {
  clearInterval(interval);
  interval = null;
  time = (isBreak ? bMins : fMins) * 60;
  update();
}

let tasks = [];
try {
  tasks = JSON.parse(readStore('tasks') || '[]');
  if (!Array.isArray(tasks)) tasks = [];
} catch (err) {
  tasks = [];
}

function saveTasks() {
  writeStore('tasks', JSON.stringify(tasks));
}

function renderTasks() {
  const ul = document.getElementById('taskList');
  if (!ul) return;
  ul.innerHTML = '';

  tasks.forEach((t, i) => {
    const li = document.createElement('li');
    if (t.done) li.className = 'done';

    const label = document.createElement('label');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = Boolean(t.done);
    cb.addEventListener('change', () => {
      tasks[i].done = cb.checked;
      saveTasks();
      renderTasks();
    });

    const span = document.createElement('span');
    span.textContent = t.text;

    label.append(cb, span);

    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = '✕';
    del.addEventListener('click', () => {
      tasks.splice(i, 1);
      saveTasks();
      renderTasks();
    });

    li.append(label, del);
    ul.appendChild(li);
  });
}

function addTask(e) {
  if (e) e.preventDefault();
  const inp = document.getElementById('taskInput');
  if (!inp) return;
  const text = inp.value.trim();
  if (!text) return;
  tasks.push({ text, done: false });
  inp.value = '';
  saveTasks();
  renderTasks();
}

const note = document.getElementById('note');
if (note) {
  note.value = readStore('note') || '';
}

function saveNote() {
  if (!note) return;
  writeStore('note', note.value);
  alert('saved!');
}

function renderStats() {
  const statsEl = document.getElementById('stats');
  if (statsEl) statsEl.textContent = `Sessions: ${sessions} (${focusTotal}m)`;
}

function exportLog() {
  const lines = [
    'TOKI DESK LOG',
    `Date: ${new Date().toLocaleString()}`,
    `Sessions: ${sessions} (${focusTotal}m)`,
    '',
    'TASKS:',
    ...(tasks.length ? tasks.map(t => `${t.done ? '[x]' : '[ ]'} ${t.text}`) : ['None']),
    '',
    'NOTES:',
    (note && note.value.trim()) || 'Empty'
  ].join('\n');

  const blob = new Blob([lines], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'toki-desk-log.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

update();
renderTasks();
renderStats();

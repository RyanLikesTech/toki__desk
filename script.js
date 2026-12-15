function go(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  renderStats();
}

let fMins = +localStorage.getItem('fMins') || 25;
let bMins = +localStorage.getItem('bMins') || 5;
let isBreak = false, time = fMins * 60, interval = null;
let sessions = +localStorage.getItem('sessions') || 0;
let focusTotal = +localStorage.getItem('focusTotal') || 0;

document.getElementById('fMin').value = fMins;
document.getElementById('bMin').value = bMins;

function update() {
  const m = String(Math.floor(time / 60)).padStart(2, '0');
  const s = String(time % 60).padStart(2, '0');
  document.getElementById('timer').textContent = `${m}:${s}`;
  document.getElementById('mode').textContent = isBreak ? 'Break' : 'Focus';
}

function setPreset(f, b) {
  clearInterval(interval); interval = null;
  fMins = Math.max(1, +f || 25);
  bMins = Math.max(1, +b || 5);
  localStorage.setItem('fMins', fMins);
  localStorage.setItem('bMins', bMins);
  document.getElementById('fMin').value = fMins;
  document.getElementById('bMin').value = bMins;
  isBreak = false;
  time = fMins * 60;
  update();
}

function applyCustom() {
  setPreset(document.getElementById('fMin').value, document.getElementById('bMin').value);
}

function switchMode() {
  clearInterval(interval); interval = null;
  isBreak = !isBreak;
  time = (isBreak ? bMins : fMins) * 60;
  update();
}

function startTimer() {
  if (interval) return;
  interval = setInterval(() => {
    if (time > 0) { time--; update(); }
    else {
      clearInterval(interval); interval = null;
      if (!isBreak) {
        sessions++; focusTotal += fMins;
        localStorage.setItem('sessions', sessions);
        localStorage.setItem('focusTotal', focusTotal);
      }
      isBreak = !isBreak;
      time = (isBreak ? bMins : fMins) * 60;
      update(); renderStats();
    }
  }, 1000);
}

function resetTimer() {
  clearInterval(interval); interval = null;
  time = (isBreak ? bMins : fMins) * 60;
  update();
}

let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
function renderTasks() {
  const ul = document.getElementById('taskList');
  ul.innerHTML = '';
  tasks.forEach((t, i) => {
    const li = document.createElement('li');
    if (t.done) li.className = 'done';
    li.innerHTML = `<label><input type="checkbox" ${t.done ? 'checked' : ''}> <span>${t.text.replace(/</g, '&lt;')}</span></label><button>✕</button>`;
    li.querySelector('input').onchange = e => { tasks[i].done = e.target.checked; localStorage.setItem('tasks', JSON.stringify(tasks)); renderTasks(); };
    li.querySelector('button').onclick = () => { tasks.splice(i, 1); localStorage.setItem('tasks', JSON.stringify(tasks)); renderTasks(); };
    ul.appendChild(li);
  });
}

function addTask(e) {
  e.preventDefault();
  const inp = document.getElementById('taskInput');
  const text = inp.value.trim();
  if (!text) return;
  tasks.push({ text, done: false });
  inp.value = '';
  localStorage.setItem('tasks', JSON.stringify(tasks));
  renderTasks();
}

const note = document.getElementById('note');
note.value = localStorage.getItem('note') || '';
function saveNote() {
  localStorage.setItem('note', note.value);
  alert('saved!');
}

function renderStats() {
  document.getElementById('stats').textContent = `Sessions: ${sessions} (${focusTotal}m)`;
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
    note.value.trim() || 'Empty'
  ].join('\n');

  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines], { type: 'text/plain' }));
  a.download = 'toki-desk-log.txt';
  a.click();
}

update();
renderTasks();
renderStats();

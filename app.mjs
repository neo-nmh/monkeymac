import {answer, nextProblem, parseExercises} from './drills.mjs';

const $ = id => document.getElementById(id);
const addButton = document.getElementById('add');
const paths = {
  add: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="m4 16-1 5 5-1L20 8l-4-4zM14 6l4 4"/>',
  restart: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  time: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>';
for (const id of ['add','edit','restart']) $(id).innerHTML = icon(id);
$('goHome').innerHTML = icon('home');
$('resultEdit').innerHTML = icon('edit');

const prefix = 'math-drills.v1.';
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(prefix+key)) ?? fallback; }
  catch { return fallback; }
}
function write(key,value) { localStorage.setItem(prefix+key,JSON.stringify(value)); }

let custom = read('presets', []);
let selected = read('selected','zetamac');
let mode = 'home', editor, pool, problem, score, deadline, timer, seconds, scoreKey;
const presets = () => [{id:'zetamac',name:'zetamac',seconds:read('zetamac.seconds',120)}, ...custom];
const current = () => presets().find(p => p.id === selected);
if (!current()) selected = 'zetamac';

function screen(id,hint) {
  mode = id;
  for (const section of ['home','run','result']) $(section).hidden = section !== id;
  $('hint').innerHTML = hint;
  $('hint').hidden = !hint;
}

function home() {
  clearInterval(timer);
  screen('home','<kbd>space</kbd> to start · <kbd>e</kbd> to edit');
  $('cards').replaceChildren();
  for (const p of presets()) {
    const card = document.createElement('button');
    card.className = 'card';
    card.setAttribute('aria-pressed',p.id === selected);
    card.innerHTML = '<strong></strong><span class="time">'+icon('time')+p.seconds+'</span>';
    card.querySelector('strong').textContent = p.name;
    card.title = p.name;
    card.onclick = () => selected === p.id ? start() : select(p.id);
    $('cards').append(card);
  }
  $('cards').append(addButton);
  layoutCards(presets());
  const edit = selected === 'zetamac' ? 'Duration settings' : 'Edit preset';
  $('edit').title = edit;
  $('edit').setAttribute('aria-label',edit);
}

function layoutCards(list) {
  const cards = $('cards'), n = list.length;
  cards.dataset.size = n <= 4 ? 'l' : n <= 9 ? 'm' : 's';
  // Every card shares the width of the longest name (capped) plus the time.
  const name = Math.min(18, Math.max(...list.map(p => p.name.length)));
  const time = Math.max(...list.map(p => String(p.seconds).length));
  const width = Math.max(11, name*.7 + time*.55 + 6.4);
  cards.style.setProperty('--w', width+'em');
  // Up to four cards sit in one row with the plus; beyond that aim for a
  // balanced grid with roughly twice as many columns as rows.
  const columns = n <= 4 ? n : Math.ceil(Math.sqrt(n*2));
  const plus = n <= 4 ? 3.5+.75 : 0;
  cards.style.setProperty('--max', (columns*width + (columns-1)*.75 + plus)+'em');
}

function select(id) {
  selected = id;
  write('selected', selected);
  home();
  $('cards').querySelector('[aria-pressed=true]').focus();
}

function showProblem() {
  problem = nextProblem(pool);
  $('question').textContent = [problem.a,problem.op,problem.b].join(' ');
  $('response').value = '';
  $('response').style.width = '4ch';
}

function start() {
  clearInterval(timer);
  const p = current();
  seconds = p.seconds;
  pool = p.text ? parseExercises(p.text) : null;
  scoreKey = 'best.'+p.id+'.'+seconds;
  score = 0;
  $('points').textContent = score;
  screen('run','<kbd>esc</kbd> home');
  showProblem();
  $('response').focus();
  deadline = Date.now()+seconds*1000;
  tick();
  timer = setInterval(tick,100);
}

function tick() {
  const left = Math.ceil((deadline-Date.now())/1000);
  if (left <= 0) return finish();
  $('remaining').textContent = left;
}

function finish() {
  clearInterval(timer);
  const best = Math.max(score, read(scoreKey,0));
  write(scoreKey,best);
  $('score').textContent = score;
  $('best').textContent = best;
  const edit = selected === 'zetamac' ? 'Duration settings' : 'Edit preset';
  $('resultEdit').title = edit;
  $('resultEdit').setAttribute('aria-label',edit);
  screen('result','');
  $('result').focus();
}

$('response').oninput = event => {
  if (mode !== 'run' || event.isComposing) return;
  if (Date.now() >= deadline) return finish();
  const value = event.target.value.trim().replace('−','-');
  event.target.style.width = Math.max(4,value.length+1)+'ch';
  if (matchesAnswer(value,problem)) {
    $('points').textContent = ++score;
    showProblem();
  }
};

function matchesAnswer(value, problem) {
  if (/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)) return Number(value) === answer(problem);
  const fraction = value.match(/^(-?\d+)\/(-?\d+)$/);
  if (!fraction || problem.op !== '÷' || BigInt(fraction[2]) === 0n) return false;
  return BigInt(fraction[1])*BigInt(problem.b) === BigInt(problem.a)*BigInt(fraction[2]);
}

function openEditor(kind) {
  editor = kind;
  const p = current(), settings = kind === 'settings';
  $('heading').textContent = ({add:'Add preset',edit:'Edit preset',settings:'Duration settings'})[kind];
  $('customFields').hidden = settings;
  $('name').disabled = $('expressions').disabled = settings;
  $('name').value = kind === 'add' ? '' : p.name;
  $('expressions').value = kind === 'edit' ? p.text : '';
  $('duration').value = kind === 'add' ? 120 : p.seconds;
  $('error').textContent = '';
  $('dialog').showModal();
  $(settings ? 'duration' : 'name').focus();
}

$('form').onsubmit = event => {
  event.preventDefault();
  const duration = Number($('duration').value);
  if (editor === 'settings' && selected === 'zetamac') write('zetamac.seconds',duration);
  else {
    const p = {...current(),seconds:duration};
    if (editor !== 'settings') {
      p.name = $('name').value.trim();
      p.text = $('expressions').value.trim();
      try {
        if (!p.name) throw Error('Enter a preset name.');
        parseExercises(p.text);
      } catch (err) { $('error').textContent = err.message; return; }
    }
    if (editor === 'add') p.id = crypto.randomUUID();
    custom = read('presets',[]);
    const index = custom.findIndex(item => item.id === p.id);
    if (index === -1) custom.push(p);
    else custom[index] = p;
    write('presets',custom);
    selected = p.id;
    write('selected',selected);
  }
  $('dialog').close();
  home();
};

$('add').onclick = () => openEditor('add');
$('edit').onclick = () => openEditor(selected === 'zetamac' ? 'settings' : 'edit');
$('close').onclick = () => $('dialog').close();
for (const id of ['add','edit']) $(id).onmousedown = event => event.preventDefault();
$('restart').onclick = start;
$('goHome').onclick = home;
$('resultEdit').onclick = () => openEditor(selected === 'zetamac' ? 'settings' : 'edit');
document.addEventListener('keydown',event => {
  if ($('dialog').open || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'Enter' && mode === 'result' && event.target === $('restart')) {
    event.preventDefault();
    start();
    return;
  }
  if (event.key === 'Escape' && mode !== 'home') home();
  if (event.key.toLowerCase() === 'e' && (mode === 'home' || mode === 'result')) {
    event.preventDefault();
    if (!event.repeat) openEditor(selected === 'zetamac' ? 'settings' : 'edit');
    return;
  }
  if (event.key === 'Tab' && mode === 'result') {
    event.preventDefault();
    const buttons = [$('restart'),$('goHome'),$('resultEdit')];
    const i = buttons.indexOf(document.activeElement), step = event.shiftKey ? -1 : 1;
    buttons[i === -1 ? (step === 1 ? 0 : 2) : (i+step+3)%3].focus();
  }
  if (event.key === 'Tab' && mode === 'home') {
    event.preventDefault();
    const list = presets(), i = list.findIndex(p => p.id === selected);
    select(list[(i+(event.shiftKey ? -1 : 1)+list.length)%list.length].id);
  }
  if (event.code === 'Space' && mode === 'home') {
    event.preventDefault();
    if (!event.repeat) start();
  }
});
document.addEventListener('keyup',event => {
  if (event.code === 'Space' && mode === 'home' && !$('dialog').open) event.preventDefault();
});
document.addEventListener('visibilitychange',() => {
  if (!document.hidden && mode === 'run') tick();
});
home();

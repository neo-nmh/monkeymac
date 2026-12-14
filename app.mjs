import {answer, nextProblem, parseExercises} from './drills.mjs';

const $ = id => document.getElementById(id);
const paths = {
  add: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="m4 16-1 5 5-1L20 8l-4-4zM14 6l4 4"/>',
  settings: '<path d="m10 3-.7 2.4-2 .9L5 5.6 2.8 9.4l1.8 1.8v2l-1.8 1.6L5 18.6l2.4-.6 1.9 1 .7 2h4l.7-2 1.9-1 2.4.6 2.2-3.8-1.8-1.6v-2l1.8-1.8L19 5.6l-2.3.7-2-.9L14 3z"/><circle cx="12" cy="12" r="3"/>',
  time: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>';
for (const id of ['add','settings','edit']) $(id).innerHTML = icon(id);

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
}

function home() {
  clearInterval(timer);
  screen('home','<kbd>space</kbd> to start');
  $('cards').replaceChildren();
  for (const p of presets()) {
    const card = document.createElement('button');
    card.className = 'card';
    card.setAttribute('aria-pressed',p.id === selected);
    const ops = p.text ? [...new Set(parseExercises(p.text).map(q => q.op))] : ['+','−','×','÷'];
    card.innerHTML = '<span class="glyphs" aria-hidden="true">'+ops.map(op => '<i>'+op+'</i>').join('')+'</span><strong></strong><span class="time">'+icon('time')+p.seconds+' seconds</span>';
    card.querySelector('strong').textContent = p.name;
    card.onclick = () => {
      if (selected === p.id) return start();
      selected = p.id;
      write('selected', selected);
      home();
      $('cards').querySelector('[aria-pressed=true]').focus();
    };
    $('cards').append(card);
  }
  $('edit').hidden = selected === 'zetamac';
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
  $('resultName').textContent = current().name+' · '+seconds+' seconds';
  screen('result','<kbd>tab</kbd> + <kbd>enter</kbd> restart &nbsp; <kbd>esc</kbd> home');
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

for (const id of ['add','edit','settings']) $(id).onclick = () => openEditor(id);
$('close').onclick = () => $('dialog').close();
$('restart').onclick = start;
document.addEventListener('keydown',event => {
  if ($('dialog').open || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'Enter' && mode === 'result' && event.target === $('restart')) {
    event.preventDefault();
    start();
    return;
  }
  if (event.key === 'Escape' && mode !== 'home') home();
  if (event.code === 'Space' && mode === 'home' && !event.target.closest('.tools')) {
    event.preventDefault();
    if (!event.repeat) start();
  }
});
document.addEventListener('visibilitychange',() => {
  if (!document.hidden && mode === 'run') tick();
});
home();

const operations = ['+', '−', '×', '÷'];

export function parseExercises(text) {
  const exercises = new Map();
  for (const entry of text.trim().split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)) {
    const match = entry.match(/^(-?\d+)\s*([+×xX*\-−/÷])\s*(-?\d+)$/);
    if (!match) throw Error('Use expressions like 7×8, 2−12, or 56÷7.');
    let a = Number(match[1]), b = Number(match[3]);
    const op = ({ x:'×', X:'×', '*':'×', '-':'−', '/':'÷' })[match[2]] ?? match[2];
    if (op === '÷' && b === 0) throw Error('Division by zero is undefined.');
    if (op !== '÷' && a > b) [a, b] = [b, a];
    if (![a, b].every(Number.isSafeInteger) || (op !== '÷' && !Number.isSafeInteger(answer({a,b,op})))) throw Error('Choose smaller whole numbers.');
    exercises.set([a,op,b].join(' '), {a,op,b});
  }
  if (!exercises.size) throw Error('Enter at least one expression.');
  return [...exercises.values()];
}

export function answer({a, op, b}) {
  return ({'+': a+b, '−': a-b, '×': a*b, '÷': a/b})[op];
}

export function nextProblem(pool, random = Math.random) {
  const integer = (lo, hi) => lo + Math.floor(random() * (hi-lo+1));
  if (pool) {
    const {a,op,b} = pool[integer(0,pool.length-1)];
    return op !== '÷' && random() < .5 ? {a:b,op,b:a} : {a,op,b};
  }
  const op = operations[integer(0,3)];
  const a = integer(2, op === '×' || op === '÷' ? 12 : 100);
  const b = integer(2,100);
  if (op === '−') return {a:a+b,op,b};
  if (op === '÷') return {a:a*b,op,b};
  return {a,op,b};
}

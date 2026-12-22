const fs = require('node:fs');
const katex = require('katex');
const get = file => fs.readFileSync('src/'+file, 'utf8');

function math(tex) {
  const rendered = katex.renderToString(tex, {
    throwOnError:true, strict:'error', output:'mathml', displayMode:true
  });
  return rendered.replace(/<annotation[\s\S]*?<\/annotation>/g,'');
}

function buildQuestion(q, ch) {
  const steps = q.steps.map(({title, formula, work, why, lookup}, index) => {
    const nonempty = s => typeof s === 'string' && s.trim().length > 0;
    if (![title, formula, why].every(nonempty) || !Array.isArray(work) ||
        !work.length || !work.every(nonempty)) {
      throw new Error('Missing solution content for '+q.id+', step '+(index+1));
    }
    return { title, formula:math(formula), work:work.map(math), why, lookup };
  });
  return {...q, ch, steps, formulas:q.formulas.map(([name,tex])=>[name, math(tex)])};
}

const questions = [7,8,9].flatMap(ch =>
  JSON.parse(get('ch'+ch+'.json')).map(q=>buildQuestion(q,ch)));
if (new Set(questions.map(q=>q.id)).size !== questions.length) throw new Error('Repeated ID');
const html = get('page.html')
  .replace('/* STYLES */',()=>get('style.css'))
  .replace('/* POOL */',()=>JSON.stringify(questions).replaceAll('<','\\u003c'))
  .replace('/* APP */',()=>get('app.js'));
fs.writeFileSync('index.html',html);
console.log(questions.length+' questions built');

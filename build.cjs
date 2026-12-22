const fs = require('node:fs');
const katex = require('katex');
const get = file => fs.readFileSync('src/'+file, 'utf8');
const questions = [7,8,9].flatMap(ch =>
  JSON.parse(get('ch'+ch+'.json')).map(q=>({...q,ch,formulas:q.formulas.map(([name,tex])=>{
    const math = katex.renderToString(tex,{throwOnError:true,strict:'error',output:'mathml',displayMode:true});
    return [name, math.replace(/<annotation[\s\S]*?<\/annotation>/g,'')];
  })})));
if (new Set(questions.map(q=>q.id)).size !== questions.length) throw new Error('Repeated ID');
const html = get('page.html')
  .replace('/* STYLES */',()=>get('style.css'))
  .replace('/* POOL */',()=>JSON.stringify(questions).replaceAll('<','\\u003c'))
  .replace('/* APP */',()=>get('app.js'));
fs.writeFileSync('index.html',html);
console.log(questions.length+' questions built');

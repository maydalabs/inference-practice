const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const template=fs.readFileSync('index.html','utf8');
function app(t,stored){
  let now=Date.now();
  const doc=new JSDOM(template,{runScripts:'dangerously',url:'https://example.org/quiz/',beforeParse(w){
    w.scrollTo=()=>{};
    w.HTMLElement.prototype.scrollIntoView=()=>{};
    w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
    w.HTMLDialogElement.prototype.close=function(){this.open=false};
    w.Date.now=()=>now;
    if(stored)w.localStorage.setItem('inference-practice-v1',stored);
  }});
  const win=doc.window,d=win.document;
  t.after(()=>win.close());
  const id=name=>d.getElementById(name);
  const set=(i,v)=>{const n=id('answer'+i);n.value=String(v);n.dispatchEvent(new win.Event('input',{bubbles:true}))};
  return {id,set,win,d,advance:ms=>{now+=ms;win.clock()}};
}
test('every question supports checking, solution, next and review',t=>{
  const {id,set,win,d}=app(t);
  const bank=win.eval('pool');
  const ids=Array.from(d.querySelectorAll('[id]'),node=>node.id);
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(bank.length,26);
  for(const [i,q] of bank.entries()){
    assert.equal(id('title').textContent,q.title);
    assert.equal(d.querySelectorAll('#equations math').length,q.formulas.length);
    assert.equal(d.querySelectorAll('merror').length,0);
    assert.ok(id('solution').hidden);
    assert.ok(q.steps.length>=2 && q.interpret.length>12);
    assert.equal(d.querySelectorAll('.field').length,q.fields.length);
    q.fields.forEach(([label,a,tol,pct],i)=>{
      if(typeof a==='number'){
        assert.ok(Number.isFinite(a)&&tol>=0);
        set(i,pct?(a*100).toFixed(4)+'%':a.toFixed(tol===0?0:3));
      }else{assert.ok(tol.includes(a));set(i,a)}
    });
    id('submit').click();
    assert.equal(d.querySelectorAll('.field.good').length,q.fields.length,q.id);
    id('show').click();assert.ok(!id('solution').hidden);
    id('submit').click();
  }
  assert.equal(win.eval('state.success.length'),26);
  assert.equal(id('title').textContent,'The transit pass');
  id('bankButton').click();assert.equal(d.querySelectorAll('.bankItem').length,26);
  d.querySelector('.bankItem[data-idx="20"]').click();
  assert.equal(id('title').textContent,bank[20].title);
  id('clear').click();assert.equal(win.eval('state.success.length'),25);
  assert.equal(id('answer0').value,'');
});
test('check a single field, edit mistakes, preserve unfinished answers, print no solution by default',t=>{
  const {id,set,win,d}=app(t);
  id('submit').click();assert.match(id('feedback').textContent,/at least one/);
  set(0,'0,60');set(1,'42');id('submit').click();
  assert.equal(d.querySelectorAll('.field.good').length,1);
  assert.equal(d.querySelectorAll('.field.bad').length,1);
  assert.equal(id('solution').hidden,true);
  set(1,'2,45 %');id('submit').click();
  assert.equal(d.querySelectorAll('.field.good').length,2);
  const other=app(t,win.localStorage.getItem('inference-practice-v1'));
  assert.equal(other.id('answer1').value,'2,45 %');
  assert.ok(other.id('solution').hidden);
  id('allFormulas').click();assert.ok(d.querySelectorAll('details').length>=15);
  id('close').click();id('next').click();id('previous').click();
  assert.equal(id('answer0').value,'0,60');
  assert.equal(win.grade('14%', ['x',0.14,0.1]),false);
  assert.equal(win.grade('−0,4', ['x',-0.4,0.001]),true);
  assert.equal(win.grade('0.6 junk', ['x',0.6,0.01]),false);
  assert.equal(win.grade(' ', ['x',0,0]),null);
});
test('diagram, chapter navigation, shuffle and 15 minute timer',t=>{
  const {id,d,advance}=app(t);
  d.querySelector('[data-mode="2"]').click();assert.match(id('chart').textContent,/2\.576/);
  d.querySelector('[data-ch="8"]').click();assert.equal(id('title').textContent,'A new packing station');
  d.querySelector('[data-ch="9"]').click();assert.equal(id('title').textContent,'Bottling line');
  id('shuffleButton').click();assert.notEqual(id('title').textContent,'Bottling line');
  id('timer').click();advance(60000);assert.equal(id('time').textContent,'14:00');
  id('timer').click();advance(60000);assert.equal(id('time').textContent,'14:00');
  id('timer').click();advance(840000);assert.ok(!id('timesUp').hidden);
  id('resetTimer').click();assert.equal(id('time').textContent,'15:00');
});

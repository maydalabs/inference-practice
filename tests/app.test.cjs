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

test('every worked step unfolds as formula, substitution, reasoning and final interpretation',t=>{
  const {id,win,d}=app(t);
  const questions=win.eval('pool');
  for(const [i,q] of questions.entries()){
    win.go(i);
    assert.equal(id('walkthrough').textContent,'');
    assert.equal(id('interpretation').textContent,'');
    id('show').click();
    assert.equal(id('show').getAttribute('aria-expanded'),'true');
    assert.equal(id('stepNav').hidden,true);
    const steps=d.querySelectorAll('#walkthrough .worked-step');
    assert.equal(steps.length,q.steps.length);
    steps.forEach((step,j)=>{
      const source=q.steps[j], blocks=step.querySelectorAll('dd');
      assert.ok(step.querySelector('h3').textContent.includes(source.title));
      assert.deepEqual([...step.querySelectorAll('dt')].map(x=>x.textContent),['Formula','Plug in']);
      assert.equal(blocks[0].querySelectorAll('math').length,1);
      assert.equal(blocks[1].querySelectorAll('math').length,source.work.length);
      assert.ok(step.querySelector('p').textContent.includes(source.why));
    });
    assert.equal(id('interpretation').textContent,q.interpret);
    assert.equal(id('conclusion').hidden,false);
    assert.equal(d.querySelectorAll('merror').length,0);
    assert.equal(id('feedback').textContent,'');
    id('show').click();
    assert.ok(id('solution').hidden);
    assert.equal(id('interpretation').textContent,'');
    assert.equal(id('walkthrough').textContent,'');
  }
  assert.equal(win.eval('state.success.length'),0);
});

test('individual steps do not reveal future work or change any answers',t=>{
  const {id,set,d,win}=app(t);
  set(0,'0,60');id('submit').click();
  const original=win.localStorage.getItem('inference-practice-v1');
  id('show').click();id('single').click();
  assert.equal(id('single').getAttribute('aria-pressed'),'true');
  assert.ok(id('backStep').disabled);
  const q=win.current();
  for(let i=0;i<q.steps.length;i++){
    const last=i===q.steps.length-1;
    assert.equal(d.querySelectorAll('.worked-step').length,1);
    assert.ok(id('walkthrough').querySelector('h3').textContent.includes(q.steps[i].title));
    assert.equal(id('stepCount').textContent,'Step '+(i+1)+' of '+q.steps.length);
    assert.equal(id('conclusion').hidden,!last);
    assert.equal(id('interpretation').textContent,last?q.interpret:'');
    assert.equal(id('forwardStep').disabled,last);
    if(!last)id('forwardStep').click();
  }
  id('backStep').click();assert.ok(id('conclusion').hidden);
  id('whole').click();assert.equal(d.querySelectorAll('.worked-step').length,q.steps.length);
  id('toAnswers').click();assert.equal(d.activeElement,id('answer0'));
  assert.equal(id('answer0').value,'0,60');
  assert.equal(win.localStorage.getItem('inference-practice-v1'),original);
  id('single').click();id('forwardStep').click();id('next').click();
  assert.ok(id('solution').hidden);
  id('show').click();assert.ok(id('backStep').disabled);
  assert.equal(id('single').getAttribute('aria-pressed'),'true');
});

test('critical value lookups use the correct tail and table row',t=>{
  const {id,win,d}=app(t);
  const bank=win.eval('pool');
  let total=0;
  bank.forEach((q,index)=>{
    win.go(index);
    id('show').click();
    const steps=d.querySelectorAll('.worked-step');
    q.steps.forEach((s,i)=>{
      if(!s.lookup)return;
      const table=steps[i].querySelector('.cutoffs');
      const hit=table.querySelector('td.hit');
      assert.equal(Number(table.querySelector('thead .selected').textContent),s.lookup.tail);
      assert.equal(hit.parentNode.querySelector('th').textContent,s.lookup.row==='z'?'z*':'t* · df '+s.lookup.row.slice(1));
      assert.ok(steps[i].querySelector('dd:last-of-type').textContent.includes(hit.textContent),q.id);
      total++;
    });
  });
  assert.equal(total,20);
});

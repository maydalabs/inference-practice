'use strict';
const el = id => document.getElementById(id);
const chapters = {7:'One population', 8:'Two populations', 9:'Hypothesis tests'};
const key = 'inference-practice-v1';
const pad = n => String(n).padStart(2,'0');
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icon = name => '<svg class="ico" aria-hidden="true"><use href="#'+name+'"/></svg>';
let state = {work:{},pos:0,success:[],remaining:900,deadline:0};
try {
  const s = JSON.parse(localStorage.getItem(key));
  if(s && s.work && Array.isArray(s.success) && pool[s.pos]) Object.assign(state,s);
} catch {}
function save(){
  try{localStorage.setItem(key,JSON.stringify(state))}
  catch{el('saveStatus').textContent='Progress available for this visit only'}
}
function current(){return pool[state.pos]}
function completed(q){return state.success.includes(q.id)}
function entry(){return state.work[current().id] ??= {values:[],checks:[]}}
function stats(){
  el('chapters').innerHTML = Object.entries(chapters).map(([k,name])=>{
    const group = pool.filter(q=>q.ch==k);
    return '<button class="chapter" data-ch="'+k+'" aria-pressed="'+(current().ch==k)+'"><small>Chapter '+k+'</small><strong>'+name+'</strong><span class="count" aria-label="Questions correct">'+group.filter(completed).length+' / '+group.length+'</span></button>';
  }).join('');
}
function go(idx,initial=false){
  if(el('drawer').open) el('drawer').close();
  state.pos = (idx + pool.length) % pool.length;
  const q=current(), w=entry();
  stats();
  el('position').textContent = pad(state.pos+1)+' / '+pool.length+'   ·   '+q.topic;
  for(const name of ['title','prompt','given','why']) el(name).textContent=q[name];
  el('equations').innerHTML = equations(q);
  el('note').textContent=q.fields.some(f=>f[3]) ? 'Use decimals or include a % sign. Keep at least 3 decimal places when rounding proportions.' : 'Keep extra digits as you work. Round final answers to 2 decimal places.';
  el('fields').innerHTML=q.fields.map(([label,a,options],i)=>{
    const id='answer'+i;
    const input = typeof a==='string'
      ? '<select id="'+id+'"><option value="">Choose…</option>'+options.map(s=>'<option>'+esc(s)+'</option>').join('')+'</select>'
      : '<input type="text" inputmode="'+(q.ch===8||q.ch===9?'text':'decimal')+'" id="'+id+'" placeholder="—" spellcheck="false">';
    return '<div class="field"><label for="'+id+'"><span class="letter">'+String.fromCharCode(97+i)+'</span>'+esc(label)+'</label>'+input+'<span aria-hidden="true" class="mark"></span></div>';
  }).join('');
  q.fields.forEach((f,i)=>{
    const node=el('answer'+i);
    node.value=w.values[i]??'';
    node.addEventListener('input',()=>{
      w.values[i]=node.value;w.checks[i]=null;
      if(state.success.includes(q.id)){state.success=state.success.filter(x=>x!==q.id);stats()}
      results();save();
    });
  });
  reveal(false);
  results();
  visual(q);
  save();
  if(!initial){window.scrollTo(0,0);el('title').focus({preventScroll:true})}
}
function equations(q){
  return q.formulas.map(([label,math])=>'<div class="equation"><span>'+esc(label)+'</span><span class="math">'+math+'</span></div>').join('');
}
function grade(raw,field){
  const [,answer,tol,percent]=field;
  const text=String(raw??'').trim();
  if(!text)return null;
  if(typeof answer==='string')return text===answer;
  let num=text.replaceAll('−','-').replace(',','.').replace(/\s*%$/,'%');
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)%?$/.test(num))return false;
  if(num.endsWith('%') && !percent)return false;
  const x=num.endsWith('%')?Number(num.slice(0,-1))/100:Number(num);
  return Math.abs(x-answer)<=tol+1e-10;
}
function results(){
  const q=current(),w=entry(),checks=w.checks;
  let count=0,attempts=0;
  q.fields.forEach((field,i)=>{
    const node=el('answer'+i), row=node.parentElement, checked=checks[i];
    row.classList.toggle('good',checked===true);row.classList.toggle('bad',checked===false);
    node.setAttribute('aria-invalid',String(checked===false));
    row.querySelector('.mark').textContent=checked==null?'':checked?'✓':'×';
    if(checked!=null)attempts++;
    if(checked===true)count++;
  });
  const success=count===q.fields.length;
  el('feedback').textContent=!attempts?'':success?'All '+count+' correct. Compare your interpretation with the worked steps.':
     count+' of '+attempts+' checked answers correct. '+(attempts>count?'Try the marked fields again.':'Keep going.');
  el('feedback').classList.toggle('success',success);
  el('submit').innerHTML=success?'Next question'+icon('arrow'):'Check answers'+icon('check');
  return success;
}
let singleStep=false;
let stepIndex=0;
function renderSolution(index=0){
  const {steps,interpret}=current();
  const last=steps.length-1;
  stepIndex=Math.min(Math.max(0,index),last);
  el('whole').setAttribute('aria-pressed',String(!singleStep));
  el('single').setAttribute('aria-pressed',String(singleStep));
  el('walkthrough').innerHTML=steps.map((step,i)=>{
    if(singleStep && stepIndex!==i)return '';
    return '<section class="worked-step">'+
      '<h3 tabindex="-1"><span>'+ (i+1) +'</span>'+esc(step.title)+'</h3>'+
      '<dl><dt>Formula</dt><dd>'+step.formula+'</dd>'+
      '<dt>Plug in</dt><dd>'+step.work.join('')+'</dd></dl>'+
      '<p><strong>Why?</strong> '+esc(step.why)+'</p>'+
      (step.lookup?criticalTable(step.lookup):'')+'</section>';
  }).join('');
  const finished=!singleStep || stepIndex===last;
  el('conclusion').hidden=!finished;
  el('interpretation').textContent=finished?interpret:'';
  el('stepNav').hidden=!singleStep;
  el('stepCount').textContent=singleStep?'Step '+(stepIndex+1)+' of '+steps.length:'';
  el('backStep').disabled=stepIndex===0;
  el('forwardStep').disabled=stepIndex===last;
}
function reveal(open){
  el('solution').hidden=!open;
  el('show').textContent=open?'Hide steps':'Show steps';
  el('show').setAttribute('aria-expanded',String(open));
  if(open){
    renderSolution();
    el('solution').scrollIntoView({block:'start'});
  }else{
    el('walkthrough').replaceChildren();
    el('interpretation').textContent='';
  }
}
function changeStep(delta){
  renderSolution(stepIndex+delta);
  el('walkthrough').querySelector('h3').focus({preventScroll:true});
  el('solution').scrollIntoView({block:'start'});
}
el('single').onclick=()=>{if(!singleStep){singleStep=true;renderSolution()}};
el('whole').onclick=()=>{if(singleStep){singleStep=false;renderSolution()}};
el('backStep').onclick=()=>changeStep(-1);
el('forwardStep').onclick=()=>changeStep(1);
el('toAnswers').onclick=()=>{
  el('answer0').focus({preventScroll:true});
  el('answerForm').scrollIntoView({block:'start'});
};
el('answerForm').onsubmit=e=>{
  e.preventDefault();
  const q=current(),w=entry();
  if(completed(q)){go(state.pos+1);return}
  w.checks=q.fields.map((f,i)=>grade(w.values[i],f));
  if(results()){state.success.push(q.id);stats()}
  if(!w.checks.some(v=>v!=null)){el('feedback').textContent='Enter at least one answer to check.';el('answer0').focus()}
  save();
};
el('show').onclick=()=>reveal(el('solution').hidden);
el('previous').onclick=()=>go(state.pos-1);
el('next').onclick=()=>go(state.pos+1);
el('shuffleButton').onclick=()=>{
  let choices=pool.filter(q=>q!==current()&&!completed(q));
  if(!choices.length)choices=pool.filter(q=>q!==current());
  go(pool.indexOf(choices[Math.floor(Math.random()*choices.length)]));
};
el('clear').onclick=()=>{
  delete state.work[current().id];state.success=state.success.filter(x=>x!==current().id);
  go(state.pos,true);el('answer0').focus();
};
el('chapters').onclick=e=>{
  const ch=e.target.closest('[data-ch]')?.dataset.ch;
  if(!ch)return;
  const idx=pool.findIndex(q=>q.ch==ch&&!completed(q));
  go(idx<0?pool.findIndex(q=>q.ch==ch):idx);
};
function showDrawer(title,html){
  el('dialogTitle').textContent=title;
  el('browse').innerHTML=html;
  el('drawer').showModal();el('drawer').scrollTop=0;
}
el('close').onclick=()=>el('drawer').close();
el('drawer').onclick=e=>{if(e.target===el('drawer')&&e.clientX<el('drawer').getBoundingClientRect().left)el('drawer').close()};
el('browse').onclick=e=>{
  const idx=e.target.closest('[data-idx]')?.dataset.idx;
  if(idx!==undefined)go(Number(idx));
};
el('position').onclick=el('bankButton').onclick=()=>{
  let html='<p>'+state.success.length+' of '+pool.length+' questions checked correctly</p><p class="note">Choose any question. The shuffle button picks a random unfinished one.</p>';
  pool.forEach((q,i)=>{
    if(q.ch!==pool[i-1]?.ch)html+='<h3 class="eyebrow">Chapter '+q.ch+' · '+chapters[q.ch]+'</h3>';
    html+='<button class="bankItem" data-idx="'+i+'" aria-current="'+(state.pos===i)+'"><span>'+pad(i+1)+'</span><span>'+esc(q.title)+'<small>'+esc(q.topic)+'</small></span><i>'+(completed(q)?'✓':state.work[q.id]?.values.some(Boolean)?'…':'')+'</i></button>';
  });
  showDrawer('Question bank',html);
};
const tailAreas=[0.05,0.025,0.005];
const criticalValues={
  z:  [1.645,1.960,2.576],
  t4: [2.132,2.776,4.604],
  t8: [1.860,2.306,3.355],
  t14:[1.761,2.145,2.977],
  t15:[1.753,2.131,2.947],
  t18:[1.734,2.101,2.878],
  t24:[1.711,2.064,2.797],
  t35:[1.690,2.030,2.724]
};
function criticalTable(lookup){
  const keys=Object.keys(criticalValues);
  const selected=keys.indexOf(lookup?.row);
  const column=tailAreas.indexOf(lookup?.tail);
  const label=k=>k==='z'?'z*':'t* · df '+k.slice(1);
  const header=lookup?'One tail':'Confidence';
  const values=lookup?tailAreas:['90%','95%','99%'];
  const rows=lookup?keys.slice(Math.max(0,selected-1),selected+2):keys;
  const heading=values.map((v,i)=>'<th scope="col"'+(i===column?' class="selected"':'')+'>'+v+'</th>').join('');
  const body=rows.map(k=>{
    const active=lookup?.row===k;
    const cells=criticalValues[k].map((v,i)=>{
      const cls=active&&i===column?'hit':active||i===column?'selected':'';
      return '<td class="'+cls+'">'+v.toFixed(3)+'</td>';
    }).join('');
    return '<tr><th scope="row"'+(active?' class="selected"':'')+'>'+label(k)+'</th>'+cells+'</tr>';
  }).join('');
  const caption=lookup?'<caption>Positive cutoffs by upper-tail area</caption>':'';
  const tails=lookup?'':'<tr><th scope="row">Each tail</th>'+tailAreas.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
  return '<table class="cutoffs">'+caption+'<thead><tr><th scope="col">'+header+'</th>'+heading+'</tr></thead><tbody>'+tails+body+'</tbody></table>';
}
const table=criticalTable();
el('allFormulas').onclick=()=>{
  let html='<p class="note">Choose a method to see the formulas or open a matching exercise.</p>'+
  '<details><summary>What do the symbols mean?</summary><p>n is sample size. x counts successes. x̄ is the sample average. μ is the population mean. s is the sample standard deviation and σ is the population standard deviation. A squared standard deviation is a variance.</p><p>p̂ is a sample proportion. p₀ is a reference proportion. SE measures how much an estimate fluctuates from sample to sample. ME is the distance from the estimate to either end of a symmetric interval.</p><p>df means degrees of freedom. H₀ is the null hypothesis, H₁ is the alternative. α is the significance level in a test. Critical subscripts here use area to the left.</p></details>'+
  '<details><summary>Critical values and tails</summary><p>For a central interval with confidence C, each tail has area (1 − C) / 2. Pick the confidence column, then the z row or the t row with your df.</p>'+table+'<p>For a one-sided z test at 5%, use 1.645 on the right or −1.645 on the left. For a two-sided 5% test, use ±1.960.</p></details>';
  for(const [ch,name] of Object.entries(chapters)){
    html+='<h3 class="eyebrow">Chapter '+ch+' · '+name+'</h3>';
    if(ch==='9')html+='<details><summary>Which tail? How do I decide?</summary><p>“Below” means a left tail, “above” means a right tail and “different” means two tails. Put the equality in H₀. Use the null boundary when computing your statistic.</p><p>For a continuous null distribution, F(t) is the area to the left of your statistic. Left-tail p = F(t), right-tail p = 1 − F(t). For an equal-tail test, double the smaller tail area.</p><p>Reject H₀ if the p-value is at most α. Otherwise fail to reject H₀. A failure to reject does not prove H₀ true.</p></details>';
    const used=new Set();
    pool.forEach((q,i)=>{
      if(q.ch!=ch)return;
      const label=ch==='9'?q.topic+' · '+q.title:q.topic;
      if(used.has(label))return;
      used.add(label);
      const extra=q.id==='pilot-size'?'<p>Without a pilot estimate, use p₀ = 0.5 for the largest required sample.</p>':'';
      html+='<details><summary>'+esc(label)+'</summary><p>'+esc(q.why)+'</p>'+extra+equations(q)+'<button class="link" data-idx="'+i+'">Practise this method '+icon('arrow')+'</button></details>';
    });
  }
  showDrawer('Formula sheet',html);
};
function visual(q){
  const v=el('visual');
  if(q.id==='test-power'){
    v.innerHTML='<h3>What can go wrong?</h3><table><thead><tr><th>Reality</th><th>Reject H₀</th><th>Keep H₀*</th></tr></thead><tbody><tr><td>H₀ true</td><td>Type I</td><td>Correct</td></tr><tr><td>H₀ false</td><td>Correct</td><td>Type II</td></tr></tbody></table><p>*In your answer, write “fail to reject H₀.”</p>';
    return;
  }
  if(q.topic.toLowerCase().includes('variance')){
    v.innerHTML='<h3>Variance and spread</h3><p>Standard deviation is measured in the original units. <b>Variance is measured in squared units.</b> Check which one the question gives you before you square anything.</p><p>The χ² curve is asymmetric. Read its lower and upper cutoffs separately.</p>';return;
  }
  const test=q.ch===9;
  const modes=test?['Left','Both','Right']:['90%','95%','99%'];
  const initial=test?({'test-z1':0,'test-z2':1,'test-t1':2,'test-t2':1,'test-prop1':2,'test-prop2':0}[q.id]??1):Math.max(0,modes.findIndex(m=>q.given.startsWith(m)));
  v.innerHTML='<div class="row"><h3>'+(test?'Test direction':'Confidence level')+'</h3><div class="switch">'+modes.map((m,i)=>'<button data-mode="'+i+'">'+m+'</button>').join('')+'</div></div><div id="chart"></div>';
  function draw(i){
    v.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(i===Number(b.dataset.mode))));
    const z=test?[1.645,1.96,1.645][i]:[1.645,1.96,2.576][i];
    const left=test&&i===2?0:180-48*z,right=test&&i===0?360:180+48*z;
    const y=x=>112-92*Math.exp(-0.5*((x-180)/48)**2);
    let path='M0 '+y(0);for(let x=2;x<=360;x+=2)path+=' L'+x+' '+y(x).toFixed(3);
    const tails=test?(i===1?'2.5%':'5%'):['5%','2.5%','0.5%'][i];
    const center=test?'95%':modes[i];
    const label=(x,h,t,color)=>'<text x="'+x+'" y="'+h+'" font-size="13" text-anchor="middle" font-weight="600" fill="'+color+'">'+t+'</text>';
    const side=(x,sign)=>'<path d="M'+x+' 112V'+(y(x)-14)+'" stroke="#253886" stroke-dasharray="3 2"/>'+label(x,132,sign+z.toFixed(3),'#283661')+label(sign==='−'?34:326,78,tails,'#98451d')+'<path d="M'+(sign==='−'?35:325)+' 84L'+(sign==='−'?x-8:x+8)+' 106" stroke="#b65c2a" fill="none"/>';
    const caption=test?['A smaller value supports H₁. Reject in the left tail.','A change in either direction supports H₁. Split α equally.','A larger value supports H₁. Reject in the right tail.'][i]:'Each tail holds '+tails+'. A higher confidence level makes the interval wider for the same data.';
    el('chart').innerHTML='<svg class="plot" viewBox="0 0 360 140" role="img" aria-label="Illustration on a standard normal curve. '+caption+'"><defs><clipPath id="mid"><rect x="'+left+'" width="'+(right-left)+'" height="115"/></clipPath></defs><path d="'+path+'L360 112H0Z" fill="#faac62"/><path d="'+path+'L360 112H0Z" clip-path="url(#mid)" fill="#d6ddff"/><path d="M0 112H360" stroke="#8d9aba"/><path d="'+path+'" fill="none" stroke="#334bc4" stroke-width="2.4"/>'+label(180,79,center,'#263fb6')+(left?side(left,'−'):'')+(right<360?side(right,'+'):'')+'</svg><p><b>Standard normal curve'+(test?' · α = 0.05':'')+'.</b> '+caption+((q.given.includes('t*')||q.topic.includes('· t'))?' For this t question, use the supplied t cutoff.':'')+'</p>';
  }
  v.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>draw(Number(b.dataset.mode)));
  draw(initial);
}
function clock(){
  if(state.deadline){
    state.remaining=Math.max(0,Math.ceil((state.deadline-Date.now())/1000));
    if(state.remaining===0){state.deadline=0;save()}
  }
  el('time').textContent=pad(Math.floor(state.remaining/60))+':'+pad(state.remaining%60);
  const action=state.deadline?'Pause':!state.remaining?'Restart':state.remaining===900?'Start':'Resume';
  el('timerText').textContent=action;el('timer').setAttribute('aria-label',action+' 15-minute timer');
  el('timer').classList.toggle('running',!!state.deadline);
  el('timesUp').hidden=state.remaining>0;
  el('resetTimer').hidden=state.remaining===900&&!state.deadline;
}
el('timer').onclick=()=>{
  if(state.deadline){clock();state.deadline=0}
  else state.deadline=Date.now()+(state.remaining||900)*1000;
  clock();save();
};
el('resetTimer').onclick=()=>{state.deadline=0;state.remaining=900;clock();save()};
go(state.pos,true);
clock();setInterval(()=>{if(state.deadline)clock()},500);

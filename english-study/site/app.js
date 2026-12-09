{
const $=s=>document.querySelector(s);
const main=$('#main');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pickN=(a,n,not)=>shuffle(a.filter(x=>!not||!not(x))).slice(0,n);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dayNo=()=>{const d=new Date();return Math.floor((d-d.getTimezoneOffset()*6e4)/864e5)};

const W=window.WORDS,V=window.VERBS,I=window.IDIOMS,S=window.SENTENCES;
const LEVEL={basic:'기초',mid:'중급',adv:'고급'};
const word=r=>({en:r[0],pos:r[1],ko:r[2],ex:r[3],exko:r[4]});
const verb=r=>({base:r[0],past:r[1],pp:r[2],ko:r[3],subj:r[4],rest:r[5],irr:r[1]!==r[0]+'ed'&&r[1]!==r[0]+'d'&&r[1]!==r[0].replace(/y$/,'ied')});
const idiom=r=>({en:r[0],ko:r[1],ex:r[2],exko:r[3],blank:r[4]});
const DBL=['run','swim','hit','put','begin','win','get','sit','stop','shop','forget'];
const ing=b=>DBL.includes(b)?b+b.slice(-1)+'ing':/ie$/.test(b)?b.slice(0,-2)+'ying':/[^e]e$/.test(b)?b.slice(0,-1)+'ing':b+'ing';
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);

// 기록 (이 기기 브라우저에 저장)
const KEY='engsite.v1';
let P={best:{},plays:{},days:{},wrong:{}};
try{const t=JSON.parse(localStorage.getItem(KEY));if(t&&t.best)P=Object.assign(P,t)}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}};
function record(key,score,total,wrongIds){
 P.best[key]=Math.max(P.best[key]||0,Math.round(score/total*100));
 P.plays[key]=(P.plays[key]||0)+1;P.days[today()]=(P.days[today()]||0)+1;
 for(const w of wrongIds)P.wrong[w]=(P.wrong[w]||0)+1;
 save();
}
function streak(){let n=0;const d=new Date();if(!P.days[today()])d.setDate(d.getDate()-1);
 for(;;){const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(!P.days[k])break;n++;d.setDate(d.getDate()-1)}return n}

function say(t){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.9;speechSynthesis.speak(u)}catch(e){}}
const sayBtn=t=>'<button class="say" data-say="'+esc(t)+'" aria-label="발음 듣기">🔊</button>';
const seg=(name,items,cur,sm)=>'<div class="seg'+(sm?' sm':'')+'" role="group">'+items.map(([k,l])=>'<button data-'+name+'="'+k+'" aria-pressed="'+(k===cur)+'">'+l+'</button>').join('')+'</div>';

// 상태
const st={words:{lv:'basic',tab:'learn',cover:false},verbs:{tab:'learn',f:'all'},idioms:{tab:'learn',q:''},order:{tab:'learn',i:0}};
let quiz=null;

/* ---------- 홈 ---------- */
function home(){
 const t=I[dayNo()%I.length];
 const tiles=[['words','단어','기초 · 중급 · 고급 '+(W.basic.length+W.mid.length+W.adv.length)+'개',['words-basic','words-mid','words-adv']],
  ['verbs','동사','과거 · 현재 · 미래 '+V.length+'개',['verbs']],
  ['idioms','숙어','일상 대화 숙어 '+I.length+'개',['idioms']],
  ['order','문장 배열','뒤섞인 문장 맞추기 '+S.length+'개',['order']]];
 const totalPlays=Object.values(P.plays).reduce((a,b)=>a+b,0);
 main.innerHTML='<div class="view"><section class="hero"><div><h1>오늘도 10분, 영어 한 걸음</h1><p>배우고, 퀴즈로 복습하세요. 메뉴마다 학습과 퀴즈가 있어요.</p></div>'+
 '<div class="today"><div class="lab">오늘의 숙어</div><div class="en">'+esc(t[0])+'</div><div>'+esc(t[1])+'</div><div class="mut" style="font-size:14px;margin-top:6px">'+esc(t[2])+'</div><div class="row" style="margin-top:8px">'+sayBtn(t[2])+'</div></div></section>'+
 '<div class="stats"><div><b>'+streak()+'일</b>연속 학습</div><div><b>'+totalPlays+'회</b>퀴즈 완료</div><div><b>'+(P.days[today()]||0)+'회</b>오늘 퀴즈</div></div>'+
 '<div class="grid">'+tiles.map(([r,n,d,keys])=>{const b=Math.max(0,...keys.map(k=>P.best[k]||0));
  return '<a class="tile" href="#'+r+'"><b>'+n+'</b><span class="mut">'+d+'</span><div class="n">'+(b?b+'점':'—')+'</div><span class="mut" style="font-size:13px">퀴즈 최고 점수</span><div class="bar"><i style="width:'+b+'%"></i></div></a>'}).join('')+'</div>'+
 '<p class="mut" style="font-size:13px;margin-top:20px">학습 기록은 이 기기의 브라우저에 저장돼요.</p></div>';
}

/* ---------- 공통 퀴즈 ---------- */
// q: {id, lab, prompt, sent, sayText, opts:[text], ans:index, ex:[lines]}
function startQuiz(key,title,qs){quiz={key,title,qs,i:0,score:0,wrong:[],answered:false};drawQuiz()}
function drawQuiz(){
 const z=quiz,box=$('#qbox');if(!box)return;
 if(z.i>=z.qs.length){
  record(z.key,z.score,z.qs.length,z.wrong.map(q=>q.id));
  const pct=Math.round(z.score/z.qs.length*100);
  box.innerHTML='<div class="done"><div class="mut">'+esc(z.title)+' 퀴즈 결과</div><div class="big">'+z.score+' / '+z.qs.length+'</div><div>'+(pct===100?'완벽해요! 🎉':pct>=70?'잘했어요! 👏':'틀린 문제를 다시 확인해 봐요 💪')+'</div>'+
  (z.wrong.length?'<ul class="wrong">'+z.wrong.map(q=>'<li><b>'+esc(q.review[0])+'</b> · '+esc(q.review[1])+'</li>').join('')+'</ul>':'')+
  '<div class="row" style="justify-content:center"><button class="primary" data-act="again">다시 풀기</button><button data-act="tolearn">학습으로</button></div></div>';
  return}
 const q=z.qs[z.i];z.answered=false;
 box.innerHTML='<div class="qhead"><span>'+esc(z.title)+'</span><span>'+(z.i+1)+' / '+z.qs.length+' · 맞힌 문제 '+z.score+'</span></div><div class="prog"><i style="width:'+(z.i/z.qs.length*100)+'%"></i></div>'+
 '<div class="qcard">'+(q.sayText?sayBtn(q.sayText):'')+'<span class="lab">'+esc(q.lab)+'</span><p class="q'+(q.sent?' sent':'')+'">'+q.prompt+'</p></div>'+
 '<div class="opts">'+q.opts.map((o,i)=>'<button data-opt="'+i+'"><span class="mut" style="font-size:13px">'+(i+1)+'</span> '+esc(o)+'</button>').join('')+'</div><div id="qres"></div>';
}
function answer(i){
 const z=quiz,q=z.qs[z.i];if(z.answered)return;z.answered=true;
 const ok=i===q.ans;if(ok)z.score++;else z.wrong.push(q);
 document.querySelectorAll('.opts button').forEach((b,k)=>{b.disabled=true;if(k===q.ans)b.classList.add('ok');if(k===i&&!ok)b.classList.add('no')});
 $('#qres').innerHTML='<div class="res"><h3>'+(ok?'정답이에요 👍':'아쉬워요. 정답: '+esc(q.opts[q.ans]))+'</h3>'+q.ex.map(l=>'<p>'+esc(l)+'</p>').join('')+'<div class="row"><button class="primary" data-act="next">'+(z.i+1<z.qs.length?'다음 문제 →':'결과 보기')+'</button></div></div>';
 $('[data-act=next]').focus();
}
const optsWith=(ans,wrongs)=>{const o=shuffle([ans,...wrongs]);return{opts:o,ans:o.indexOf(ans)}};

/* ---------- 단어 ---------- */
function words(){
 const s=st.words,list=W[s.lv].map(word);
 main.innerHTML='<div class="view"><h1>단어</h1><p class="lead">수준별 필수 단어를 익히고 퀴즈로 확인하세요.</p>'+
 seg('lv',Object.entries(LEVEL),s.lv)+seg('tab',[['learn','학습'],['quiz','퀴즈']],s.tab,true)+'<div id="body"></div></div>';
 if(s.tab==='learn'){
  $('#body').innerHTML='<div class="row" style="margin:0 0 12px"><button data-act="cover" aria-pressed="'+s.cover+'">'+(s.cover?'뜻 모두 보이기':'뜻 가리고 외우기')+'</button></div>'+
  '<div class="cards'+(s.cover?' cover':'')+'">'+list.map(w=>'<div class="wc"><div class="en">'+esc(w.en)+'<span class="pos">'+esc(w.pos)+'</span></div>'+sayBtn(w.en)+'<div class="ko" data-act="peek">'+esc(w.ko)+'</div><div class="ex">'+esc(w.ex)+'<br>'+esc(w.exko)+'</div></div>').join('')+'</div>';
 }else{
  $('#body').innerHTML='<div id="qbox"></div>';
  const qs=pickN(list,10).map((w,n)=>{
   const others=list.filter(x=>x.en!==w.en);
   if(n%2===0){const o=optsWith(w.ko,pickN(others,3).map(x=>x.ko));
    return{id:'w:'+w.en,lab:'이 단어의 뜻은?',prompt:esc(w.en),sayText:w.en,...o,ex:[w.ex,w.exko],review:[w.en,w.ko]}}
   const o=optsWith(w.en,pickN(others,3).map(x=>x.en));
   return{id:'w:'+w.en,lab:'이 뜻에 맞는 영어 단어는?',prompt:esc(w.ko),...o,ex:[w.en+': '+w.ko,w.ex],review:[w.en,w.ko]}});
  startQuiz('words-'+s.lv,'단어 · '+LEVEL[s.lv],qs);
 }
}

/* ---------- 동사 ---------- */
const forms=v=>({pres:'Every day, '+v.subj+' '+v.base+' '+v.rest+'.',past:'Yesterday, '+v.subj+' '+v.past+' '+v.rest+'.',fut:'Tomorrow, '+v.subj+' will '+v.base+' '+v.rest+'.'});
function verbs(){
 const s=st.verbs,all=V.map(verb),list=all.filter(v=>s.f==='all'||(s.f==='irr')===v.irr);
 main.innerHTML='<div class="view"><h1>동사</h1><p class="lead">현재 · 과거 · 미래 형태를 예문과 함께 익히세요. 행을 누르면 세 가지 시제 예문이 나와요.</p>'+
 seg('tab',[['learn','학습'],['quiz','퀴즈']],s.tab)+'<div id="body"></div></div>';
 if(s.tab==='learn'){
  $('#body').innerHTML=seg('f',[['all','전체'],['irr','불규칙'],['reg','규칙']],s.f,true)+
  '<table class="vt"><thead><tr><th>현재(원형)</th><th>과거</th><th>미래</th><th>뜻</th><th>과거분사</th></tr></thead><tbody>'+
  list.map(v=>'<tr class="main-row'+(v.irr?' irr':'')+'" data-v="'+esc(v.base)+'"><td class="e">'+esc(v.base)+'</td><td class="e p">'+esc(v.past)+'</td><td class="e">will '+esc(v.base)+'</td><td>'+esc(v.ko)+'</td><td class="e">'+esc(v.pp)+'</td></tr>').join('')+'</tbody></table>'+
  '<p class="mut" style="font-size:13px">초록색 과거형은 불규칙 동사예요. 미래는 모든 동사가 will + 원형이에요.</p>';
 }else{
  $('#body').innerHTML='<div id="qbox"></div>';
  const qs=pickN(all,10).map((v,n)=>{
   const f=forms(v),kind=['past','fut','pres','past','fut'][n%5];
   if(n===3||n===8){const reg=v.base.endsWith('e')?v.base+'d':v.base+'ed';
    const o=optsWith(v.past,[v.base,v.pp,reg,'will '+v.base,ing(v.base)].filter((x,i,a)=>x!==v.past&&a.indexOf(x)===i).slice(0,3));
    return{id:'v:'+v.base,lab:'과거형은?',prompt:esc(v.base)+' <span style="font-size:.6em;font-weight:500">('+esc(v.ko)+')</span>',sayText:v.base,...o,ex:[v.base+' → '+v.past+' → '+v.pp,f.past],review:[v.base+' → '+v.past,v.ko]}}
   const ans=kind==='past'?v.past:kind==='fut'?'will '+v.base:v.base;
   const pool=[v.base,v.past,'will '+v.base,v.pp,ing(v.base)].filter((x,i,a)=>x!==ans&&a.indexOf(x)===i);
   const o=optsWith(ans,pool.slice(0,3));
   const lead={past:'Yesterday,',fut:'Tomorrow,',pres:'Every day,'}[kind];
   return{id:'v:'+v.base,lab:'빈칸에 알맞은 형태는? ('+v.base+': '+v.ko+')',sent:true,prompt:esc(lead+' '+v.subj+' ')+'<span class="gap"> </span>'+esc(' '+v.rest+'.'),...o,
    ex:[f[kind],'시간 표현 "'+lead.replace(',','')+'"가 '+{past:'과거',fut:'미래',pres:'현재(습관)'}[kind]+'를 알려 줘요.'],review:[f[kind],v.ko]}});
  startQuiz('verbs','동사 시제',qs);
 }
}

/* ---------- 숙어 ---------- */
function idioms(){
 const s=st.idioms,all=I.map(idiom);
 main.innerHTML='<div class="view"><h1>숙어</h1><p class="lead">원어민이 일상 대화에서 자주 쓰는 표현이에요.</p>'+
 seg('tab',[['learn','학습'],['quiz','퀴즈']],s.tab)+'<div id="body"></div></div>';
 if(s.tab==='learn'){
  $('#body').innerHTML='<input type="search" id="iq" placeholder="숙어나 뜻으로 검색" aria-label="숙어 검색" value="'+esc(s.q)+'"><div class="cards" id="ilist" style="margin-top:12px"></div>';
  const draw=()=>{const q=s.q.trim().toLowerCase();const l=all.filter(x=>!q||x.en.toLowerCase().includes(q)||x.ko.includes(q));
   $('#ilist').innerHTML=l.map(x=>'<div class="wc"><div class="en">'+esc(x.en)+'</div>'+sayBtn(x.ex)+'<div class="ko">'+esc(x.ko)+'</div><div class="ex">'+esc(x.ex)+'<br>'+esc(x.exko)+'</div></div>').join('')||'<p class="mut">찾는 숙어가 없어요.</p>'};
  draw();$('#iq').addEventListener('input',e=>{s.q=e.target.value;draw()});
 }else{
  $('#body').innerHTML='<div id="qbox"></div>';
  const blanks=[...new Set(all.map(x=>x.blank.toLowerCase()))];
  const qs=pickN(all,10).map((x,n)=>{
   if(n%2===0){const o=optsWith(x.ko,pickN(all,3,y=>y.en===x.en||y.blank===x.blank).map(y=>y.ko));
    return{id:'i:'+x.en,lab:'이 숙어의 뜻은?',prompt:esc(x.en),sayText:x.en,...o,ex:[x.ex,x.exko],review:[x.en,x.ko]}}
   const re=new RegExp('\\b'+x.blank.replace(/-/g,'\\-')+'\\b','i');
   const o=optsWith(x.blank.toLowerCase(),pickN(blanks,3,w=>w===x.blank.toLowerCase()));
   return{id:'i:'+x.en,lab:'빈칸에 들어갈 단어는? · '+x.exko,sent:true,prompt:esc(x.ex).replace(re,'<span class="gap"> </span>'),...o,ex:[x.en+': '+x.ko,x.ex],review:[x.en,x.ko]}});
  startQuiz('idioms','숙어',qs);
 }
}

/* ---------- 문장 배열 ---------- */
let ord=null; // {list, i, picked:[idx], tokens, mode, score, wrong, checked}
function tokens(en){return en.split(' ')}
function order(){
 const s=st.order;
 main.innerHTML='<div class="view"><h1>문장 배열</h1><p class="lead">뒤섞인 단어를 눌러 올바른 순서로 문장을 완성하세요. 놓은 단어를 다시 누르면 빠져요.</p>'+
 seg('tab',[['learn','학습'],['quiz','퀴즈']],s.tab)+'<div id="body"></div></div>';
 const list=s.tab==='learn'?S.map((r,i)=>i):pickN(S.map((r,i)=>i),10);
 ord={list,i:s.tab==='learn'?s.i%S.length:0,mode:s.tab,score:0,wrong:[]};
 if(s.tab==='learn')ord.i=list.indexOf(s.i%S.length);
 drawOrder();
}
function drawOrder(){
 const o=ord,body=$('#body');
 if(o.mode==='quiz'&&o.i>=o.list.length){
  record('order',o.score,o.list.length,o.wrong.map(i=>'o:'+i));
  body.innerHTML='<div class="done"><div class="mut">문장 배열 퀴즈 결과</div><div class="big">'+o.score+' / '+o.list.length+'</div>'+
  (o.wrong.length?'<ul class="wrong">'+o.wrong.map(i=>'<li><b>'+esc(S[i][0])+'</b><br><span class="mut">'+esc(S[i][1])+'</span></li>').join('')+'</ul>':'<div>완벽해요! 🎉</div>')+
  '<div class="row" style="justify-content:center"><button class="primary" data-act="oagain">다시 풀기</button></div></div>';return}
 const idx=o.list[o.i],[en,ko]=S[idx],tk=tokens(en);
 o.tk=tk;o.mix=shuffle(tk.map((t,i)=>i));let tries=0;while(o.mix.every((v,i)=>v===i)&&tries++<5)o.mix=shuffle(o.mix);
 o.picked=[];o.checked=false;
 body.innerHTML=(o.mode==='quiz'?'<div class="qhead"><span>문장 배열 퀴즈</span><span>'+(o.i+1)+' / '+o.list.length+' · 맞힌 문제 '+o.score+'</span></div><div class="prog"><i style="width:'+(o.i/o.list.length*100)+'%"></i></div>':'<div class="qhead"><span>'+(o.i+1)+' / '+o.list.length+'</span></div>')+
 '<div class="qcard"><span class="lab">이 뜻이 되도록 단어를 배열하세요</span><p class="q sent">'+esc(ko)+'</p></div>'+
 '<div class="slot" id="slot" aria-label="내가 만든 문장"></div><div class="pool" id="pool"></div>'+
 '<div class="row"><button class="primary" data-act="check">확인</button><button data-act="reset">다시 놓기</button>'+(o.mode==='learn'?'<button data-act="hint">힌트</button><button data-act="show">정답 보기</button>':'')+'</div><div id="ores"></div>';
 drawChips();
}
function drawChips(){
 const o=ord;
 $('#slot').innerHTML=o.picked.map((ti,k)=>'<button class="chip" data-un="'+k+'">'+esc(o.tk[ti])+'</button>').join('');
 $('#pool').innerHTML=o.mix.map(ti=>'<button class="chip'+(o.picked.includes(ti)?' used':'')+'" data-pick="'+ti+'">'+esc(o.tk[ti])+'</button>').join('');
}
function checkOrder(force){
 const o=ord;if(o.checked)return;
 const built=o.picked.map(i=>o.tk[i]).join(' '),en=S[o.list[o.i]][0];
 if(!force&&o.picked.length<o.tk.length){$('#ores').innerHTML='<p class="mut">단어를 모두 놓아 주세요.</p>';return}
 const ok=!force&&built===en;o.checked=true;
 if(o.mode==='quiz'){if(ok)o.score++;else o.wrong.push(o.list[o.i])}
 $('#slot').classList.add(ok?'ok':'no');
 $('#ores').innerHTML='<div class="res"><h3>'+(ok?'정답이에요 👍':force?'정답':'아쉬워요. 정답은')+'</h3><p><b>'+esc(en)+'</b></p><div class="row">'+sayBtn(en)+'<button class="primary" data-act="onext">'+(o.mode==='quiz'&&o.i+1>=o.list.length?'결과 보기':'다음 문장 →')+'</button></div></div>';
 $('[data-act=onext]').focus();
}

/* ---------- 라우터와 이벤트 ---------- */
const ROUTES={home,words,verbs,idioms,order};
function route(){
 const r=(location.hash||'#home').slice(1);const fn=ROUTES[r]||home;
 document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.r===(ROUTES[r]?r:'home')));
 quiz=null;fn();window.scrollTo(0,0);
}
const cur=()=>(location.hash||'#home').slice(1);
document.addEventListener('click',e=>{
 const b=e.target.closest('button,[data-act],tr[data-v]');if(!b)return;
 if(b.dataset.say){say(b.dataset.say);return}
 const r=cur(),s=st[r];
 if(b.dataset.lv){s.lv=b.dataset.lv;return ROUTES[r]()}
 if(b.dataset.tab){s.tab=b.dataset.tab;return ROUTES[r]()}
 if(b.dataset.f){s.f=b.dataset.f;return ROUTES[r]()}
 if(b.dataset.opt!==undefined){answer(+b.dataset.opt);return}
 if(b.dataset.v){const tr=b,next=tr.nextElementSibling;
  if(next&&next.classList.contains('exrow')){next.remove();tr.classList.remove('open');return}
  const v=verb(V.find(x=>x[0]===tr.dataset.v)),f=forms(v);tr.classList.add('open');
  tr.insertAdjacentHTML('afterend','<tr class="exrow open"><td colspan="5"><div class="exs">현재 '+esc(f.pres).replace(' '+esc(v.base)+' ',' <b>'+esc(v.base)+'</b> ')+'<br>과거 '+esc(f.past).replace(' '+esc(v.past)+' ',' <b>'+esc(v.past)+'</b> ')+'<br>미래 '+esc(f.fut).replace('will '+esc(v.base),'<b>will '+esc(v.base)+'</b>')+'</div><div class="row" style="margin-top:6px">'+sayBtn(f.pres+' '+f.past+' '+f.fut)+'</div></td></tr>');return}
 if(b.dataset.pick!==undefined){const o=ord;if(o.checked)return;const ti=+b.dataset.pick;if(!o.picked.includes(ti)){o.picked.push(ti);drawChips();if(o.picked.length===o.tk.length&&o.mode==='quiz'){}}return}
 if(b.dataset.un!==undefined){const o=ord;if(o.checked)return;o.picked.splice(+b.dataset.un,1);drawChips();return}
 switch(b.dataset.act){
  case 'next':quiz.i++;drawQuiz();break;
  case 'again':ROUTES[r]();break;
  case 'tolearn':s.tab='learn';ROUTES[r]();break;
  case 'cover':s.cover=!s.cover;words();break;
  case 'peek':b.classList.toggle('show');break;
  case 'check':checkOrder(false);break;
  case 'reset':if(!ord.checked){ord.picked=[];drawChips();$('#ores').innerHTML=''}break;
  case 'hint':{const o=ord;if(o.checked)return;let k=0;while(k<o.picked.length&&o.picked[k]===k)k++;o.picked=[...Array(k+1).keys()].filter(i=>i<o.tk.length);drawChips();break}
  case 'show':checkOrder(true);break;
  case 'onext':ord.i++;if(ord.mode==='learn'){if(ord.i>=ord.list.length)ord.i=0;st.order.i=ord.i}drawOrder();break;
  case 'oagain':order();break;
 }
});
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT')return;
 if(quiz&&!quiz.answered&&/^[1-4]$/.test(e.key)&&document.querySelector('.opts')){answer(+e.key-1)}
});
window.addEventListener('hashchange',route);
route();
if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(()=>{})}
}

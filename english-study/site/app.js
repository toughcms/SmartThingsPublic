{
const $=s=>document.querySelector(s);
const main=$('#main');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pickN=(a,n,not)=>shuffle(not?a.filter(x=>!not(x)):a).slice(0,n);
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>ymd(new Date());
const dayNo=()=>{const d=new Date();return Math.floor((d-d.getTimezoneOffset()*6e4)/864e5)};
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\-]/g,'\\$&');

/* ---------- 데이터 ---------- */
const LV={1:'초급',2:'중급',3:'고급',4:'명언',5:'생활영어',core:'주요 동사'};
const UNIT=50;
const W=window.WORDS.map(r=>({en:r[0],pos:r[1],ko:r[2],ex:r[3],exko:r[4],lv:r[5]}));
const V=window.VERBS.map(r=>({base:r[0],past:r[1],pp:r[2],ko:r[3],ex:r[4],exko:r[5],irr:!!r[6],lv:r[7],exs:r[8]||[]}));
const A=(window.ADJS||[]).map(r=>({en:r[0],comp:r[1],sup:r[2],ko:r[3],ex:r[4],exko:r[5],kind:r[6],lv:r[7],exs:r[8]||[]}));
const I=window.IDIOMS.map(r=>({en:r[0],lv:r[1],ko:r[2],ex:r[3],exko:r[4],blank:r[5]}));
const S=window.SENTENCES.map((r,i)=>({en:r[0],ko:r[1],lv:r[2],i}));
const WL={1:W.filter(w=>w.lv===1),2:W.filter(w=>w.lv===2),3:W.filter(w=>w.lv===3)};
const days=lv=>Math.ceil(WL[lv].length/UNIT);
const dayWords=(lv,d)=>WL[lv].slice((d-1)*UNIT,d*UNIT);
const wById=new Map(W.map(w=>['w:'+w.en,w])),vById=new Map(V.map(v=>['v:'+v.base,v])),iById=new Map(I.map(x=>['i:'+x.en,x])),aById=new Map(A.map(a=>['a:'+a.en,a]));

// 동사 형태 만들기 (보기용)
const DBL=new Set(['run','swim','hit','put','begin','win','get','sit','forget','cut','set','let','shut','quit','bet','dig','spin','upset','rid','spit','split']);
V.forEach(v=>{if(!v.irr&&v.past===v.base+v.base.slice(-1)+'ed')DBL.add(v.base)});
const ing=b=>b==='be'?'being':DBL.has(b)?b+b.slice(-1)+'ing':/ie$/.test(b)?b.slice(0,-2)+'ying':/[^aeoy]e$/.test(b)?b.slice(0,-1)+'ing':b+'ing';
const sForm=b=>({be:'is',have:'has',do:'does',go:'goes'}[b])||(/(s|x|z|ch|sh|o)$/.test(b)?b+'es':/[^aeiou]y$/.test(b)?b.slice(0,-1)+'ies':b+'s');
const regGuess=b=>/e$/.test(b)?b+'d':/[^aeiou]y$/.test(b)?b.slice(0,-1)+'ied':b+'ed';

/* ---------- 기록 (이 기기 브라우저에 저장) ---------- */
const KEY='engsite.v1';
let P={best:{},plays:{},days:{},wrong:{},lv:1};
try{const t=JSON.parse(localStorage.getItem(KEY));if(t&&t.best)P=Object.assign(P,t)}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}};
function record(key,score,total,wrongIds,rightIds){
 P.best[key]=Math.max(P.best[key]||0,Math.round(score/total*100));
 P.plays[key]=(P.plays[key]||0)+1;P.days[today()]=(P.days[today()]||0)+1;
 for(const w of wrongIds)P.wrong[w]=(P.wrong[w]||0)+1;
 for(const r of rightIds)if(P.wrong[r]){if(--P.wrong[r]<=0)delete P.wrong[r]}
 save();
}
function streak(){let n=0;const d=new Date();if(!P.days[today()])d.setDate(d.getDate()-1);
 while(P.days[ymd(d)]){n++;d.setDate(d.getDate()-1)}return n}
const wrongOf=(prefix,map,lv)=>Object.keys(P.wrong).sort((a,b)=>P.wrong[b]-P.wrong[a]).filter(k=>k.startsWith(prefix)&&map.has(k)&&(!lv||map.get(k).lv===lv)).map(k=>map.get(k));
const focus=list=>shuffle(list.slice(0,20)).slice(0,10); // 많이 틀린 20개 중 10문제
const doneDays=lv=>{let n=0;for(let d=1;d<=days(lv);d++)if((P.best['w'+lv+'-'+d]||0)>=80)n++;return n};

// 목소리: 영어 여성 목소리를 우선 고르고, 사용자가 고른 목소리는 기억해요.
const FEMALE=['Samantha','Ava','Allison','Susan','Zoe','Nicky','Karen','Moira','Tessa','Serena','Kate','Victoria','Google US English','Google UK English Female','Microsoft Aria','Microsoft Jenny','Microsoft Michelle','Microsoft Ana','Microsoft Zira','Microsoft Emma','Microsoft Libby','Microsoft Sonia','Female'];
const MALE=/grandpa|grandma|daniel|alex|fred|rocko|ralph|albert|bruce|junior|reed|eddy|aaron|arthur|gordon|guy|david|mark|george|ryan|thomas|oliver|tom|male|bad news|bahh|bells|boing|bubbles|cellos|wobble|whisper|zarvox|trinoids|organ|superstar|jester|good news/i;
let voices=[];
const enVoices=()=>{try{voices=speechSynthesis.getVoices().filter(v=>/^en[-_]/i.test(v.lang))}catch(e){voices=[]}return voices};
function pickVoice(){
 const vs=voices.length?voices:enVoices();if(!vs.length)return null;
  for(const n of FEMALE){const v=vs.find(x=>x.name.includes(n)&&!/grandma/i.test(x.name)&&(!/male/i.test(x.name)||/female/i.test(x.name)));if(v)return v}
 return vs.find(x=>/en[-_]US/i.test(x.lang)&&!MALE.test(x.name))||vs.find(x=>!MALE.test(x.name))||vs[0];
}
try{speechSynthesis.addEventListener('voiceschanged',()=>{enVoices();const el=document.getElementById('voicesel');if(el)el.outerHTML=voiceSel()})}catch(e){}
// 발음: 원어민 여성 음성(Samantha)으로 미리 녹음한 audio/<키>.m4a 를 재생하고, 파일이 없을 때만 기기 음성을 씁니다.
const akey=t=>{let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')};
const player=new Audio();player.preload='auto';
function ttsSay(t){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);const v=pickVoice();if(v){u.voice=v;u.lang=v.lang}else u.lang='en-US';u.rate=.9;speechSynthesis.speak(u)}catch(e){}}
function say(t,rate){
 t=String(t).trim();try{speechSynthesis.cancel()}catch(e){}
 player.playbackRate=rate||1;player.defaultPlaybackRate=rate||1;try{player.preservesPitch=true}catch(e){}
 player.onended=null;player.onerror=()=>ttsSay(t);
 player.src='audio/'+akey(t)+'.m4a';
 const p=player.play();if(p&&p.catch)p.catch(err=>{if(err&&err.name!=='AbortError')ttsSay(t)});
}
function voiceSel(){
 const vs=voices.length?voices:enVoices(),cur=pickVoice();
 if(!vs.length)return '<span id="voicesel" class="mut">이 기기에서는 목소리를 고를 수 없어요.</span>';
 const ok=vs.filter(v=>!MALE.test(v.name)||v===cur);
 return '<select id="voicesel" aria-label="목소리 선택">'+ok.map(v=>'<option value="'+esc(v.name)+'"'+(cur&&v.name===cur.name?' selected':'')+'>'+esc(v.name.replace(/^Microsoft |^Google /,''))+' ('+esc(v.lang)+')</option>').join('')+'</select>';
}
document.addEventListener('change',e=>{if(e.target.id==='voicesel'){P.voice=e.target.value;save();say('Hello! This is my voice.')}});
const ipaOf=t=>{const IP=window.IPA||{};return String(t).split(/\s*\/\s*/).map(part=>{const w=(part.toLowerCase().match(/[a-z']+/g)||[]).map(x=>x.replace(/^'+|'+$/g,'')).filter(Boolean);const r=w.map(x=>IP[x]);return w.length&&r.every(Boolean)?r.join(' '):''}).filter(Boolean).map(x=>'/'+x+'/').join(' ')};
const ipaH=(t,c)=>{const p=ipaOf(t);return p?'<span class="ipa'+(c?' '+c:'')+'">'+esc(p)+'</span>':''};
// 형태 하나 = 라벨 · 단어 · 발음기호 · 듣기
const formCell=(lab,w,sayT)=>'<div class="fc"><span class="fl">'+lab+'</span><b>'+esc(w)+'</b>'+ipaH(w)+(sayT===false?'':sayBtn(sayT||w))+'</div>';
const sayBtn=t=>'<button class="say" data-say="'+esc(t)+'" aria-label="발음 듣기">🔊</button>';
const seg=(name,items,cur,sm)=>'<div class="seg'+(sm?' sm':'')+'" role="group">'+items.map(([k,l])=>'<button data-'+name+'="'+k+'" aria-pressed="'+(String(k)===String(cur))+'">'+l+'</button>').join('')+'</div>';
const lvSeg=()=>{const w=cur()==='words';return seg('lv',[[1,'초급 · 초등'],[2,'중급 · 중학'],[3,'고급 · 고등'],[4,'명언']].concat(w?[['ess','🔥 필수 표현']]:[]),w&&st.words.ess?'ess':P.lv)};
const tabSeg=(cur,nWrong)=>seg('tab',[['learn','학습'],['quiz','퀴즈'],['review','오답 복습'+(nWrong?' '+nWrong:'')]],cur,true);
const mark=(text,word)=>{if(!word)return esc(text);const re=new RegExp('\\b('+reEsc(word)+')\\b','i');return esc(text).replace(re,'<b>$1</b>')};

/* ---------- 상태 ---------- */
const st={words:{tab:'learn',day:{1:1,2:1,3:1},cover:false,q:'',ess:false,ko:false,eq:''},verbs:{tab:'learn',f:'all',q:'',core:false,cv:'have',cq:'all',ko:false},adjs:{tab:'learn',f:'all',q:''},idioms:{tab:'learn',q:''},order:{tab:'learn',daily:false,ko:false,cat:'all'},quotes:{tab:'read'},scripts:{kind:'long',open:null,ko:false}};
let quiz=null;

/* ---------- 홈 ---------- */
function home(){
 const hl=P.lv===4?1:P.lv,t=Q[dayNo()%Q.length],w=WL[hl][dayNo()%WL[hl].length];
 const totalPlays=Object.values(P.plays).reduce((a,b)=>a+b,0),nWrong=Object.keys(P.wrong).filter(k=>wById.has(k)||vById.has(k)||aById.has(k)||iById.has(k)||/^q[wvi]:/.test(k)||cvMap.has(k)).length;
 const lvBox=[1,2,3].map(l=>{const d=doneDays(l),n=days(l);return '<a class="tile lvt'+(l==P.lv?' cur':'')+'" href="#words" data-golv="'+l+'"><b>'+LV[l]+' 단어 '+WL[l].length.toLocaleString()+'개</b><span class="mut">Day '+d+' / '+n+' 완료</span><div class="bar"><i style="width:'+(d/n*100)+'%"></i></div></a>'}).join('');
 const tiles=[['verbs','동사','현재 · 과거 · 미래 '+V.length+'개 · 주요 동사 10개 활용','v'],
  ['adjs','형용사','원급 · 비교급 · 최상급 '+A.length+'개','a'],
  ['idioms','숙어 · 구동사','일상 대화 표현 '+I.length+'개','i'],
  ['order','문장 배열','문장 '+S.length+'개 · 생활영어 '+DLY.length+'개 · 매일 30문장','o'],['quotes','명언','유명한 명언 '+Q.length+'개 · 읽기 · 배열','q'],['scripts','영화 · 드라마 대본','장편 '+SC.filter(x=>x.ch).length+'편 · 영화·드라마 장면 '+SC.filter(x=>!x.ch).length+'개','s']];
 main.innerHTML='<div class="view"><section class="hero"><div><h1>오늘도 10분, 영어 한 걸음</h1><p>필수 단어 3,000개, 일상 표현 500개, 명언 '+Q.length+'개. 하루 Day 1개씩 배우고 퀴즈로 복습하세요.</p></div>'+
 '<div class="today tk"><div class="lab">오늘의 명언</div><div class="en">'+esc(t.en)+'</div><div class="mut" style="font-size:14px">— '+esc(t.author)+'</div><div class="bk" style="font-size:14px;margin-top:6px">'+esc(t.ko)+'</div>'+
 '<div class="lab" style="margin-top:12px">오늘의 '+LV[hl]+' 단어</div><div class="en sm">'+esc(w.en)+' <span style="font-weight:400;font-size:15px">'+esc(w.ko)+'</span></div><div class="row" style="margin-top:8px">'+sayBtn(t.ex)+'</div></div></section>'+
 '<div class="stats"><div><b>'+streak()+'일</b>연속 학습</div><div><b>'+totalPlays+'회</b>퀴즈 완료</div><div><b>'+(P.days[today()]||0)+'회</b>오늘 퀴즈</div><div><b>'+nWrong+'개</b>복습할 오답</div></div>'+
 (nWrong?'<a class="tile revt" href="#review"><b>오답 집중 퀴즈 →</b><span class="mut">틀린 문제 '+nWrong+'개를 많이 틀린 순서로 복습해요</span></a>':'')+'<h2>단어 마스터 코스</h2><div class="grid g3">'+lvBox+'</div>'+
 '<h2>더 공부하기</h2><div class="grid g3">'+tiles.map(([r,n,d,p])=>{if(p==='s'){const nr=Object.keys(P.sc||{}).length;return '<a class="tile" href="#scripts"><b>'+n+'</b><span class="mut">'+d+'</span><div class="n">'+nr+' / '+SC.length+'</div><span class="mut" style="font-size:13px">읽은 대본</span><div class="bar"><i style="width:'+(nr/SC.length*100)+'%"></i></div></a>'}
  const b=Math.max(0,...Object.keys(P.best).filter(k=>k[0]===p).map(k=>P.best[k]));
  return '<a class="tile" href="#'+r+'"'+''+'><b>'+n+'</b><span class="mut">'+d+'</span><div class="n">'+(b?b+'점':'—')+'</div><span class="mut" style="font-size:13px">퀴즈 최고 점수</span><div class="bar"><i style="width:'+b+'%"></i></div></a>'}).join('')+'</div>'+
 '<p class="mut" style="font-size:13px;margin-top:20px">Day 퀴즈에서 80점 이상이면 그 Day가 완료로 표시돼요. 학습 기록은 이 기기의 브라우저에 저장돼요.</p></div>';
}

/* ---------- 공통 퀴즈 ---------- */
// q: {id, lab, prompt(html), sent, sayText, opts:[text], ans:index, ex:[lines], review:[a,b]}
function startQuiz(key,title,qs){
 if(!qs.length){$('#qbox').innerHTML='<p class="mut">문제가 없어요.</p>';return}
 qs.forEach(q=>{q.missed=false});clearTimeout(quiz&&quiz.t);
 quiz={key,title,qs,i:0,score:0,wrong:[],right:[],answered:false};drawQuiz()}
function drawQuiz(){
 const z=quiz,box=$('#qbox');if(!box)return;
 if(z.i>=z.qs.length){
  record(z.key,z.score,z.qs.length,z.wrong.map(q=>q.id),z.right.map(q=>q.id));
  const pct=Math.round(z.score/z.qs.length*100);
  box.innerHTML='<div class="done"><div class="mut">'+esc(z.title)+' 결과</div><div class="big">'+z.score+' / '+z.qs.length+'</div><div>'+(pct===100?'완벽해요! 🎉':pct>=80?'잘했어요! 👏':'틀린 문제는 오답 복습에 모아 뒀어요 💪')+'</div>'+
  (z.wrong.length?'<ul class="wrong">'+z.wrong.map(q=>'<li><b>'+esc(q.review[0])+'</b> · '+esc(q.review[1])+'</li>').join('')+'</ul>':'')+
  '<div class="row" style="justify-content:center"><button'+(z.wrong.length?'':' class="primary"')+' data-act="again">다시 풀기</button>'+(z.wrong.length?'<button class="primary" data-act="retry">틀린 문제 다시 풀기 '+z.wrong.length+'</button>':'')+(z.next?'<button data-act="nextday">다음 Day →</button>':'')+'<button data-act="tolearn">학습으로</button></div></div>';
  return}
 const q=z.qs[z.i];z.answered=false;
 box.innerHTML='<div class="qhead"><span>'+esc(z.title)+'</span><span>'+(z.i+1)+' / '+z.qs.length+' · 맞힌 문제 '+z.score+'</span></div><div class="prog"><i style="width:'+(z.i/z.qs.length*100)+'%"></i></div>'+
 '<div class="qcard">'+(q.sayText?sayBtn(q.sayText):'')+'<span class="lab">'+esc(q.lab)+'</span><p class="q'+(q.sent?' sent':'')+'">'+q.prompt+'</p></div>'+
 '<div class="opts">'+q.opts.map((o,i)=>'<button data-opt="'+i+'"><span class="mut" style="font-size:13px">'+(i+1)+'</span> '+esc(o)+'</button>').join('')+'</div><div id="qres"></div>';
}
function answer(i){
 const z=quiz,q=z.qs[z.i];if(z.answered)return;
 const btns=document.querySelectorAll('.opts button'),btn=btns[i];if(!btn||btn.disabled)return;
 if(i===q.ans){
  z.answered=true;
  if(!q.missed){z.score++;z.right.push(q)}
  btns.forEach(b=>b.disabled=true);btn.classList.add('ok');
  $('#qres').innerHTML='<div class="res ok"><h3>'+(q.missed?'맞았어요! 오답 복습에 넣어 둘게요':'정답이에요 👍')+'</h3></div>';
  clearTimeout(z.t);z.t=setTimeout(()=>{if(quiz===z){z.i++;drawQuiz()}},q.missed?1100:650);
  return}
 btn.disabled=true;btn.classList.add('no');
 if(!q.missed){q.missed=true;z.wrong.push(q);
  $('#qres').innerHTML='<div class="res"><h3>아쉬워요. 한 번 더 골라 보세요 🙂</h3></div>';$('#qres').scrollIntoView({block:'nearest',behavior:'smooth'});return}
 z.answered=true;
 btns.forEach((b,k)=>{b.disabled=true;if(k===q.ans)b.classList.add('ok')});
 $('#qres').innerHTML='<div class="res"><h3>정답: '+esc(q.opts[q.ans])+'</h3>'+q.ex.filter(Boolean).map(l=>'<p>'+esc(l)+'</p>').join('')+'<div class="row"><button class="primary" data-act="next">'+(z.i+1<z.qs.length?'다음 문제 →':'결과 보기')+'</button></div></div>';
 $('[data-act=next]').focus();
}
const uniq=a=>a.filter((x,i)=>a.indexOf(x)===i);
const optsWith=(ans,wrongs)=>{const o=shuffle([ans,...uniq(wrongs).filter(x=>x!==ans).slice(0,3)]);return{opts:o,ans:o.indexOf(ans)}};

/* ---------- 단어 ---------- */
function wordQ(w,n,pool){
 const others=pool.filter(x=>x.en!==w.en&&x.ko!==w.ko);
 const re=new RegExp('\\b'+reEsc(w.en)+'\\b','i');
 if(n%3===2&&re.test(w.ex)){
  const same=others.filter(x=>x.pos===w.pos&&!/\s/.test(x.en));const o=optsWith(w.en,pickN(same.length>=3?same:others,3).map(x=>x.en));
  return{id:'w:'+w.en,lab:'빈칸에 알맞은 단어는? · '+w.exko,sent:true,prompt:esc(w.ex).replace(re,'<span class="gap"> </span>'),...o,ex:[w.en+' ('+w.pos+') '+w.ko,w.ex],review:[w.en,w.ko]}}
 if(n%3===0){const o=optsWith(w.ko,pickN(others,6).map(x=>x.ko));
  return{id:'w:'+w.en,lab:'이 단어의 뜻은?',prompt:esc(w.en),sayText:w.en,...o,ex:[w.ex,w.exko],review:[w.en,w.ko]}}
 const o=optsWith(w.en,pickN(others,6).map(x=>x.en));
 return{id:'w:'+w.en,lab:'이 뜻에 맞는 영어 단어는?',prompt:esc(w.ko),...o,ex:[w.en+' ('+w.pos+'): '+w.ko,w.ex],review:[w.en,w.ko]};
}
function words(){
 if(st.words.ess)return essPage();
 if(P.lv===4)return quotePage('words','단어 · 명언');
 const s=st.words,lv=P.lv,d=s.day[lv],list=dayWords(lv,d),wrong=wrongOf('w:',wById,lv);
 main.innerHTML='<div class="view"><h1>단어</h1><p class="lead">사용 빈도순 필수 단어 3,000개. 한 Day에 '+UNIT+'개씩, 자주 쓰는 단어부터 나와요.</p>'+
 lvSeg()+'<div class="days" role="group" aria-label="Day 선택">'+Array.from({length:days(lv)},(_,k)=>{const n=k+1,b=P.best['w'+lv+'-'+n]||0;
  return '<button data-day="'+n+'" aria-pressed="'+(n===d)+'" class="'+(b>=80?'done':'')+'">Day '+n+(b>=80?' ✓':'')+'</button>'}).join('')+'</div>'+
 tabSeg(s.tab,wrong.length)+'<div id="body"></div></div>';
 if(s.tab==='learn'){
  $('#body').innerHTML='<div class="row" style="margin:0 0 12px;align-items:center"><input type="search" id="wq" placeholder="전체 3,000단어에서 검색 (영어/한글)" aria-label="단어 검색" value="'+esc(s.q)+'" style="flex:1 1 240px"><button data-act="cover" aria-pressed="'+s.cover+'">'+(s.cover?'뜻 모두 보이기':'뜻 가리고 외우기')+'</button></div><div id="wlist"></div>';
  const draw=()=>{const q=s.q.trim().toLowerCase();
   const l=q?W.filter(w=>w.en.toLowerCase().startsWith(q)||w.ko.includes(q)).slice(0,60):list;
   $('#wlist').innerHTML=(q?'<p class="mut" style="margin:0 0 10px">검색 결과 '+l.length+'개'+(l.length>=60?' (앞 60개)':'')+'</p>':'<p class="mut" style="margin:0 0 10px">'+LV[lv]+' Day '+d+' · '+((d-1)*UNIT+1)+'–'+((d-1)*UNIT+l.length)+'번째 단어</p>')+
   '<div class="cards'+(s.cover?' cover':'')+'">'+l.map(w=>'<div class="wc"><div class="en">'+esc(w.en)+'<span class="pos">'+esc(w.pos)+(q?' · '+LV[w.lv]:'')+'</span>'+ipaH(w.en)+'</div>'+sayBtn(w.en)+'<div class="ko" data-act="peek">'+esc(w.ko)+'</div><div class="ex tk">'+mark(w.ex,w.en)+'<br><span class="bk">'+esc(w.exko)+'</span></div></div>').join('')+'</div>'+
   (q?'':'<div class="row" style="justify-content:center;margin-top:18px"><button class="primary" data-tab="quiz">Day '+d+' 퀴즈 풀기</button></div>')};
  draw();$('#wq').addEventListener('input',e=>{s.q=e.target.value;draw()});
 }else if(s.tab==='quiz'){
  $('#body').innerHTML='<div id="qbox"></div>';
  startQuiz('w'+lv+'-'+d,LV[lv]+' Day '+d+' 퀴즈',pickN(list,10).map((w,n)=>wordQ(w,n,WL[lv])));
  if(d<days(lv))quiz.next=true;
 }else{
  $('#body').innerHTML=wrong.length?'<div id="qbox"></div>':'<p class="mut">'+LV[lv]+' 단어에 틀린 문제가 없어요. 퀴즈를 풀면 틀린 단어가 여기에 모여요.</p>';
  if(wrong.length)startQuiz('wr'+lv,LV[lv]+' 오답 복습',focus(wrong).map((w,n)=>wordQ(w,n,WL[lv])));
 }
}

/* ---------- 단어 · 필수 표현 (잉글리스트 영상 목록, 예문은 새로 씀) ---------- */
const ESS=(window.ESS||[]),EIT=ESS.flatMap(it=>{it.rel.forEach(r=>r.par=it);return[it,...it.rel]});
const ESYN=[['interrupt','cut off','distract'],['replace','reissue'],['fix','renovate'],['awkward','weird','embarrassed','creepy','confused'],['frustrated','upset','annoying','offended','terrible','gross'],['messy','gross','stained'],['relieved','comfortable'],['except','including'],['done','full','empty'],['nervous','upset']],eFam=(a,b)=>a===b||a.par===b||b.par===a||(a.par&&a.par===b.par)||ESYN.some(p=>p.includes(a.h)&&p.includes(b.h));
const EEX=EIT.flatMap(it=>it.ex.map(e=>({raw:e[0],en:e[0].replace(/[\[\]]/g,''),ko:e[1],it})));
const eById=new Map(EEX.map(x=>['e:'+x.en,x]));
const eShort=it=>it.m.replace(/^\([^)]*\)\s*/,'').split(/[;,]| \(/)[0].trim();
const exHTML=raw=>{let inb=false;return raw.split(' ').map(w=>{let o=inb?'<b>':'';for(const ch of w){if(ch==='['){inb=true;o+='<b>'}else if(ch===']'){inb=false;o+='</b>'}else o+=esc(ch)}if(inb)o+='</b>';return '<span class="wd">'+o+'</span>'}).join(' ')};
function essQ(x,n){
 const others=EIT.filter(it=>!eFam(it,x.it));
 if(n%2===0){const o=optsWith(x.it.m,pickN(others.map(it=>it.m),3));
  return{id:'e:'+x.en,lab:'굵은 표현의 뜻은?',sent:true,prompt:esc(x.raw).replace(/\[/g,'<b>').replace(/\]/g,'</b>'),sayText:x.en,...o,ex:[x.it.h+' — '+x.it.m,x.en+' · '+x.ko],review:[x.en,x.it.h+' · '+eShort(x.it)]}}
 const o=optsWith(x.it.h,pickN(others.map(it=>it.h),3));
 return{id:'e:'+x.en,lab:'빈칸에 알맞은 표현은? · '+x.ko,sent:true,prompt:esc(x.raw).replace(/\[[^\]]+\]/g,'<span class="gap"> </span>'),...o,ex:[x.en,x.it.h+' — '+x.it.m],review:[x.en,x.it.h+' · '+eShort(x.it)]};
}
const EPG=10;
function essPage(){
 const s=st.words,wrong=wrongOf('e:',eById);
 main.innerHTML='<div class="view"><h1>단어</h1><p class="lead">잉글리스트 「이 영어단어 100개부터 목숨걸고 외우세요」 영상에 나온 필수 표현 '+ESS.length+'개(함께 알아 둘 표현 '+(EIT.length-ESS.length)+'개)예요. 예문은 새로 만들었어요.</p>'+
 lvSeg()+tabSeg(s.tab,wrong.length)+'<div id="body"></div></div>';
 const body=$('#body'),exRow=x=>'<div class="uex"><div><p class="en">'+exHTML(x[0])+'</p><p class="ko">'+esc(x[1])+'</p></div>'+sayBtn(x[0].replace(/[\[\]]/g,''))+'</div>';
 if(s.tab==='learn'){
  const np=Math.ceil(ESS.length/EPG),p0=Math.min(Math.max(P.ep||0,0),np-1),
   pg='<div class="days epg" role="group" aria-label="페이지 선택">'+Array.from({length:np},(_,k)=>'<button data-ep="'+k+'" aria-pressed="'+(k===p0)+'">'+(k*EPG+1)+'–'+Math.min(k*EPG+EPG,ESS.length)+'</button>').join('')+'</div>';
  const wo=!!P.ewo,hm=!!P.ehm,ord=P.eord&&P.eord.length===ESS.length?P.eord:null,L0=ord?ord.map(i=>[ESS[i],i]):ESS.map((it,i)=>[it,i]);
  const eq=(s.eq||'').trim().toLowerCase(),hit=it=>[it,...it.rel].some(r=>r.h.toLowerCase().includes(eq)||r.m.includes(eq)||(r.n||'').includes(eq)),L=eq?L0.filter(([it])=>hit(it)):L0,qp=eq?0:p0,PG=eq?Math.max(L.length,1):EPG;
  body.innerHTML='<div class="row cvbar"><button data-act="eswo" aria-pressed="'+wo+'">'+(wo?'📖 예문 같이 보기':'📋 단어만 보기')+'</button>'+
  (wo?'<button data-act="eshm" aria-pressed="'+hm+'">'+(hm?'👀 뜻 모두 보기':'🙈 뜻 가리기')+'</button>':'<button data-act="esko" aria-pressed="'+!s.ko+'">'+(s.ko?'🙈 번역 다시 가리기':'🇰🇷 번역 모두 보기')+'</button>')+
  '<button data-act="esrnd" aria-pressed="'+!!ord+'">'+(ord?'🔀 다시 섞기':'🔀 랜덤 순서')+'</button>'+(ord?'<button data-act="esord">🔢 순서대로</button>':'')+
  '<p class="mut">'+(wo&&hm?'단어를 누르면 뜻이 보여요. 떠올려 본 뒤 눌러 확인하세요.':'단어를 길게 누르면 뜻과 발음이 나와요.')+'</p></div>'+
  '<input type="search" id="eq" placeholder="필수 표현 검색 (영어/한글)" aria-label="필수 표현 검색" value="'+esc(s.eq||'')+'" style="margin:0 0 10px">'+
  (eq?'<p class="mut" style="margin:0 0 10px">검색 결과 '+L.length+'개'+(L.length?'':' · 찾는 표현이 없어요')+'</p>':pg)+(wo?'<div class="wolist'+(hm?' hidem':'')+'">'+L.slice(qp*PG,qp*PG+PG).map(([it,k])=>'<div class="woi" data-act="wor"><span class="un">'+(k+1)+'</span><div class="wot"><b class="eh">'+esc(it.h)+'</b>'+ipaH(it.h)+'<span class="pat">'+esc(it.m)+'</span>'+
   it.rel.map(r=>'<span class="worl">＋ <b>'+esc(r.h)+'</b> '+ipaH(r.h)+' <span class="pat">'+esc(r.m)+'</span></span>').join('')+'</div>'+sayBtn(it.h.replace(/ \/ /g,', '))+'</div>').join('')+'</div>':
  '<div class="uses'+(s.ko?'':' noko')+'">'+L.slice(qp*PG,qp*PG+PG).map(([it,k])=>{return '<div class="use"><div class="uh"><span class="un">'+(k+1)+'</span><div><div class="ehrow"><b class="eh">'+esc(it.h)+'</b>'+sayBtn(it.h.replace(/ \/ /g,', '))+'</div>'+ipaH(it.h,'blk')+'<span class="pat">'+esc(it.m)+'</span><span class="enote">'+esc(it.n)+'</span></div></div>'+
   it.ex.map(exRow).join('')+
   it.rel.map(r=>'<div class="erel"><div class="erh">＋ <b>'+esc(r.h)+'</b> '+ipaH(r.h)+' '+sayBtn(r.h.replace(/ \/ /g,', '))+' · '+esc(r.m)+'<span class="enote">'+esc(r.n)+'</span></div>'+r.ex.map(exRow).join('')+'</div>').join('')+'</div>'}).join('')+'</div>')+
  (eq?'':'<div class="row epnav"><button data-ep="'+(p0-1)+'"'+(p0>0?'':' disabled')+'>◀ 이전 10개</button><span class="mut">'+(p0+1)+' / '+np+'</span><button data-ep="'+(p0+1)+'"'+(p0<np-1?'':' disabled')+'>다음 10개 ▶</button></div>')+
  '<div class="row" style="justify-content:center;margin-top:18px"><button class="primary" data-tab="quiz">필수 표현 퀴즈 풀기</button></div>';
 const ei=$('#eq');if(ei){if(st.words._ef){ei.focus();ei.setSelectionRange(ei.value.length,ei.value.length);st.words._ef=0}ei.addEventListener('input',e=>{s.eq=e.target.value;st.words._ef=1;const y=window.scrollY;essPage();window.scrollTo(0,y)})}
 }else if(s.tab==='quiz'){
  body.innerHTML='<div id="qbox"></div>';
  startQuiz('ess','필수 표현 퀴즈',pickN(EEX,10).map((x,n)=>essQ(x,n)));
 }else{
  body.innerHTML=wrong.length?'<div id="qbox"></div>':'<p class="mut">필수 표현에 틀린 문제가 없어요. 퀴즈를 풀면 틀린 문제가 여기에 모여요.</p>';
  if(wrong.length)startQuiz('esr','필수 표현 오답 복습',focus(wrong).map((x,n)=>essQ(x,n)));
 }
}

/* ---------- 동사 ---------- */
function findForm(v,text){ // 예문 안의 동사 형태 찾기
 text=text||v.ex;if(!text)return null;
 const forms=uniq([v.base,sForm(v.base),...v.past.split('/'),...v.pp.split('/'),ing(v.base),v.base.replace(/e$/,'')+'ing']);
 const toks=text.match(/[A-Za-z']+/g)||[];
 for(const t of toks){const f=forms.find(x=>x.toLowerCase()===t.toLowerCase());if(f)return t}
 return null;
}
function verbQ(v,n,pool){
 const kind=n%3;
 const tok=kind===0?findForm(v):null;
 const review=[v.base+' → '+v.past+' → '+v.pp,v.ko];
 if(tok){
  const re=new RegExp('\\b'+reEsc(tok)+'\\b');
  const o=optsWith(tok,shuffle(uniq([v.base,sForm(v.base),v.past.split('/')[0],v.pp.split('/')[0],ing(v.base),'will '+v.base]).filter(x=>x.toLowerCase()!==tok.toLowerCase())));
  return{id:'v:'+v.base,lab:'빈칸에 알맞은 형태는? ('+v.base+': '+v.ko+') · '+v.exko,sent:true,prompt:esc(v.ex).replace(re,'<span class="gap"> </span>'),...o,ex:[v.ex,v.base+' → '+v.past+' → '+v.pp],review}}
 if(kind!==2||v.irr){
  const ans=v.past+' – '+v.pp,g=regGuess(v.base);
  const wr=[g+' – '+g,v.past+' – '+v.past,v.pp+' – '+v.past,v.base+' – '+v.pp,v.past+' – '+g,v.base+' – '+v.base];
  const o=optsWith(ans,shuffle(wr));
  return{id:'v:'+v.base,lab:'과거 – 과거분사 형태는?',prompt:esc(v.base)+' <span style="font-size:.55em;font-weight:500">('+esc(v.ko)+')</span>',sayText:v.base,...o,ex:[v.base+' → '+v.past+' → '+v.pp+(v.irr?' (불규칙)':' (규칙: -ed)'),v.ex],review}}
 const o=optsWith(v.ko,pickN(pool.filter(x=>x.ko!==v.ko),6).map(x=>x.ko));
 return{id:'v:'+v.base,lab:'이 동사의 뜻은?',prompt:esc(v.base),sayText:v.base,...o,ex:[v.base+' → '+v.past+' → '+v.pp+': '+v.ko,v.ex],review};
}
const vlvSeg=()=>seg('vlv',[[1,'초급 · 초등'],[2,'중급 · 중학'],[3,'고급 · 고등'],['core','⭐ 주요 동사']],st.verbs.core?'core':(P.lv===4?1:P.lv));
function verbs(){
 if(st.verbs.core)return coreVerbs();
 if(!['learn','quiz','review'].includes(st.verbs.tab))st.verbs.tab='learn';
 const s=st.verbs,lv=P.lv===4?1:P.lv,lvl=V.filter(v=>v.lv===lv),wrong=wrongOf('v:',vById,lv);
 const list=lvl.filter(v=>s.f==='all'||(s.f==='irr')===v.irr);
 main.innerHTML='<div class="view"><h1>동사</h1><p class="lead">핵심 동사 '+V.length+'개의 현재 · 과거 · 과거분사 · 미래 · 뜻. 동사를 누르면 시제별 예문이 나와요.</p>'+
 vlvSeg()+tabSeg(s.tab,wrong.length)+'<div id="body"></div></div>';
 if(s.tab==='learn'){
  $('#body').innerHTML=seg('f',[['all','전체 '+lvl.length],['irr','불규칙 '+lvl.filter(v=>v.irr).length],['reg','규칙 '+lvl.filter(v=>!v.irr).length]],s.f,true)+
  '<div class="row cvbar"><button data-act="vrnd" aria-pressed="'+!!P.vseed+'">'+(P.vseed?'🔀 다시 섞기':'🔀 랜덤 순서')+'</button>'+(P.vseed?'<button data-act="vord">🔢 순서대로</button>':'')+'<p class="mut">동사를 누르면 시제별 예문이 나와요.</p></div>'+
  '<input type="search" id="vq" placeholder="전체 동사에서 검색 (영어/한글)" aria-label="동사 검색" value="'+esc(s.q)+'" style="margin-bottom:10px"><div id="vlist"></div>'+
  '<p class="mut" style="font-size:13px">초록색 과거형은 불규칙 동사예요. 미래는 모든 동사가 will + 원형이에요.</p>';
  const draw=()=>{const q=s.q.trim().toLowerCase();const l=q?V.filter(v=>v.base.startsWith(q)||v.past.startsWith(q)||v.ko.includes(q)):P.vseed?seeded(list,P.vseed):list;
   $('#vlist').innerHTML='<table class="vt"><thead><tr><th>현재(원형)</th><th>과거</th><th>과거분사</th><th>미래</th><th>뜻</th></tr></thead><tbody>'+
   l.map(v=>'<tr class="main-row'+(v.irr?' irr':'')+'" data-v="'+esc(v.base)+'"><td class="e">'+esc(v.base)+ipaH(v.base,'blk sm')+'</td><td class="e p">'+esc(v.past).replace(/\//g,'/<wbr>')+'</td><td class="e">'+esc(v.pp).replace(/\//g,'/<wbr>')+'</td><td class="e fu"><span class="wl">will</span> '+esc(v.base)+'</td><td class="ko">'+esc(v.ko)+'</td></tr>').join('')+'</tbody></table>'+(l.length?'':'<p class="mut">찾는 동사가 없어요.</p>')};
  draw();$('#vq').addEventListener('input',e=>{s.q=e.target.value;draw()});
 }else if(s.tab==='quiz'){
  $('#body').innerHTML=seg('f',[['all','전체'],['irr','불규칙만'],['reg','규칙만']],s.f,true)+'<div id="qbox"></div>';
  startQuiz('v'+lv+s.f,LV[lv]+' 동사 퀴즈',pickN(list,10).map((v,n)=>verbQ(v,n,lvl)));
 }else{
  $('#body').innerHTML=wrong.length?'<div id="qbox"></div>':'<p class="mut">'+LV[lv]+' 동사에 틀린 문제가 없어요.</p>';
  if(wrong.length)startQuiz('vr'+lv,LV[lv]+' 동사 오답 복습',focus(wrong).map((v,n)=>verbQ(v,n,lvl)));
 }
}
function verbRow(tr){
 const next=tr.nextElementSibling;
 if(next&&next.classList.contains('exrow')){next.remove();tr.classList.remove('open');return}
 const v=V.find(x=>x.base===tr.dataset.v);tr.classList.add('open');
 const pr=v.base==='be'?'am / is / are':v.base+' / '+sForm(v.base);
 tr.insertAdjacentHTML('afterend','<tr class="exrow open"><td colspan="5"><div class="exs">'+
  '<div class="fgrid">'+formCell('현재',v.base)+(v.base==='be'?'':formCell('3인칭 단수',sForm(v.base),false))+v.past.split('/').map(x=>formCell('과거',x)).join('')+v.pp.split('/').map(x=>formCell('과거분사',x)).join('')+formCell('진행 (~ing)',ing(v.base),false)+'</div>'+
  '<div class="fsub">'+(v.base==='be'?'현재 <b>am / is / are</b> · ':'')+'미래 <b>will '+esc(v.base)+'</b> · 완료 <b>have '+esc(v.pp)+'</b> · 진행 <b>be '+esc(ing(v.base))+'</b></div>'+
  '</div>'+(v.exs.length?'<div class="vexs">'+v.exs.map(([t,e,k])=>'<div class="uex"><div><span class="vtag">'+esc(t)+'</span><p class="en">'+mark(e,findForm(v,e))+'</p><p class="ko">'+esc(k)+'</p></div>'+sayBtn(e)+'</div>').join('')+'</div>':'')+'</td></tr>');
}

/* ---------- 형용사 ---------- */
const ACMP=a=>a.kind!=='none';
const aForms=a=>ACMP(a)?a.comp+' – '+a.sup:'비교급 없음';
const aForm=(a,t)=>({'원급':a.en,'비교급':a.comp,'최상급':a.sup}[t]||a.en);
function adjQ(a,n,pool){
 const review=[a.en+(ACMP(a)?' → '+a.comp+' → '+a.sup:''),a.ko],kind=ACMP(a)?n%3:2;
 const e0=/e$/.test(a.en)?a.en.slice(0,-1):a.en,naive=[e0+'er',e0+'est','more '+a.en,'most '+a.en,a.comp&&!a.comp.startsWith('more ')?'more '+a.comp:''].filter(Boolean);
 if(kind===0){
  const cand=a.exs.filter(x=>x[0]!=='원급');
  const x=cand[n%Math.max(1,cand.length)];
  if(x){const f=aForm(a,x[0]),m=x[1].match(new RegExp('\\b'+reEsc(f)+'\\b','i'));
   if(m){const tok=m[0];
    const o=optsWith(tok,shuffle(uniq([a.en,a.comp,a.sup,...naive]).filter(y=>y&&y.toLowerCase()!==tok.toLowerCase())));
    return{id:'a:'+a.en,lab:'빈칸에 알맞은 형태는? ('+a.en+': '+a.ko+') · '+x[2],sent:true,prompt:esc(x[1]).replace(new RegExp('\\b'+reEsc(tok)+'\\b'),'<span class="gap"> </span>'),...o,ex:[x[1],review[0]],review}}}
 }
 if(kind!==2){
  const ans=a.comp+' – '+a.sup,e=a.en;
  const wr=[e+'er – '+e+'est','more '+e+' – most '+e,(/y$/.test(e)?e.slice(0,-1)+'ier – '+e.slice(0,-1)+'iest':/e$/.test(e)?e+'r – '+e+'st':e+e.slice(-1)+'er – '+e+e.slice(-1)+'est'),'more '+a.comp.replace(/^more /,'')+' – most '+a.sup.replace(/^most /,''),a.sup+' – '+a.comp];
  const o=optsWith(ans,shuffle(wr));
  return{id:'a:'+a.en,lab:'비교급 – 최상급 형태는?',prompt:esc(a.en)+' <span style="font-size:.55em;font-weight:500">('+esc(a.ko)+')</span>',sayText:a.en,...o,ex:[review[0]+({irr:' (불규칙)',er:' (-er · -est)',more:' (more · most)'}[a.kind]||''),a.ex],review}}
 const o=optsWith(a.ko,pickN(pool.filter(x=>x.ko!==a.ko),6).map(x=>x.ko));
 return{id:'a:'+a.en,lab:'이 형용사의 뜻은?',prompt:esc(a.en),sayText:a.en,...o,ex:[review[0]+': '+a.ko,a.ex],review};
}
function adjs(){
 if(!['learn','quiz','review'].includes(st.adjs.tab))st.adjs.tab='learn';
 const s=st.adjs,lv=P.lv===4?1:P.lv,lvl=A.filter(a=>a.lv===lv),wrong=wrongOf('a:',aById,lv);
 const fk={all:()=>true,er:a=>a.kind==='er'||a.kind==='irr',more:a=>a.kind==='more',none:a=>a.kind==='none'};
 if(!fk[s.f])s.f='all';
 const list=lvl.filter(fk[s.f]);
 main.innerHTML='<div class="view"><h1>형용사</h1><p class="lead">핵심 형용사 '+A.length+'개의 원급 · 비교급 · 최상급 · 뜻. 형용사를 누르면 예문이 나와요.</p>'+
 seg('lv',[[1,'초급 · 초등'],[2,'중급 · 중학'],[3,'고급 · 고등']],lv)+tabSeg(s.tab,wrong.length)+'<div id="body"></div></div>';
 if(s.tab==='learn'){
  $('#body').innerHTML=seg('f',[['all','전체 '+lvl.length],['er','-er · -est '+lvl.filter(fk.er).length],['more','more · most '+lvl.filter(fk.more).length],['none','비교 없음 '+lvl.filter(fk.none).length]],s.f,true)+
  '<div class="row cvbar"><button data-act="arnd" aria-pressed="'+!!P.aseed+'">'+(P.aseed?'🔀 다시 섞기':'🔀 랜덤 순서')+'</button>'+(P.aseed?'<button data-act="aord">🔢 순서대로</button>':'')+'<p class="mut">형용사를 누르면 원급 · 비교급 · 최상급 예문이 나와요.</p></div>'+
  '<input type="search" id="aq" placeholder="전체 형용사에서 검색 (영어/한글)" aria-label="형용사 검색" value="'+esc(s.q)+'" style="margin-bottom:10px"><div id="alist"></div>'+
  '<p class="mut" style="font-size:13px">초록색 비교급은 불규칙 형용사예요. 긴 형용사는 more · most를 앞에 붙여요. — 표시는 비교하지 않는 형용사예요.</p>';
  const draw=()=>{const q=s.q.trim().toLowerCase();const l=q?A.filter(a=>a.en.startsWith(q)||a.comp.split(' ').pop().startsWith(q)||a.ko.includes(q)):P.aseed?seeded(list,P.aseed):list;
   const c=x=>x?esc(x).replace(/^(more|most) /,'<span class="wl">$1</span> '):'<span class="mut">—</span>';
   $('#alist').innerHTML='<table class="vt at"><thead><tr><th>원급</th><th>비교급</th><th>최상급</th><th>뜻</th></tr></thead><tbody>'+
   l.map(a=>'<tr class="main-row'+(a.kind==='irr'?' irr':'')+'" data-a="'+esc(a.en)+'"><td class="e">'+esc(a.en)+ipaH(a.en,'blk sm')+'</td><td class="e p fu">'+c(a.comp)+'</td><td class="e fu">'+c(a.sup)+'</td><td class="ko">'+esc(a.ko)+'</td></tr>').join('')+'</tbody></table>'+(l.length?'':'<p class="mut">찾는 형용사가 없어요.</p>')};
  draw();$('#aq').addEventListener('input',e=>{s.q=e.target.value;draw()});
 }else if(s.tab==='quiz'){
  $('#body').innerHTML=seg('f',[['all','전체'],['er','-er · -est'],['more','more · most'],['none','비교 없음']],s.f,true)+'<div id="qbox"></div>';
  startQuiz('a'+lv+s.f,LV[lv]+' 형용사 퀴즈',pickN(list,10).map((a,n)=>adjQ(a,n,lvl)));
 }else{
  $('#body').innerHTML=wrong.length?'<div id="qbox"></div>':'<p class="mut">'+LV[lv]+' 형용사에 틀린 문제가 없어요.</p>';
  if(wrong.length)startQuiz('ar'+lv,LV[lv]+' 형용사 오답 복습',focus(wrong).map((a,n)=>adjQ(a,n,lvl)));
 }
}
function adjRow(tr){
 const next=tr.nextElementSibling;
 if(next&&next.classList.contains('exrow')){next.remove();tr.classList.remove('open');return}
 const a=A.find(x=>x.en===tr.dataset.a);tr.classList.add('open');
 const fl=ACMP(a)?'<div class="fgrid">'+formCell('원급',a.en)+formCell('비교급',a.comp)+formCell('최상급',a.sup)+'</div><div class="fsub">최상급은 보통 <b>the '+esc(a.sup)+'</b>로 써요 · '+({irr:'불규칙 변화',er:'짧은 형용사: -er · -est',more:'긴 형용사: more · most'}[a.kind])+' · 비교 <b>'+esc(a.comp)+' than ~</b></div>':'<div class="fgrid">'+formCell('원급',a.en)+'</div><div class="fsub">뜻 자체로 비교하지 않는 형용사예요</div>';
 tr.insertAdjacentHTML('afterend','<tr class="exrow open"><td colspan="4"><div class="exs">'+fl+'</div>'+
  (a.exs.length?'<div class="vexs">'+a.exs.map(([t,e,k])=>'<div class="uex"><div><span class="vtag">'+esc(t)+'</span><p class="en">'+mark(e,aForm(a,t))+'</p><p class="ko">'+esc(k)+'</p></div>'+sayBtn(e)+'</div>').join('')+'</div>':'')+'</td></tr>');
}

/* ---------- 주요 동사 (have · get · make · take · do · let · give · work · keep · go) ---------- */
const CV=window.CORE||[];
const CEX=[];CV.forEach(v=>v.uses.forEach((u,ui)=>u.ex.forEach(e=>CEX.push({v,u,ui,raw:e[0],en:e[0].replace(/[\[\]]/g,''),ko:e[1],alt:(e[2]||'').split(',').map(x=>x.trim()).filter(Boolean),form:e[0].match(/\[([^\]]+)\]/)[1]}))));
const cexBy=new Map(CEX.map(x=>[x.en,x]));
const cvMap={get:k=>cexBy.get(k.slice(3)),has:k=>/^c[bm]:/.test(k)&&cexBy.has(k.slice(3))};
// 빈칸 형태가 원형·3인칭·과거·과거분사·-ing 중 무엇인지 (had/made 처럼 과거와 과거분사가 같으면 앞 단어로 판단)
function formIdx(x){
 const f=x.form.toLowerCase(),fs=x.v.forms.map(w=>w.toLowerCase()),prev=(x.raw.split('[')[0].trim().split(' ').pop()||'').toLowerCase();
 const perf=/^(have|has|had)$|'ve$|'d$/.test(prev);
 if(fs[0]===f&&fs[2]===f)return perf?3:0; // let: 원형으로 (had let → 과거분사)
 if(fs[2]===f&&fs[3]===f)return perf?3:2;
 const i=fs.indexOf(f);return i<0?0:i;
}
const capIf=(src,w)=>/^[A-Z]/.test(src)?w[0].toUpperCase()+w.slice(1):w;
const markCore=x=>esc(x.raw).replace(/\[([^\]]+)\]/,'<b>$1</b>');
function coreBlankQ(x){
 const i=formIdx(x);
 const others=uniq(CV.filter(v=>v!==x.v&&!x.alt.includes(v.v)).map(v=>capIf(x.form,v.forms[i]))).filter(w=>w.toLowerCase()!==x.form.toLowerCase());
 const o=optsWith(x.form,pickN(others,3));
 return{id:'cb:'+x.en,lab:'빈칸에 알맞은 동사는? · '+x.ko,sent:true,prompt:esc(x.raw).replace(/\[[^\]]+\]/,'<span class="gap"> </span>'),...o,
  ex:[x.en,x.v.v+' — '+x.u.m+' ('+x.u.p+')'],review:[x.en,x.v.v+' · '+x.u.m]};
}
function coreMeanQ(x){
 const o=optsWith(x.u.m,pickN(x.v.uses.filter(u=>u!==x.u).map(u=>u.m),3));
 return{id:'cm:'+x.en,lab:'굵은 '+x.v.v+'의 쓰임은? · '+x.ko,sent:true,prompt:markCore(x),sayText:x.en,...o,
  ex:[x.v.v+' — '+x.u.m+' ('+x.u.p+')',x.en],review:[x.en,x.v.v+' · '+x.u.m]};
}
const coreQ=(x,n)=>n%2?coreMeanQ(x):coreBlankQ(x);
function corePool(){const s=st.verbs;return s.cq==='all'?CEX:CEX.filter(x=>x.v.v===s.cq)}
function coreVerbs(){
 const s=st.verbs,wrong=Object.keys(P.wrong).sort((a,b)=>P.wrong[b]-P.wrong[a]).filter(cvMap.has);
 if(!['learn','quiz','order','review'].includes(s.tab))s.tab='learn';
 main.innerHTML='<div class="view"><h1>동사</h1><p class="lead">가장 많이 쓰는 동사 10개의 여러 가지 쓰임을 동사마다 예문 100개로 배우고, 빈칸·쓰임 퀴즈와 문장 배열로 직접 적용해 봐요.</p>'+
  vlvSeg()+seg('tab',[['learn','활용 학습'],['quiz','빈칸 · 쓰임 퀴즈'],['order','문장 배열'],['review','오답 복습'+(wrong.length?' '+wrong.length:'')]],s.tab,true)+'<div id="body"></div></div>';
 const body=$('#body');
 if(s.tab==='learn'){
  const v=CV.find(x=>x.v===s.cv)||CV[0];
  body.innerHTML='<div class="cvs">'+CV.map(x=>'<button data-cv="'+x.v+'" aria-pressed="'+(x===v)+'">'+x.v+'</button>').join('')+'</div>'+
  '<div class="cvhead"><div><b>'+esc(v.v)+'</b><span>'+v.forms.map(esc).join(' · ')+'</span></div><p>'+esc(v.ko)+'</p><p class="cvn">쓰임 '+v.uses.length+'가지 · 예문 '+v.uses.reduce((a,u)=>a+u.ex.length,0)+'개</p></div>'+
  '<div class="row cvbar"><button data-act="cvko" aria-pressed="'+!s.ko+'">'+(s.ko?'🙈 번역 다시 가리기':'🇰🇷 번역 모두 보기')+'</button><p class="mut">예문의 단어를 길게 누르면 뜻과 발음이 나와요.</p></div>'+
  '<div class="uses'+(s.ko?'':' noko')+'">'+v.uses.map((u,k)=>'<div class="use"><div class="uh"><span class="un">'+(k+1)+'</span><div><b>'+esc(u.m)+'</b><span class="pat">'+esc(u.p)+'</span></div></div>'+
   u.ex.map((e,j)=>{const x=cexBy.get(e[0].replace(/[\[\]]/g,''));return '<div class="uex'+(j>=3?' more':'')+'"><div><p class="en">'+x.raw.split(' ').map(w=>'<span class="wd">'+esc(w).replace(/\[([^\]]+)\]/,'<b>$1</b>')+'</span>').join(' ')+'</p><p class="ko">'+esc(x.ko)+'</p></div>'+sayBtn(x.en)+'</div>'}).join('')+(u.ex.length>3?'<button class="umore" data-act="usemore">예문 '+(u.ex.length-3)+'개 더 보기 ▾</button>':'')+'</div>').join('')+'</div>'+
  '<div class="row" style="margin-top:16px"><button class="primary" data-act="cvquiz">'+esc(v.v)+' 퀴즈 10문제</button><button data-act="cvorder">'+esc(v.v)+' 문장 배열</button>'+
  (CV.indexOf(v)+1<CV.length?'<button data-cv="'+CV[CV.indexOf(v)+1].v+'">다음 동사 '+CV[CV.indexOf(v)+1].v+' →</button>':'')+'</div>';
  return;
 }
 const scope=seg('cq',[['all','10개 섞기']].concat(CV.map(x=>[x.v,x.v])),s.cq,true);
 if(s.tab==='quiz'){
  body.innerHTML='<div class="cvs sm">'+scope+'</div><div id="qbox"></div>';
  startQuiz('c'+s.cq,(s.cq==='all'?'주요 동사':s.cq)+' 퀴즈',pickN(corePool(),10).map(coreQ));
 }else if(s.tab==='order'){
  body.innerHTML='<div class="cvs sm">'+scope+'</div><div id="obody"></div>';
  ord={list:pickN(corePool(),10).map(x=>({en:x.en,ko:x.ko})),i:0,mode:'quiz',score:0,wrong:[],lv:'core',box:'#obody'};
  drawOrder();
 }else{
  body.innerHTML=wrong.length?'<div id="qbox"></div>':'<p class="mut">주요 동사 퀴즈에서 틀린 문제가 없어요.</p>';
  if(wrong.length)startQuiz('cr','주요 동사 오답 복습',focus(wrong).map(k=>(k[1]==='m'?coreMeanQ:coreBlankQ)(cvMap.get(k))));
 }
}

/* ---------- 숙어 ---------- */
function idiomQ(x,n,pool){
 const others=pool.filter(y=>y.en!==x.en&&y.ko!==x.ko);
 if(n%3===1&&x.blank){
  const re=new RegExp('\\b'+reEsc(x.blank)+'\\b','i');
  const blanks=uniq(pool.map(y=>y.blank.toLowerCase()).filter(Boolean));
  const o=optsWith(x.blank.toLowerCase(),pickN(blanks,6,w=>w===x.blank.toLowerCase()));
  return{id:'i:'+x.en,lab:'빈칸에 들어갈 단어는? · '+x.exko,sent:true,prompt:esc(x.ex).replace(re,'<span class="gap"> </span>'),...o,ex:[x.en+': '+x.ko,x.ex],review:[x.en,x.ko]}}
 if(n%3===2){const o=optsWith(x.en,pickN(others,6).map(y=>y.en));
  return{id:'i:'+x.en,lab:'이 뜻의 영어 표현은?',prompt:esc(x.ko),...o,ex:[x.en+': '+x.ko,x.ex],review:[x.en,x.ko]}}
 const o=optsWith(x.ko,pickN(others,6).map(y=>y.ko));
 return{id:'i:'+x.en,lab:'이 표현의 뜻은?',prompt:esc(x.en),sayText:x.en,...o,ex:[x.ex,x.exko],review:[x.en,x.ko]};
}
function idioms(){
 if(P.lv===4)return quotePage('idioms','숙어 · 명언');
 const s=st.idioms,lv=P.lv,list=I.filter(x=>x.lv===lv),wrong=wrongOf('i:',iById,lv);
 main.innerHTML='<div class="view"><h1>숙어 · 구동사</h1><p class="lead">원어민이 일상 대화에서 자주 쓰는 구동사와 관용구 '+I.length+'개.</p>'+
 lvSeg()+tabSeg(s.tab,wrong.length)+'<div id="body"></div></div>';
 if(s.tab==='learn'){
  $('#body').innerHTML='<input type="search" id="iq" placeholder="전체 표현에서 검색 (영어/한글)" aria-label="숙어 검색" value="'+esc(s.q)+'"><div id="ilist" style="margin-top:12px"></div>';
  const draw=()=>{const q=s.q.trim().toLowerCase();const l=q?I.filter(x=>x.en.toLowerCase().includes(q)||x.ko.includes(q)):list;
   $('#ilist').innerHTML='<p class="mut" style="margin:0 0 10px">'+(q?'검색 결과 '+l.length+'개':LV[lv]+' 표현 '+l.length+'개')+'</p><div class="cards">'+
   l.map(x=>'<div class="wc"><div class="en">'+esc(x.en)+(q?'<span class="pos">'+LV[x.lv]+'</span>':'')+ipaH(x.en)+'</div>'+sayBtn(x.ex)+'<div class="ko">'+esc(x.ko)+'</div><div class="ex tk">'+esc(x.ex)+'<br><span class="bk">'+esc(x.exko)+'</span></div></div>').join('')+'</div>'+(l.length?'':'<p class="mut">찾는 표현이 없어요.</p>')};
  draw();$('#iq').addEventListener('input',e=>{s.q=e.target.value;draw()});
 }else if(s.tab==='quiz'){
  $('#body').innerHTML='<div id="qbox"></div>';
  startQuiz('i'+lv,LV[lv]+' 숙어 퀴즈',pickN(list,10).map((x,n)=>idiomQ(x,n,list)));
 }else{
  $('#body').innerHTML=wrong.length?'<div id="qbox"></div>':'<p class="mut">'+LV[lv]+' 표현에 틀린 문제가 없어요.</p>';
  if(wrong.length)startQuiz('ir'+lv,LV[lv]+' 숙어 오답 복습',focus(wrong).map((x,n)=>idiomQ(x,n,list)));
 }
}

/* ---------- 명언 ---------- */
const QSET=50;
const Q=(window.QUOTES||[]).map(r=>({en:r[0],author:r[1],ko:r[2],lv:4,id:akey(r[0])}));
const qById={qw:new Map(Q.map(q=>['qw:'+q.id,q])),qv:new Map(Q.map(q=>['qv:'+q.id,q])),qi:new Map(Q.map(q=>['qi:'+q.id,q]))};
const AUX=new Set('be am is are was were been being have has had having do does did will would can could may might must shall should'.split(' '));
const STOP=new Set("the a an and or but if of to in on at for with from by as is are was were be been it its it's this that these those there their they them you your yours we our us he she his her him i me my mine not no so than then too very just only all any every each what which who whom whose when where why how one ones".split(' '));
const PREPS=['in','on','at','to','for','of','with','from','by','about','into','up','out','over','through','like','without','before','after','under','behind','against'];
const VF=new Map(); // 동사 형태 → {v, type}
V.forEach(v=>{const add=(f,t)=>{f=f.toLowerCase();if(!VF.has(f))VF.set(f,{v,type:t})};add(v.base,'base');add(sForm(v.base),'s');v.past.split('/').forEach(f=>add(f,'past'));v.pp.split('/').forEach(f=>add(f,'pp'));add(ing(v.base),'ing')});
const formOf=(v,t)=>t==='base'?v.base:t==='s'?sForm(v.base):t==='past'?v.past.split('/')[0]:t==='pp'?v.pp.split('/')[0]:ing(v.base);
const matchCase=(src,w)=>/^[A-Z]/.test(src)?w.charAt(0).toUpperCase()+w.slice(1):w;
const qToks=q=>q.en.match(/[A-Za-z][A-Za-z']*/g)||[];
const once=q=>{const c={};qToks(q).forEach(t=>{t=t.toLowerCase();c[t]=(c[t]||0)+1});return t=>c[t.toLowerCase()]===1}; // 문장에 한 번만 나오는 단어만 빈칸으로
const qVerbs=q=>qToks(q).filter(t=>{const f=VF.get(t.toLowerCase());return f&&!AUX.has(f.v.base)&&!STOP.has(t.toLowerCase())&&f.v.base.length>2});
const gapIn=(q,tok)=>esc(q.en).replace(new RegExp('\\b'+reEsc(esc(tok))+'\\b'),'<span class="gap"> </span>');
const quoteHTML=(q,inner)=>'<div class="qt tk"><p class="en">'+(inner||esc(q.en))+'</p><p class="au">— '+esc(q.author)+'</p><p class="ko bk">'+esc(q.ko)+'</p>'+sayBtn(q.en)+'</div>';
const qPrompt=(q,tok)=>gapIn(q,tok)+'<span class="qau">— '+esc(q.author)+'</span>';
function quoteWordQ(q){
 const one=once(q),cand=qToks(q).filter(t=>one(t)&&t.length>=4&&!STOP.has(t.toLowerCase())&&!AUX.has(t.toLowerCase()));
 const known=cand.filter(t=>wById.has('w:'+t.toLowerCase()));
 const tok=(known.length?pickN(known,1):pickN(cand.length?cand:qToks(q),1))[0];
 const w=wById.get('w:'+tok.toLowerCase());
 const inQ=new Set(qToks(q).map(t=>t.toLowerCase()));
 let pool=w?W.filter(x=>x.pos===w.pos&&!/\s/.test(x.en)&&x.en.length>=3&&!inQ.has(x.en.toLowerCase())).map(x=>x.en):[];
 if(pool.length<3)pool=Q.flatMap(qToks).filter(t=>t.length>=4&&!STOP.has(t.toLowerCase())&&!inQ.has(t.toLowerCase()));
 const o=optsWith(tok,pickN(uniq(pool.map(x=>matchCase(tok,x.toLowerCase()))),6));
 return{id:'qw:'+q.id,lab:'빈칸에 들어갈 단어는? · '+q.ko,sent:true,prompt:qPrompt(q,tok),sayText:q.en,...o,ex:[q.en+' — '+q.author,w?tok+': '+w.ko:''],review:[q.en,q.ko]};
}
function quoteVerbQ(q){
 const one=once(q),vs=qVerbs(q).filter(one);if(!vs.length)return quoteWordQ(q);
 const tok=pickN(vs,1)[0],f=VF.get(tok.toLowerCase());
 const others=pickN(V.filter(v=>v.base!==f.v.base&&!AUX.has(v.base)&&v.base.length>2),12).map(v=>matchCase(tok,formOf(v,f.type)));
 const o=optsWith(tok,others.filter(x=>x.toLowerCase()!==tok.toLowerCase()));
 const tn={base:'원형',s:'3인칭 단수',past:'과거',pp:'과거분사',ing:'-ing'}[f.type];
 return{id:'qv:'+q.id,lab:'빈칸에 알맞은 동사는? · '+q.ko,sent:true,prompt:qPrompt(q,tok),sayText:q.en,...o,ex:[q.en+' — '+q.author,tok+' ← '+f.v.base+' ('+f.v.ko+') · '+tn],review:[q.en,q.ko]};
}
function quoteExprQ(q,n){
 const one=once(q),ps=qToks(q).filter(t=>one(t)&&PREPS.includes(t.toLowerCase()));
 if(n%2===0&&ps.length){
  const tok=pickN(ps,1)[0];
  const o=optsWith(tok,pickN(PREPS.filter(p=>p!==tok.toLowerCase()),6).map(p=>matchCase(tok,p)));
  return{id:'qi:'+q.id,lab:'빈칸에 알맞은 표현은? · '+q.ko,sent:true,prompt:qPrompt(q,tok),sayText:q.en,...o,ex:[q.en+' — '+q.author],review:[q.en,q.ko]}}
 const o=optsWith(q.en,pickN(Q.filter(x=>x!==q),6).map(x=>x.en));
 return{id:'qi:'+q.id,lab:'이 뜻에 맞는 명언은?',prompt:esc(q.ko),...o,ex:[q.en+' — '+q.author],review:[q.en,q.ko]};
}
const QKIND={words:['qw',quoteWordQ,'명언 빈칸 단어'],verbs:['qv',quoteVerbQ,'명언 속 동사'],idioms:['qi',quoteExprQ,'명언 표현']};
function quotePage(page,title){
 const s=st[page],[pre,mk,qt]=QKIND[page],wrong=wrongOf(pre+':',qById[pre],4);
 if(!s.qset)s.qset=1;const sets=Math.ceil(Q.length/QSET),d=Math.min(s.qset,sets),list=Q.slice((d-1)*QSET,d*QSET);
 const lead={words:'유명한 명언 '+Q.length+'개. 퀴즈에서는 명언의 빈칸에 들어갈 단어를 골라요.',verbs:'명언 속 동사를 찾아보세요. 퀴즈에서는 빈칸에 알맞은 동사를 골라요.',idioms:'명언 속 표현을 익혀요. 퀴즈에서는 알맞은 전치사·표현이나 뜻에 맞는 명언을 골라요.'}[page];
 main.innerHTML='<div class="view"><h1>'+title+'</h1><p class="lead">'+lead+'</p>'+lvSeg()+
 '<div class="days" role="group" aria-label="세트 선택">'+Array.from({length:sets},(_,k)=>{const n=k+1,b=P.best[pre+'-'+n]||0;return '<button data-qset="'+n+'" aria-pressed="'+(n===d)+'" class="'+(b>=80?'done':'')+'">'+((k*QSET)+1)+'–'+Math.min((k+1)*QSET,Q.length)+(b>=80?' ✓':'')+'</button>'}).join('')+'</div>'+
 tabSeg(s.tab,wrong.length)+'<div id="body"></div></div>';
 if(s.tab==='learn'){
  $('#body').innerHTML='<input type="search" id="qq" placeholder="명언 검색 (영어/한글/인물)" aria-label="명언 검색" value="'+esc(s.qq||'')+'"><div id="qlist" style="margin-top:12px"></div>';
  const draw=()=>{const q=(s.qq||'').trim().toLowerCase();const l=q?Q.filter(x=>x.en.toLowerCase().includes(q)||x.ko.includes(q)||x.author.toLowerCase().includes(q)):list;
   $('#qlist').innerHTML='<p class="mut" style="margin:0 0 10px">'+(q?'검색 결과 '+l.length+'개':'명언 '+((d-1)*QSET+1)+'–'+((d-1)*QSET+list.length))+'</p><div class="qts">'+
   l.map(x=>quoteHTML(x,page==='verbs'?esc(x.en).replace(/[A-Za-z][A-Za-z']*/g,t=>qVerbs({en:t}).length?'<b>'+t+'</b>':t):null)).join('')+'</div>'+
   (q?'':'<div class="row" style="justify-content:center;margin-top:18px"><button class="primary" data-tab="quiz">이 세트로 퀴즈 풀기</button></div>')};
  draw();$('#qq').addEventListener('input',e=>{s.qq=e.target.value;draw()});
 }else if(s.tab==='quiz'){
  $('#body').innerHTML='<div id="qbox"></div>';
  const src=page==='verbs'?list.filter(q=>qVerbs(q).length):list;
  startQuiz(pre+'-'+d,'명언 '+((d-1)*QSET+1)+'–'+((d-1)*QSET+list.length)+' · '+qt,pickN(src,10).map((q,n)=>mk(q,n)));
 }else{
  $('#body').innerHTML=wrong.length?'<div id="qbox"></div>':'<p class="mut">명언 퀴즈에서 틀린 문제가 없어요.</p>';
  if(wrong.length)startQuiz(pre+'r','명언 오답 복습',focus(wrong).map((q,n)=>mk(q,n)));
 }
}

/* 명언 메뉴: 한 개씩 읽기 → 읽은 명언으로 문장 배열 */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null;
const QSHORT=q=>q.en.split(' ').length<=16;
const qIdx=()=>Math.max(0,Math.min(P.qr||0,Q.length-1));
const readList=()=>{const n=Math.max(qIdx()+1,10);return Q.slice(0,n).filter(QSHORT)}; // 지금까지 읽은 명언 (처음엔 앞 10개)
function quotes(){
 const s=st.quotes;
 if(rec){try{rec.stop()}catch(e){}}
 main.innerHTML='<div class="view"><h1>명언</h1><p class="lead">유명한 명언 '+Q.length+'개를 한 개씩 원어민 발음으로 듣고 따라 읽어요. 읽은 명언으로 문장 배열 퀴즈를 풀어요.</p>'+
 seg('tab',[['read','명언 읽기'],['learn','배열 연습'],['quiz','배열 퀴즈 10문제']],s.tab,true)+'<div id="body"></div></div>';
 if(s.tab==='read'){ord=null;return readQuote()}
 const rl=readList(),quizMode=s.tab==='quiz';
 let list;
 if(quizMode){
  // 509개 전체를 무작위 순서로 한 바퀴 돌 때까지 겹치지 않게 10개씩 냅니다.
  const ids=new Set(Q.map(q=>q.id));
  P.qq=(P.qq||[]).filter(id=>ids.has(id));
  if(P.qq.length<10)P.qq=P.qq.concat(shuffle(Q.map(q=>q.id).filter(id=>!P.qq.includes(id))));
  const take=P.qq.slice(0,10);P.qq=P.qq.slice(10);save();
  const byId=new Map(Q.map(q=>[q.id,q]));list=take.map(id=>byId.get(id));
 }else list=rl.slice().reverse();
 $('#body').insertAdjacentHTML('beforebegin','<p class="mut" style="font-size:13px;margin:0 0 10px">'+(quizMode?'명언 '+Q.length+'개 전체에서 무작위로 10문제 (한 바퀴 돌 때까지 같은 명언은 다시 나오지 않아요 · 남은 명언 '+P.qq.length+'개)':'읽은 명언 '+(qIdx()+1)+'개 중 배열하기 알맞은 '+rl.length+'개로 연습해요.')+'</p>');
 ord={list,i:0,mode:quizMode?'quiz':'learn',score:0,wrong:[],lv:4};
 drawOrder();
}
function readQuote(){
 const i=qIdx(),q=Q[i],s=st.quotes,words=q.en.split(' ');
 $('#body').innerHTML='<div class="qhead"><span>명언 '+(i+1)+' / '+Q.length+'</span><span>'+esc(q.author)+'</span></div><div class="prog"><i style="width:'+((i+1)/Q.length*100)+'%"></i></div>'+
 '<div class="qcard read"><p class="q sent" id="rq">'+words.map((w,k)=>'<span data-w="'+k+'">'+esc(w)+'</span>').join(' ')+'</p><span class="qau">— '+esc(q.author)+'</span>'+
 '<p class="rko'+(s.hideKo?' hidden':'')+'" data-act="rko">'+esc(q.ko)+'</p></div>'+
 '<div class="row"><button class="primary" data-say="'+esc(q.en)+'">🔊 듣기</button><button data-act="rslow">🐢 천천히</button>'+(SR?'<button data-act="rmic" id="rmic">🎤 따라 말하기</button>':'')+'<button data-act="rkotoggle">'+(s.hideKo?'해석 보기':'해석 가리기')+'</button></div>'+
 '<div id="rres">'+(SR?'':'<p class="mut" style="font-size:13px">이 브라우저는 음성 인식을 지원하지 않아요. 듣고 소리 내어 따라 읽어 보세요.</p>')+'</div>'+
 '<div class="row" style="justify-content:space-between"><button data-act="rprev"'+(i===0?' disabled':'')+'>← 이전</button><button data-act="rrand">🔀 아무거나</button><button class="primary" data-act="rnext">'+(i+1<Q.length?'다음 명언 →':'처음으로')+'</button></div>'+
 ((i+1)%10===0?'<div class="res ok" style="margin-top:14px"><h3>명언 '+(i+1)+'개를 읽었어요!</h3><div class="row"><button class="primary" data-tab="quiz">읽은 명언으로 배열 퀴즈</button></div></div>':'');
}
const norm=w=>w.toLowerCase().replace(/[^a-z0-9']/g,'').replace(/'/g,'');
function micQuote(){
 if(!SR)return;if(rec){try{rec.stop()}catch(e){}rec=null;return}
 const q=Q[qIdx()];
 rec=new SR();rec.lang='en-US';rec.interimResults=false;rec.maxAlternatives=3;
 $('#rmic').textContent='⏺ 듣는 중… (누르면 멈춤)';$('#rmic').classList.add('on');
 rec.onresult=e=>{
  const heard=Array.from(e.results[0]).map(a=>a.transcript).sort((a,b)=>b.length-a.length)[0]||'';
  const bag={};heard.split(/\s+/).map(norm).filter(Boolean).forEach(w=>bag[w]=(bag[w]||0)+1);
  const target=q.en.split(' ');let hit=0;
  target.forEach((w,k)=>{const n=norm(w),el=document.querySelector('#rq [data-w="'+k+'"]');if(!n)return;
   if(bag[n]){bag[n]--;hit++;el&&el.classList.add('hit')}else el&&el.classList.add('miss')});
  const total=target.filter(w=>norm(w)).length,pct=Math.round(hit/total*100);
  $('#rres').innerHTML='<div class="res'+(pct>=80?' ok':'')+'"><h3>'+(pct>=90?'완벽해요! 🎉':pct>=70?'잘했어요! 👏':'조금만 더! 빨간 단어를 다시 들어 보세요 🙂')+' '+pct+'%</h3><p class="mut">들린 문장: '+esc(heard)+'</p></div>';
 };
 rec.onerror=e=>{$('#rres').innerHTML='<p class="mut">'+(e.error==='not-allowed'?'마이크 사용을 허용해 주세요.':'잘 안 들렸어요. 다시 해 보세요.')+'</p>'};
 rec.onend=()=>{rec=null;const b=$('#rmic');if(b){b.textContent='🎤 따라 말하기';b.classList.remove('on')}};
 document.querySelectorAll('#rq span').forEach(x=>x.classList.remove('hit','miss'));
 try{rec.start()}catch(e){rec=null}
}

/* ---------- 영화 · 드라마 대본 ---------- */
const SC=window.SCRIPTS||[];
// 여자 인물은 문장 그대로의 키(Samantha), 남자 인물은 'm|'를 붙인 키(남성 음성)로 녹음해 두었어요.
const scKey=l=>akey(l[1]==='m'?'m|'+l[2]:l[2]);
let scPlay=null;
// 장편은 챕터로 나뉘어 있어요. 읽던 챕터는 P.scc 에 저장합니다.
const scCh=sc=>sc.ch?Math.min((P.scc||{})[sc.id]||0,sc.ch.length-1):0;
const scPart=sc=>sc.ch?sc.ch[scCh(sc)]:sc;
function scStop(){
 if(scPlay){scPlay=null;player.onended=null;try{player.pause()}catch(e){}try{speechSynthesis.cancel()}catch(e){}}
 document.querySelectorAll('.ln.on').forEach(x=>x.classList.remove('on'));
 const b=$('#scall');if(b)b.textContent='▶ 전체 듣기';
}
function sayLine(l,onend){
 const t=l[2];try{speechSynthesis.cancel()}catch(e){}
 player.playbackRate=1;player.defaultPlaybackRate=1;player.onended=onend||null;
 player.onerror=()=>{ // 녹음 파일이 없으면 기기 음성으로
  try{const u=new SpeechSynthesisUtterance(t);const v=pickVoice();if(v){u.voice=v;u.lang=v.lang}else u.lang='en-US';u.rate=.9;if(onend)u.onend=onend;speechSynthesis.speak(u)}catch(e){if(onend)setTimeout(onend,1500)}};
 player.src='audio/'+scKey(l)+'.m4a';
 const p=player.play();if(p&&p.catch)p.catch(err=>{if(err&&err.name!=='AbortError')player.onerror()});
}
function scPlayFrom(i){
 const sc=SC.find(x=>x.id===st.scripts.open);
 document.querySelectorAll('.ln.on').forEach(x=>x.classList.remove('on'));
 if(!sc||!scPlay)return;
 if(i>=scPart(sc).lines.length)return scStop();
 scPlay.i=i;const el=document.querySelector('.ln[data-i="'+i+'"]');
 if(el){el.classList.add('on');const r=el.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-90)el.scrollIntoView({block:'center',behavior:'smooth'})}
 sayLine(scPart(sc).lines[i],()=>setTimeout(()=>{if(scPlay&&scPlay.i===i)scPlayFrom(i+1)},350));
}
const wds=t=>t.split(' ').map(w=>'<span class="wd">'+esc(w)+'</span>').join(' ');
function scripts(){
 const s=st.scripts;scStop();
 if(s.open)return scriptView();
 const list=SC.filter(x=>x.kind===s.kind),read=P.sc||{},nr=list.filter(x=>read[x.id]).length;
 const cnt=k=>SC.filter(x=>x.kind===k).length;
 main.innerHTML='<div class="view"><h1>영화 · 드라마 대본</h1><p class="lead">미국 영화·드라마 스타일로 새로 쓴 장면 '+SC.length+'개예요. 원어민 음성으로 듣고, 번역을 보였다 가리며 일상 대화를 익혀요. 단어를 길게 누르면 뜻과 발음이 나와요.</p>'+
 seg('kind',[['long','📖 장편 '+cnt('long')],['movie','🎬 영화 '+cnt('movie')],['drama','📺 드라마 '+cnt('drama')]],s.kind,true)+
 '<p class="mut" style="font-size:13px;margin:-4px 0 12px">읽은 대본 '+nr+' / '+list.length+'</p><div class="scs">'+
 list.map((x,k)=>{const prog=x.ch?(read[x.id]?'챕터 '+(scCh(x)+1)+' / '+x.ch.length+' 읽는 중':'챕터 '+x.ch.length+'개 · 대사 '+x.ch.reduce((a,c)=>a+c.lines.length,0)+'줄'):'';
  return '<button class="sct'+(read[x.id]?' done':'')+(x.ch?' long':'')+'" data-sc="'+x.id+'"><span class="no">'+(k+1)+'</span><span class="g">'+esc(x.genre)+(read[x.id]&&!x.ch?' · ✓ 읽음':'')+'</span><b>'+esc(x.title)+'</b><span class="mut">'+esc(x.desc)+'</span>'+(prog?'<span class="g">'+prog+'</span>':'')+'</button>'}).join('')+'</div></div>';
}
function scriptView(){
 const s=st.scripts,sc=SC.find(x=>x.id===s.open);if(!sc){s.open=null;return scripts()}
 P.sc=P.sc||{};if(!P.sc[sc.id]){P.sc[sc.id]=1;save()}
 const list=SC.filter(x=>x.kind===sc.kind),k=list.indexOf(sc),prev=list[k-1],next=list[k+1],kn={movie:'영화',drama:'드라마',long:'장편'}[sc.kind];
 const ci=scCh(sc),part=scPart(sc),nch=sc.ch?sc.ch.length:0;
 main.innerHTML='<div class="view sc'+(s.ko?' showko':'')+'"><button class="back" data-act="scback">← '+kn+' 목록</button>'+
 '<div class="schead"><span class="g">'+({movie:'🎬 ',drama:'📺 ',long:'📖 '}[sc.kind])+esc(sc.genre)+' · '+kn+' '+(k+1)+' / '+list.length+'</span><h1>'+esc(sc.title)+'</h1><p class="lead">'+esc(sc.desc)+'</p></div>'+
 (sc.ch?'<div class="days chs">'+sc.ch.map((c,j)=>'<button data-scc="'+j+'" aria-pressed="'+(j===ci)+'">'+(j+1)+'</button>').join('')+'</div><div class="chead"><b>'+esc(part.t)+'</b><span class="mut">'+esc(part.desc)+'</span></div>':'')+
 '<div class="row scbar"><button class="primary" data-act="scall" id="scall">▶ 전체 듣기</button><button data-act="scko" id="scko" aria-pressed="'+!!s.ko+'">'+(s.ko?'🙈 번역 다시 가리기':'🇰🇷 번역 모두 보기')+'</button></div>'+
 '<p class="mut" style="font-size:13px;margin:0 0 12px">단어를 길게 누르면 뜻과 발음이 나와요. 🔊를 누르면 그 대사만 들어요.</p>'+
 '<div class="lines">'+part.lines.map((l,i)=>'<div class="ln tk '+l[1]+'" data-i="'+i+'"><div class="sp">'+esc(l[0])+'</div><div class="tx"><p class="en">'+wds(l[2])+'</p><p class="ko bk">'+esc(l[3])+'</p></div><button class="say" data-act="scline" data-i="'+i+'" aria-label="이 대사 듣기">🔊</button></div>').join('')+'</div>'+
 (part.ex.length?'<h2>핵심 표현</h2><div class="scex">'+part.ex.map(e=>'<div><b>'+wds(e[0])+'</b><span>'+esc(e[1])+'</span></div>').join('')+'</div>':'')+
 (sc.ch?'<div class="row" style="justify-content:space-between;margin-top:20px">'+(ci>0?'<button data-scc="'+(ci-1)+'">← 이전 챕터</button>':'<span></span>')+(ci+1<nch?'<button class="primary" data-scc="'+(ci+1)+'">다음 챕터 →</button>':'<button class="primary" data-act="scback">🎉 완독! 목록으로</button>')+'</div>':
 '<div class="row" style="justify-content:space-between;margin-top:20px">'+(prev?'<button data-sc="'+prev.id+'">← 이전 대본</button>':'<span></span>')+(next?'<button class="primary" data-sc="'+next.id+'">다음 대본 →</button>':'<button class="primary" data-act="scback">목록으로</button>')+'</div>')+'</div>';
}

/* ---------- 오답 집중 퀴즈 ---------- */
function review(){
 const all=Object.keys(P.wrong).sort((a,b)=>P.wrong[b]-P.wrong[a]).filter(k=>wById.has(k)||vById.has(k)||aById.has(k)||iById.has(k)||qById.qw.has(k)||qById.qv.has(k)||qById.qi.has(k)||cvMap.has(k));
 main.innerHTML='<div class="view"><h1>오답 집중 퀴즈</h1><p class="lead">단어 · 동사 · 형용사 · 숙어 · 명언에서 틀린 문제를 많이 틀린 순서로 모아 10문제씩 풀어요. 맞히면 오답 목록에서 빠져요.</p><div id="body"></div></div>';
 if(!all.length){$('#body').innerHTML='<p class="mut">아직 틀린 문제가 없어요. 퀴즈를 풀면 틀린 문제가 여기에 모여요.</p><div class="row"><a class="btnlink" href="#words">단어 퀴즈 풀러 가기</a></div>';return}
 $('#body').innerHTML='<p class="mut" style="margin:0 0 10px">모인 오답 '+all.length+'개</p><div id="qbox"></div>';
 const qs=focus(all).map((k,n)=>cvMap.has(k)?(k[1]==='m'?coreMeanQ:coreBlankQ)(cvMap.get(k)):qById.qw.has(k)?quoteWordQ(qById.qw.get(k)):qById.qv.has(k)?quoteVerbQ(qById.qv.get(k)):qById.qi.has(k)?quoteExprQ(qById.qi.get(k),n):wById.has(k)?wordQ(wById.get(k),n,WL[wById.get(k).lv]):vById.has(k)?verbQ(vById.get(k),n,V.filter(v=>v.lv===vById.get(k).lv)):aById.has(k)?adjQ(aById.get(k),n,A.filter(a=>a.lv===aById.get(k).lv)):idiomQ(iById.get(k),n,I.filter(x=>x.lv===iById.get(k).lv)));
 startQuiz('rv','오답 집중',qs);
}

/* ---------- 문장 · 영작 (힌트 없이 영어로 쓰고 바로 채점) ---------- */
const OLV=[[1,'초급 · 초등'],[2,'중급 · 중학'],[3,'고급 · 고등'],[5,'💬 생활영어'],[6,'✍️ 영작']];
const WR=window.WRITE||[],WRQ=new Map();
WR.forEach(w=>w.q.forEach((q,i)=>WRQ.set(w.id+':'+i,{w,i,ko:q[0],pat:q[1],ans:q[2]})));
const WEEK0='2026-12-21'; // 과제 주간 (월요일)
const WPLAN=[['월','12/21','sothat'],['화','12/22','havepp'],['수','12/23','havebeenpp'],['목','12/24','that'],['금','12/25','what'],['토·일','12/26–27','wrong']];
function wNorm(t){ // 대소문자 · 문장부호 · 축약형을 똑같이 맞춰서 비교해요
 t=' '+t.toLowerCase().replace(/[’‘`´]/g,"'").replace(/(\d)\s*(a\.?m|p\.?m)\b/g,'$1 $2').replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ')+' ';
 const R=[[/ can ?not /g," can't "],[/ will not /g," won't "],[/ (do|does|did|is|are|was|were|have|has|had|would|could|should|must|need) not /g,(m,a)=>' '+a+"n't "],
  [/ i am /g," i'm "],[/ (you|we|they) are /g,(m,a)=>' '+a+"'re "],[/ (he|she|it|that|what|there|who|where|here) (is|has) /g,(m,a)=>' '+a+"'s "],
  [/ (i|you|we|they) have /g,(m,a)=>' '+a+"'ve "],[/ (i|you|we|they|he|she|it|that|there) will /g,(m,a)=>' '+a+"'ll "],[/ (i|you|we|they|he|she|it|that|there) (would|had) /g,(m,a)=>' '+a+"'d "]];
 for(let k=0;k<2;k++)R.forEach(([a,b])=>{t=t.replace(a,b)});
 return t.trim().split(' ').filter(Boolean).map(x=>x.replace(/^'+|'+$/g,''));
}
const WVC=new Map();
function wVariants(pat){
 if(WVC.has(pat))return WVC.get(pat);
 const out=[];
 for(let alt of pat.split('||')){
  alt=alt.trim().replace(/\(([^)]*)\)/g,'[$1/]');let acc=[''];
  for(const p of alt.split(/(\[[^\]]*\])/)){
   if(p.startsWith('[')){const o=p.slice(1,-1).split('/');acc=acc.flatMap(a=>o.map(x=>a+x))}else acc=acc.map(a=>a+p);
   if(acc.length>5000)acc=acc.slice(0,5000);
  }
  out.push(...acc);
 }
 const v=[...new Set(out.map(x=>wNorm(x).join(' ')))].map(x=>x.split(' '));WVC.set(pat,v);return v;
}
function lcs(a,b){const n=a.length,m=b.length,d=Array.from({length:n+1},()=>new Array(m+1).fill(0));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)d[i][j]=a[i]===b[j]?d[i+1][j+1]+1:Math.max(d[i+1][j],d[i][j+1]);
 const ka=new Array(n).fill(false),kb=new Array(m).fill(false);let i=0,j=0;
 while(i<n&&j<m){if(a[i]===b[j]){ka[i]=kb[j]=true;i++;j++}else if(d[i+1][j]>=d[i][j+1])i++;else j++}
 return{len:d[0][0],ka,kb}}
function wCaps(text,pat){ // 고유명사 · I 는 대문자로 써야 해요 (문장 첫 단어는 빼고)
 const cap=new Set();pat.split('||').forEach(a=>a.replace(/[\[\]()\/]/g,' ').split(/\s+/).slice(1).forEach(w=>{w=w.replace(/[^A-Za-z]/g,'');if(/^[A-Z]/.test(w))cap.add(w)}));
 const bad=[];text.split(/\s+/).slice(1).forEach(t=>{const w=t.replace(/[^A-Za-z]/g,'');const c=[...cap].find(x=>x.toLowerCase()===w.toLowerCase());if(c&&w!==c&&!bad.some(b=>b[0]===w))bad.push([w,c])});
 if(/^\s*i\b/.test(text)&&!bad.some(b=>b[1]==='I'))bad.unshift(['i','I']);
 return bad;
}
function wCheck(text,pat){
 const u=wNorm(text),vs=wVariants(pat),us=u.join(' ');
 if(vs.some(v=>v.join(' ')===us)){const caps=wCaps(text,pat);return caps.length?{ok:false,caps}:{ok:true}}
 let best=null;for(const v of vs){const r=lcs(u,v),sc=r.len*2-u.length-v.length;if(!best||sc>best.sc)best={sc,v,r}}
 return{ok:false,u,v:best.v,ka:best.r.ka,kb:best.r.kb};
}
const wList=()=>{const s=st.order;if(s.wset!=='wrong')return(WR.find(w=>w.id===s.wset)||WR[0]).q.map((_,i)=>s.wset+':'+i);return s.wlist||[]};
const wWrong=()=>Object.keys(P.wt||{}).filter(k=>P.wt[k]===0&&WRQ.has(k));
function writePage(){
 const s=st.order;P.wt=P.wt||{};P.wi=P.wi||{};
 const dn=Math.floor((new Date(today()+'T00:00')-new Date(WEEK0+'T00:00'))/864e5),todayK=dn>=0&&dn<5?WPLAN[dn][2]:dn>=5&&dn<7?'wrong':null;
 if(!s.wset)s.wset=todayK||'sothat';
 if(s.wset==='wrong'&&!s.wlist)s.wlist=wWrong();
 const nW=wWrong().length;
 main.innerHTML='<div class="view"><h1>영작</h1><p class="lead">한국어 문장을 보고 힌트 없이 영어로 써 보세요. 채점을 누르면 맞았는지 바로 알려 줘요.</p>'+seg('olv',OLV,6)+
 '<div class="wplan"><b>📅 다음 주 과제 · 12/21(월) ~ 12/27(일)</b><div class="wdays">'+WPLAN.map(([d,dt,k])=>{
  const w=WR.find(x=>x.id===k),n=w?w.q.filter((_,i)=>(w.id+':'+i) in P.wt).length:0,ok=w?w.q.filter((_,i)=>P.wt[w.id+':'+i]===1).length:0;
  const sub=w?(n+' / 30'+(n===30?' ✓':'')):('틀린 문장 '+nW+'개');
  return '<button data-wset="'+k+'" aria-pressed="'+(s.wset===k)+'" class="'+(k===todayK?'today':'')+(w&&n===30?' done':'')+'"><span class="wd1">'+d+' '+dt+(k===todayK?' · 오늘':'')+'</span><b>'+(w?esc(w.t):'🔁 복습')+'</b><span class="wd2">'+sub+(w&&n?' · 맞힘 '+ok:'')+'</span></button>'}).join('')+'</div></div><div id="wbox"></div></div>';
 drawWrite();
}
function drawWrite(){
 const s=st.order,L=wList(),box=$('#wbox');if(!box)return;
 const w=WR.find(x=>x.id===s.wset);
 if(!L.length){box.innerHTML='<div class="wcard"><p class="mut">'+(s.wset==='wrong'?'틀린 문장이 없어요. 과제를 풀다 틀린 문장이 여기에 모여요. 👍':'문장이 없어요.')+'</p></div>';return}
 let i=s.wset==='wrong'?(s.wwi||0):(P.wi[s.wset]||0);
 if(i>=L.length){const ok=L.filter(k=>P.wt[k]===1).length;
  box.innerHTML='<div class="wcard wend"><h3>🎉 '+(w?esc(w.t):'틀린 문장 복습')+' '+L.length+'문장을 다 풀었어요!</h3><p>맞힘 <b>'+ok+'</b> · 틀림 <b>'+L.filter(k=>P.wt[k]===0).length+'</b>'+(L.filter(k=>!(k in P.wt)).length?' · 안 푼 문장 <b>'+L.filter(k=>!(k in P.wt)).length+'</b>':'')+'</p><div class="row"><button class="primary" data-act="wagain">처음부터 다시</button>'+(wWrong().length?'<button data-wset="wrong">🔁 틀린 문장 '+wWrong().length+'개 다시 쓰기</button>':'')+'</div></div>';return}
 const id=L[i],q=WRQ.get(id),r=P.wt[id];
 box.innerHTML='<div class="wcard"><div class="whead"><span>'+esc(q.w.t)+' · <b>'+(i+1)+'</b> / '+L.length+'</span><span class="mut">'+esc(q.w.d)+'</span></div>'+
 '<div class="wdots">'+L.map((k,j)=>'<button data-wi="'+j+'" class="'+(P.wt[k]===1?'ok':P.wt[k]===0?'no':'')+(j===i?' cur':'')+'" aria-label="'+(j+1)+'번"></button>').join('')+'</div>'+
 '<p class="wko">'+esc(q.ko)+'</p>'+
 '<textarea id="wans" rows="2" placeholder="영어로 써 보세요" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="sentences"></textarea>'+
 '<div class="row"><button class="primary" data-act="wchk">채점하기</button><button data-act="wgive">정답 보기</button>'+(r===1?'<span class="wbadge ok">✓ 맞힌 문장</span>':r===0?'<span class="wbadge no">✗ 틀렸던 문장</span>':'')+'</div>'+
 '<div id="wres"></div><div class="row wnav"><button data-act="wprev"'+(i>0?'':' disabled')+'>◀ 이전</button><button data-act="wnext">'+(i+1<L.length?'다음 ▶':'끝내기 ▶')+'</button></div></div>';
 const ta=$('#wans');ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();wGrade()}});
}
function wCur(){const s=st.order,L=wList(),i=s.wset==='wrong'?(s.wwi||0):(P.wi[s.wset]||0);return{L,i,id:L[i],q:WRQ.get(L[i])}}
function wGo(i){const s=st.order;if(s.wset==='wrong')s.wwi=Math.max(0,i);else{P.wi[s.wset]=Math.max(0,i);save()}drawWrite();const c=$('.wcard');c&&c.scrollIntoView({block:'start',behavior:'smooth'})}
function wGrade(){
 const{id,q}=wCur(),ta=$('#wans');if(!q||!ta)return;const t=ta.value.trim();if(!t){ta.focus();return}
 const r=wCheck(t,q.pat);P.wt[id]=r.ok?1:0;save();
 const ans='<p class="wans">'+esc(q.ans)+' '+sayBtn(q.ans)+'</p>';
 const same=wNorm(t).join(' ')===wNorm(q.ans).join(' ');
 if(r.ok){$('#wres').innerHTML='<div class="res ok"><h3>정답이에요! 👍</h3>'+(same?ans:'<p class="wans">'+esc(t)+' '+sayBtn(t)+'</p><p class="mut" style="font-size:13px;margin:8px 0 2px">이렇게도 말할 수 있어요</p>'+ans)+'</div>';say(t)}
 else if(r.caps)$('#wres').innerHTML='<div class="res"><h3>거의 맞았어요! 대문자만 고쳐 주세요 ✏️</h3><p class="wdiff">'+r.caps.map(([a,b])=>'<del>'+esc(a)+'</del> → <ins>'+esc(b)+'</ins>').join(' &nbsp; ')+'</p><p class="mut" style="font-size:13px;margin:4px 0">나라 · 도시 · 사람 이름과 I는 문장 중간에서도 항상 대문자로 써요.</p><div class="row"><button data-act="wfix">✏️ 고쳐 쓰기</button></div></div>';
 else $('#wres').innerHTML='<div class="res"><h3>아쉬워요. 다시 볼까요?</h3>'+
  '<p class="wdiff"><span class="mut">내 답</span> '+r.u.map((x,k)=>r.ka[k]?esc(x):'<del>'+esc(x)+'</del>').join(' ')+'</p>'+
  '<p class="wdiff"><span class="mut">고칠 곳</span> '+r.v.map((x,k)=>r.kb[k]?esc(x):'<ins>'+esc(x)+'</ins>').join(' ')+'</p>'+
  '<p class="mut" style="font-size:13px;margin:6px 0 2px">정답 예시</p>'+ans+
  '<div class="row"><button data-act="wretry">✏️ 다시 쓰기</button><button data-act="wmine">✋ 내 답도 맞아요</button></div></div>';
 const nd=$('.wdots .cur');nd&&(nd.className='cur '+(r.ok?'ok':'no'));
}

/* ---------- 문장 배열 ---------- */
let ord=null;
// 오늘의 문장 30개: 레벨마다 고정된 무작위 순서를 하루 30개씩 잘라 씁니다 (10일이면 300개를 한 바퀴).
const PER_DAY=30;
const seeded=(a,seed)=>{a=a.slice();let t=seed>>>0;const r=()=>{t=t+0x6D2B79F5>>>0;let x=Math.imul(t^t>>>15,1|t);x^=x+Math.imul(x^x>>>7,61|x);return((x^x>>>14)>>>0)/4294967296};for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const ORDER_POOL={};
// 생활영어(5)는 레벨과 따로 고르는 탭이라 P.lv 를 바꾸지 않아요.
const DLY=(window.DAILY||[]).map(r=>({en:r[0],ko:r[1],cat:r[2],lv:5}));
const ordLv=()=>st.order.daily?5:(P.lv===4||P.lv===5?1:P.lv);
function todaySet(lv){
 if(!ORDER_POOL[lv])ORDER_POOL[lv]=seeded(lv===4?Q:lv===5?DLY:S.filter(x=>x.lv===lv),20261209+lv);
 const pool=ORDER_POOL[lv],n=Math.ceil(pool.length/PER_DAY);
 if(!P.ord||P.ord.date!==today())P.ord={date:today(),i:{},extra:{}};
 const k=((dayNo()+(P.ord.extra[lv]||0))%n+n)%n;
 return{list:pool.slice(k*PER_DAY,k*PER_DAY+PER_DAY),set:k+1,sets:n};
}
function order(){
 if(st.order.write)return writePage();
 const s=st.order,lv=ordLv(),t=todaySet(lv);
 if(s.tab==='review'||(s.tab==='list'&&lv!==5))s.tab='learn';

 main.innerHTML='<div class="view"><h1>문장 배열</h1><p class="lead">레벨마다 300문장(생활영어 '+DLY.length+'문장) 중 매일 무작위로 30문장이 나와요. 단어를 모두 놓으면 바로 채점돼요.</p>'+
 seg('olv',OLV,lv)+seg('tab',[['learn','오늘의 30문장'],['quiz','퀴즈 10문제']].concat(lv===5?[['list','📖 전체 문장']]:[]),s.tab,true)+'<p class="mut" style="font-size:13px;margin:-4px 0 10px">명언 문장은 <a href="#quotes">명언 메뉴</a>에서 읽고 배열해요.</p>'+
 '<div class="row" style="margin:0 0 12px;align-items:center"><span class="mut" style="font-size:14px">'+LV[lv]+' 세트 '+t.set+' / '+t.sets+'</span><button data-act="oset" style="min-height:36px;font-size:14px">다른 30문장 →</button></div><div id="body"></div></div>';
 if(s.tab==='list'){
  const cats=[...new Set(DLY.map(x=>x.cat))],c=cats.includes(s.cat)?s.cat:'all',L=DLY.filter(x=>c==='all'||x.cat===c);
  $('#body').innerHTML='<div class="cvs">'+[['all','전체']].concat(cats.map(x=>[x,x])).map(([k,n])=>'<button data-dcat="'+esc(k)+'" aria-pressed="'+(k===c)+'">'+esc(n)+'</button>').join('')+'</div>'+
  '<div class="row cvbar"><button data-act="dlko" aria-pressed="'+!s.ko+'">'+(s.ko?'🙈 번역 다시 가리기':'🇰🇷 번역 모두 보기')+'</button><p class="mut">'+L.length+'문장 · 단어를 길게 누르면 뜻과 발음이 나와요.</p></div>'+
  '<div class="uses'+(s.ko?'':' noko')+'">'+cats.filter(k=>c==='all'||k===c).map(k=>'<div class="use"><div class="uh"><div><b>💬 '+esc(k)+'</b></div></div>'+
   L.filter(x=>x.cat===k).map(x=>'<div class="uex"><div><p class="en">'+wds(x.en)+'</p><p class="ko">'+esc(x.ko)+'</p></div>'+sayBtn(x.en)+'</div>').join('')+'</div>').join('')+'</div>';
  $('#body').previousElementSibling.style.display='none';return}
 const quizMode=s.tab==='quiz';
 ord={list:quizMode?pickN(t.list,10):t.list,i:quizMode?0:Math.min(P.ord.i[lv]||0,t.list.length),mode:quizMode?'quiz':'learn',score:0,wrong:[],lv};
 drawOrder();
}
function drawOrder(){
 const o=ord,body=$(o.box||'#body');
 if(o.mode==='learn'&&o.i>=o.list.length){
  if(o.lv===4){body.innerHTML='<div class="done"><div class="big">🎉</div><div>읽은 명언 배열 연습을 모두 마쳤어요!</div><div class="row" style="justify-content:center"><button class="primary" data-tab="quiz">배열 퀴즈 10문제</button><button data-tab="read">명언 더 읽기</button></div></div>';return}
  body.innerHTML='<div class="done"><div class="big">🎉</div><div>오늘의 30문장을 모두 마쳤어요!</div><div class="row" style="justify-content:center"><button class="primary" data-tab="quiz">퀴즈 10문제 풀기</button><button data-act="oset">다른 30문장 →</button><button data-act="orestart">처음부터 다시</button></div></div>';return}
 if(o.mode==='quiz'&&o.i>=o.list.length){
  record('o'+o.lv,o.score,o.list.length,[],[]);
  body.innerHTML='<div class="done"><div class="mut">'+LV[o.lv]+' 문장 배열 퀴즈 결과</div><div class="big">'+o.score+' / '+o.list.length+'</div>'+
  (o.wrong.length?'<ul class="wrong">'+o.wrong.map(x=>'<li><b>'+esc(x.en)+'</b><br><span class="mut">'+esc(x.ko)+'</span></li>').join('')+'</ul>':'<div>완벽해요! 🎉</div>')+
  '<div class="row" style="justify-content:center">'+(o.wrong.length?'<button class="primary" data-act="oretry">틀린 문장 다시 풀기 '+o.wrong.length+'</button><button data-act="oagain">다시 풀기</button>':'<button class="primary" data-act="oagain">다시 풀기</button>')+'</div></div>';return}
 const x=o.list[o.i],tk=x.en.split(' ');
 o.tk=tk;o.mix=shuffle(tk.map((t,i)=>i));let tries=0;while(o.mix.every((v,i)=>tk[v]===tk[i])&&tries++<5)o.mix=shuffle(o.mix);
 o.picked=[];o.checked=false;o.missed=false;o.busy=false;o.hints=0;
 body.innerHTML=(o.mode==='quiz'?'<div class="qhead"><span>문장 배열 퀴즈</span><span>'+(o.i+1)+' / '+o.list.length+' · 맞힌 문제 '+o.score+'</span></div><div class="prog"><i style="width:'+(o.i/o.list.length*100)+'%"></i></div>':'<div class="qhead"><span>'+LV[o.lv]+' '+(o.i+1)+' / '+o.list.length+'</span></div>')+
 '<div class="qcard"><span class="lab">'+(x.cat?'💬 '+esc(x.cat)+' · ':'')+'이 뜻이 되도록 단어를 배열하세요</span><p class="q sent">'+esc(x.ko)+'</p></div>'+
 '<div class="slot" id="slot" aria-label="내가 만든 문장"></div><div class="pool" id="pool"></div>'+
 '<div class="row"><button data-act="reset">다시 놓기</button>'+(o.mode==='learn'?'<button data-act="hint">힌트</button><button data-act="show">정답 보기</button>':o.lv===4||o.lv==='core'?'<button data-act="hint">💡 힌트</button>':'')+'</div><div id="ores"></div>';
 drawChips();
}
function drawChips(){
 const o=ord;
 $('#slot').innerHTML=o.picked.map((ti,k)=>'<button class="chip" data-un="'+k+'">'+esc(o.tk[ti])+'</button>').join('');
 $('#pool').innerHTML=o.mix.map(ti=>'<button class="chip'+(o.picked.includes(ti)?' used':'')+'" data-pick="'+ti+'">'+esc(o.tk[ti])+'</button>').join('');
}
function checkOrder(force){
 const o=ord;if(o.checked)return;
 const built=o.picked.map(i=>o.tk[i]).join(' '),x=o.list[o.i],en=x.en;
 if(!force&&o.picked.length<o.tk.length){$('#ores').innerHTML='<p class="mut">단어를 모두 놓아 주세요.</p>';return}
 const ok=!force&&built===en;
 const last=o.mode==='quiz'&&o.i+1>=o.list.length;
 if(ok){o.checked=true;if(o.mode==='quiz'&&!o.missed&&!o.hints)o.score++;
  $('#slot').classList.add('ok');$('#ores').innerHTML='<div class="res ok"><h3>정답이에요 👍</h3></div>';say(en);
  const keep=o;o.t=setTimeout(()=>{if(ord===keep&&keep.checked){nextOrder()}},1300);return}
 if(!force&&!o.missed){o.missed=true;if(o.mode==='quiz')o.wrong.push(x);
  $('#slot').classList.add('no');$('#ores').innerHTML='<div class="res"><h3>아쉬워요. 한 번 더 해 보세요 🙂</h3></div>';$('#ores').scrollIntoView({block:'nearest',behavior:'smooth'});
  o.busy=true;setTimeout(()=>{if(ord===o&&!o.checked){o.busy=false;o.picked=[];$('#slot').classList.remove('no');drawChips()}},1000);return}
 o.checked=true;if(o.mode==='quiz'&&!o.missed){o.missed=true;o.wrong.push(x)}
 $('#slot').classList.add(force?'ok':'no');
 $('#ores').innerHTML='<div class="res"><h3>'+(force?'정답':'아쉬워요. 정답은')+'</h3><p><b>'+esc(en)+'</b></p><div class="row">'+sayBtn(en)+'<button class="primary" data-act="onext">'+(last?'결과 보기':'다음 문장 →')+'</button></div>'+(force?'':'<p class="mut" style="font-size:13px">잠시 후 자동으로 넘어가요</p>')+'</div>';
 $('[data-act=onext]').focus();$('#ores').scrollIntoView({block:'nearest',behavior:'smooth'});
 if(!force){say(en);const keep=o;o.t=setTimeout(()=>{if(ord===keep&&keep.checked)nextOrder()},3500)}
}
// 단어를 모두 놓으면 자동으로 채점
function autoCheck(){const o=ord;if(o.picked.length===o.tk.length&&!o.checked&&!o.busy){o.busy=true;setTimeout(()=>{if(ord===o){o.busy=false;checkOrder(false)}},250)}}
function nextOrder(){clearTimeout(ord.t);ord.i++;if(ord.mode==='learn'&&ord.lv!==4){P.ord.i[ord.lv]=ord.i;save()}drawOrder()}

/* ---------- 라우터와 이벤트 ---------- */
const ROUTES={home,words,verbs,adjs,idioms,order,review,quotes,scripts};
const cur=()=>{const r=(location.hash||'#home').slice(1);return ROUTES[r]?r:'home'};
function route(){
 const r=cur();
 document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.r===r));
 quiz=null;if(r!=='scripts')scStop();ROUTES[r]();syncSrch();window.scrollTo(0,0);
}
const redraw=()=>{quiz=null;ROUTES[cur()]();syncSrch()};
function syncSrch(){const f=$('#fsrch');if(f)f.hidden=!main.querySelector('input[type=search]')}
document.addEventListener('click',e=>{
 {const u=e.target.closest('.uses.noko .uex,.vexs .uex,.tk');if(u&&!e.target.closest('button')){u.classList.toggle('showko');return}}
 const g=e.target.closest('[data-golv]');if(g){P.lv=+g.dataset.golv;save();return}
 const b=e.target.closest('button,[data-act],tr[data-v],tr[data-a]');if(!b)return;
 if(b.dataset.say){say(b.dataset.say);return}
 const r=cur(),s=st[r]||{};
 if(b.dataset.lv){const v=b.dataset.lv;if(v==='ess')st.words.ess=true;else{st.words.ess=false;P.lv=+v;save()}return redraw()}
 if(b.dataset.kind){st.scripts.kind=b.dataset.kind;return redraw()}
 if(b.dataset.wset){const s=st.order;s.wset=b.dataset.wset;s.wlist=null;s.wwi=0;return redraw()}
 if(b.dataset.wi!==undefined){wGo(+b.dataset.wi);return}
 if(b.dataset.olv){const v=+b.dataset.olv;st.order.daily=v===5;st.order.write=v===6;if(v<5){P.lv=v;save()}return redraw()}
 if(b.dataset.vlv){const v=b.dataset.vlv;st.verbs.core=v==='core';if(v!=='core'){P.lv=+v;save()}return redraw()}
 if(b.dataset.dcat){st.order.cat=b.dataset.dcat;redraw();return}
 if(b.dataset.cv){st.verbs.cv=b.dataset.cv;redraw();window.scrollTo(0,0);return}
 if(b.dataset.cq){st.verbs.cq=b.dataset.cq;return redraw()}
 if(b.dataset.sc){st.scripts.open=b.dataset.sc;redraw();window.scrollTo(0,0);return}
 if(b.dataset.scc!==undefined){P.scc=P.scc||{};P.scc[st.scripts.open]=+b.dataset.scc;save();redraw();window.scrollTo(0,0);return}
 if(b.dataset.ep!==undefined){P.ep=+b.dataset.ep;save();redraw();window.scrollTo(0,0);return}
 if(b.dataset.qset){s.qset=+b.dataset.qset;s.qq='';return redraw()}
 if(b.dataset.day){s.day[P.lv]=+b.dataset.day;s.q='';return redraw()}
 if(b.dataset.tab){s.tab=b.dataset.tab;redraw();if(r==='words'&&s.tab==='quiz')window.scrollTo(0,0);return}
 if(b.dataset.f){s.f=b.dataset.f;return redraw()}
 if(b.dataset.opt!==undefined){answer(+b.dataset.opt);return}
 if(b.dataset.v){verbRow(b);return}
 if(b.dataset.a){adjRow(b);return}
 if(b.dataset.lp){delete b.dataset.lp;return} // 길게 눌러 뜻을 본 경우에는 단어를 놓지 않음
 if(b.dataset.pick!==undefined){const o=ord;if(o.checked||o.busy)return;const ti=+b.dataset.pick;if(!o.picked.includes(ti)){o.picked.push(ti);drawChips();autoCheck()}return}
 if(b.dataset.un!==undefined){const o=ord;if(o.checked||o.busy)return;o.picked.splice(+b.dataset.un,1);drawChips();return}
 switch(b.dataset.act){
  case 'next':clearTimeout(quiz.t);quiz.i++;drawQuiz();break;
  case 'rslow':say(Q[qIdx()].en,.7);break;
  case 'usemore':{const u=b.closest('.use'),n=u.querySelectorAll('.uex.more').length;u.classList.toggle('open');b.textContent=u.classList.contains('open')?'접기 ▴':'예문 '+n+'개 더 보기 ▾';break}
  case 'cvquiz':st.verbs.cq=st.verbs.cv;st.verbs.tab='quiz';redraw();window.scrollTo(0,0);break;
  case 'cvorder':st.verbs.cq=st.verbs.cv;st.verbs.tab='order';redraw();window.scrollTo(0,0);break;
  case 'scback':st.scripts.open=null;redraw();window.scrollTo(0,0);break;
  case 'cvko':{const v=document.querySelector('.uses');v&&v.querySelectorAll('.showko').forEach(x=>x.classList.remove('showko'));st.verbs.ko=!st.verbs.ko;v&&v.classList.toggle('noko',!st.verbs.ko);b.setAttribute('aria-pressed',!st.verbs.ko);b.textContent=st.verbs.ko?'🙈 번역 다시 가리기':'🇰🇷 번역 모두 보기';break}
  case 'dlko':{const v=document.querySelector('.uses');v&&v.querySelectorAll('.showko').forEach(x=>x.classList.remove('showko'));st.order.ko=!st.order.ko;v&&v.classList.toggle('noko',!st.order.ko);b.setAttribute('aria-pressed',!st.order.ko);b.textContent=st.order.ko?'🙈 번역 다시 가리기':'🇰🇷 번역 모두 보기';break}
  case 'esrnd':{const a=ESS.map((_,i)=>i);for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}P.eord=a;P.ep=0;save();redraw();break}
  case 'esord':{P.eord=null;P.ep=0;save();redraw();break}
  case 'vrnd':{P.vseed=1+Math.floor(Math.random()*1e9);save();redraw();break}
  case 'vord':{P.vseed=0;save();redraw();break}
  case 'arnd':{P.aseed=1+Math.floor(Math.random()*1e9);save();redraw();break}
  case 'aord':{P.aseed=0;save();redraw();break}
  case 'srch':{const i=main.querySelector('input[type=search]');if(i){i.scrollIntoView({block:'center',behavior:'smooth'});i.focus({preventScroll:true});i.select()}break}
  case 'wchk':wGrade();break;
  case 'wgive':{const{id,q}=wCur();if(!q)break;if(!(id in P.wt)){P.wt[id]=0;save()}$('#wres').innerHTML='<div class="res"><h3>정답</h3><p class="wans">'+esc(q.ans)+' '+sayBtn(q.ans)+'</p><p class="mut" style="font-size:13px">한 번 소리 내어 읽고, 다시 써 보세요.</p><div class="row"><button data-act="wretry">✏️ 다시 쓰기</button></div></div>';break}
  case 'wfix':{const ta=$('#wans');if(ta){ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)}break}
  case 'wretry':{const ta=$('#wans');if(ta){ta.value='';ta.focus()}$('#wres').innerHTML='';break}
  case 'wmine':{const{id}=wCur();P.wt[id]=1;save();$('#wres').innerHTML='<div class="res ok"><h3>맞은 걸로 표시했어요 👍</h3></div>';const nd=$('.wdots .cur');nd&&(nd.className='cur ok');break}
  case 'wprev':{const{i}=wCur();wGo(i-1);break}
  case 'wnext':{const{i}=wCur();wGo(i+1);break}
  case 'wagain':wGo(0);break;
  case 'eswo':{P.ewo=!P.ewo;save();redraw();break}
  case 'eshm':{P.ehm=!P.ehm;save();redraw();break}
  case 'wor':{if(!e.target.closest('.say'))b.classList.toggle('show');break}
  case 'esko':{const v=document.querySelector('.uses');v&&v.querySelectorAll('.showko').forEach(x=>x.classList.remove('showko'));st.words.ko=!st.words.ko;v&&v.classList.toggle('noko',!st.words.ko);b.setAttribute('aria-pressed',!st.words.ko);b.textContent=st.words.ko?'🙈 번역 다시 가리기':'🇰🇷 번역 모두 보기';break}
  case 'scko':{const v=document.querySelector('.view.sc');v&&v.querySelectorAll('.showko').forEach(x=>x.classList.remove('showko'));st.scripts.ko=!st.scripts.ko;v&&v.classList.toggle('showko',st.scripts.ko);b.setAttribute('aria-pressed',st.scripts.ko);b.textContent=st.scripts.ko?'🙈 번역 다시 가리기':'🇰🇷 번역 모두 보기';break}
  case 'scall':if(scPlay){scStop()}else{scPlay={i:0};b.textContent='■ 멈춤';scPlayFrom(0)}break;
  case 'scline':{const sc=SC.find(x=>x.id===st.scripts.open);scStop();if(sc){const i=+b.dataset.i,el=document.querySelector('.ln[data-i="'+i+'"]');el&&el.classList.add('on');sayLine(scPart(sc).lines[i],()=>el&&el.classList.remove('on'))}break}
  case 'rmic':micQuote();break;
  case 'rko':case 'rkotoggle':st.quotes.hideKo=!st.quotes.hideKo;readQuote();break;
  case 'rprev':P.qr=Math.max(0,qIdx()-1);save();readQuote();break;
  case 'rrand':P.qr=Math.random()*Q.length|0;save();readQuote();break;
  case 'rnext':P.qr=(qIdx()+1)%Q.length;save();if(rec){try{rec.stop()}catch(e){}}readQuote();window.scrollTo(0,0);break;
  case 'retry':{const z=quiz;startQuiz(z.key.replace(/r?$/,'r'),z.title.replace(/ · 틀린 문제$/,'')+' · 틀린 문제',shuffle(z.wrong).map(q=>{const o=optsWith(q.opts[q.ans],q.opts.filter((x,k)=>k!==q.ans));return Object.assign({},q,o)}));break}
  case 'again':redraw();break;
  case 'nextday':st.words.day[P.lv]++;st.words.tab='learn';redraw();window.scrollTo(0,0);break;
  case 'tolearn':s.tab='learn';redraw();break;
  case 'cover':s.cover=!s.cover;words();break;
  case 'peek':b.classList.toggle('show');break;
  case 'check':checkOrder(false);break;
  case 'reset':if(!ord.checked){ord.picked=[];drawChips();$('#ores').innerHTML=''}break;
  case 'hint':{const o=ord;if(o.checked||o.busy)return;o.hints++;if(o.mode==='quiz')$('#ores').innerHTML='<p class="mut" style="font-size:13px">힌트를 쓴 문제는 맞혀도 점수에 들어가지 않아요.</p>';let k=0;while(k<o.picked.length&&o.tk[o.picked[k]]===o.tk[k])k++;
   const want=o.tk[k];if(want===undefined)return;const used=new Set(o.picked.slice(0,k));
   const ti=o.tk.findIndex((t,i)=>t===want&&!used.has(i));o.picked=[...o.picked.slice(0,k),ti];drawChips();autoCheck();break}
  case 'show':checkOrder(true);break;
  case 'onext':nextOrder();break;
  case 'oagain':ord&&ord.lv===4?quotes():ord&&ord.lv==='core'?verbs():order();break;
  case 'oset':{const L=ordLv();clearTimeout(ord&&ord.t);todaySet(L);P.ord.extra[L]=(P.ord.extra[L]||0)+1;P.ord.i[L]=0;save();st.order.tab='learn';order();break}
  case 'orestart':P.ord.i[ordLv()]=0;save();order();break;
  case 'oretry':ord={list:shuffle(ord.wrong),i:0,mode:'quiz',score:0,wrong:[],lv:ord.lv,box:ord.box};drawOrder();break;
 }
});
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT')return;
 if(quiz&&!quiz.answered&&/^[1-4]$/.test(e.key)&&document.querySelector('.opts')){answer(+e.key-1)}
});
/* 문장 배열: 단어를 길게 누르면 뜻 보기 */
function wordMeaning(tok){
 const t=tok.toLowerCase().replace(/[^a-z']/g,'').replace(/^'+|'+$/g,'');if(!t)return null;
 const look=k=>{const w=wById.get('w:'+k);if(w)return{en:w.en,ko:w.ko,pos:w.pos};const f=(typeof VF!=='undefined')&&VF.get(k);if(f)return{en:f.v.base,ko:f.v.ko,pos:'v.'};return null};
 const base=t.replace(/'(s|re|ve|ll|d|m|t)$/,'');
 const tries=[t,base,base.replace(/ies$/,'y'),base.replace(/es$/,''),base.replace(/s$/,''),base.replace(/ly$/,''),base.replace(/ily$/,'y'),base.replace(/er$/,''),base.replace(/est$/,'')];
 for(const k of tries){if(k&&k.length>1||k==='i'||k==='a'){const r=look(k);if(r)return Object.assign(r,{form:t})}}
 const SMALL={i:'나',a:'하나의',an:'하나의',the:'그 (정해진 것 앞에)',is:'~이다 (be)',are:'~이다 (be)',am:'~이다 (be)',was:'~이었다 (be 과거)',were:'~이었다 (be 과거)',be:'~이다, 있다',been:'be의 과거분사',my:'나의',your:'너의',his:'그의',her:'그녀의',its:'그것의',our:'우리의',their:'그들의',me:'나를',him:'그를',them:'그들을',us:'우리를',it:'그것',we:'우리',they:'그들',you:'너, 당신',he:'그',she:'그녀',not:'~아니다',no:'아니, 없는',and:'그리고',or:'또는',but:'그러나',if:'만약 ~라면',so:'그래서, 아주',than:'~보다',that:'저것, ~라는 것',this:'이것',who:'누구, ~하는 사람',what:'무엇, ~하는 것',which:'어느 것',when:'언제, ~할 때',where:'어디',why:'왜',how:'어떻게',will:'~할 것이다',can:'~할 수 있다',must:'~해야 한다',should:'~해야 한다',may:'~일지도 모른다',would:'~할 것이다',could:'~할 수 있었다',do:'하다',does:'하다',did:'했다',has:'가지다 (have)',had:'가졌다 (have 과거)'};
 if(SMALL[base])return{en:base,ko:SMALL[base],pos:'',form:t};
 return null;
}
let lpT=null,lpTip=null,lpH=null;
function hideTip(){if(lpTip){lpTip.remove();lpTip=null}}
function showTip(chip){
 clearTimeout(lpH);hideTip();const m=wordMeaning(chip.textContent);
 lpTip=document.createElement('div');lpTip.className='tip';lpTip.setAttribute('role','tooltip');
 const form=chip.textContent.toLowerCase().replace(/[^a-z']/g,'').replace(/^'+|'+$/g,''),IP=window.IPA||{},ph=IP[form]||(m&&IP[m.en.toLowerCase()]);
 const phHTML=ph?'<div class="ph">/'+esc(ph)+'/</div>':'';
 lpTip.innerHTML=m?'<b>'+esc(m.en)+'</b>'+(m.pos?' <span>'+esc(m.pos)+'</span>':'')+(m.en!==m.form?' <span>('+esc(m.form)+')</span>':'')+phHTML+esc(m.ko):'<b>'+esc(chip.textContent)+'</b>'+phHTML+'사전에 없는 단어예요';
 document.body.appendChild(lpTip);
 const r=chip.getBoundingClientRect(),tw=lpTip.offsetWidth,th=lpTip.offsetHeight;
 let x=r.left+r.width/2-tw/2;x=Math.max(8,Math.min(x,innerWidth-tw-8));
 let y=r.top-th-10;if(y<8)y=r.bottom+10;
 lpTip.style.left=x+'px';lpTip.style.top=(y+scrollY)+'px';
 try{navigator.vibrate&&navigator.vibrate(15)}catch(e){}
}
document.addEventListener('pointerdown',e=>{
 document.querySelectorAll('.chip[data-lp],.wd[data-lp]').forEach(x=>x.removeAttribute('data-lp'));
 const c=e.target.closest('.chip,.wd');if(!c)return;
 clearTimeout(lpT);lpT=setTimeout(()=>{c.dataset.lp='1';showTip(c)},450);
});
['pointerup','pointercancel','pointerleave'].forEach(ev=>document.addEventListener(ev,e=>{
 clearTimeout(lpT);if(lpTip&&ev!=='pointerleave'){clearTimeout(lpH);hideTip()} // 손을 떼면 바로 사라짐
},true));
document.addEventListener('contextmenu',e=>{if(e.target.closest('.chip,.wd'))e.preventDefault()});
document.addEventListener('scroll',hideTip,{passive:true});
window.addEventListener('hashchange',route);
route();
// 브라우저가 옛 화면을 기억하고 있으면, 서버의 최신 화면을 받아 한 번 새로고침합니다.
if(location.protocol==='https:'){const V=(document.querySelector('script[src^="app.js"]')||{}).src||'',mine=(V.match(/v=(\d+)/)||[])[1];
 fetch('index.html',{cache:'reload'}).then(r=>r.text()).then(h=>{const live=(h.match(/app\.js\?v=(\d+)/)||[])[1];
  if(live&&mine&&live!==mine&&sessionStorage.getItem('reloadedFor')!==live){sessionStorage.setItem('reloadedFor',live);location.reload()}}).catch(()=>{})}
if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(()=>{})}
}

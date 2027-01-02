// Дерево, страницы людей и вкладки. Данные приходят из DB.load(): о живых база отдаёт гостю только имя, год рождения и родство.
// Всё, что ввели люди, вставляется в страницу только через esc().
let P={},ME=null,START=null,DEAD=false,ROLE=null,MAIL='',STORIES=[],F=null;
const $=i=>document.getElementById(i),ids=()=>Object.keys(P),canEdit=()=>ROLE==='editor'||ROLE==='owner',
 esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),
 L={doc:'Документ',fam:'Со слов семьи',gue:'Предположение'},S0=v=>L[v]?v:'gue',
 Y=k=>P[k].y,// ab: примерный год взят из возраста в документе, его можно показывать
 yrs=a=>a.b?a.b+(a.d?'–'+a.d:''):a.ab&&a.est?'ок. '+a.est+(a.d?'–'+a.d:''):a.d?(a.g==='f'?'умерла в ':'умер в ')+a.d:'год неизвестен',
 kids=k=>ids().filter(i=>P[i].f===k||P[i].m===k).sort((a,b)=>Y(a)-Y(b)),
 pars=k=>[P[k].f,P[k].m].filter(p=>P[p]),
 sibs=k=>ids().filter(i=>i!==k&&pars(k).some(p=>P[i].f===p||P[i].m===p)).sort((a,b)=>Y(a)-Y(b)),
 couz=k=>[...new Set(pars(k).flatMap(p=>sibs(p)).flatMap(p=>kids(p)))].filter(i=>i!==k&&!sibs(k).includes(i)).sort((a,b)=>Y(a)-Y(b)),
 sps=k=>[...new Set([...kids(k).map(i=>P[i].f===k?P[i].m:P[i].f),...(P[k].sp||[]),...ids().filter(i=>(P[i].sp||[]).includes(k))])].filter(i=>P[i]&&i!==k),
 ini=a=>/неизвестно/i.test(a.n)?'?':a.n.split(/\s+/).slice(0,2).map(w=>w[0]||'').join(''),
 ov=k=>{const a=P[k];return `<span class="ov ${S0(a.s)}">${a.img?`<img src="${esc(a.img)}" alt="">`:esc(ini(a))}</span>`},
 pc=k=>`<button class="pc" data-p="${k}">${ov(k)}<span><b>${esc(P[k].full)}</b><small>${esc([rel(k),yrs(P[k])].filter(Boolean).join(', '))}</small></span></button>`,
 chain=(k,m={},d=0,side='')=>{for(const [p,s] of [[P[k].f,'по отцу'],[P[k].m,'по матери']])if(P[p]&&!(p in m)&&d<12){m[p]=[d+1,side||s];chain(p,m,d+1,side||s)}return m};
// Кем человек приходится тому, кто вошёл
const GEN={мать:'матери',отец:'отца',дед:'деда',бабушка:'бабушки',брат:'брата',сестра:'сестры',сын:'сына',дочь:'дочери',внук:'внука',внучка:'внучки',дядя:'дяди',тётя:'тёти',племянник:'племянника',племянница:'племянницы',двоюродный:'двоюродного',двоюродная:'двоюродной',троюродный:'троюродного',троюродная:'троюродной',внучатый:'внучатого',внучатая:'внучатой',родственник:'родственника',родственница:'родственницы'};
function rel(k,v=ME,deep){if(!P[v]||!P[k])return '';if(k===v)return 'это вы';const f=P[k].g==='f',w=(a,b)=>f?b:a,A=chain(v),B=chain(k);
 if(A[k]){const [d,s]=A[k];return d===1?w('отец','мать'):'пра'.repeat(d-2)+w('дед','бабушка')+(d===2?' '+s:'')}
 if(B[v]){const d=B[v][0];return d===1?w('сын','дочь'):'пра'.repeat(d-2)+w('внук','внучка')}
 let best=null;for(const c in A)if(B[c]&&(!best||A[c][0]+B[c][0]<best[0]+best[1]))best=[A[c][0],B[c][0],A[c][1]];
 if(best){const [i,j,s]=best;return i===1&&j===1?w('брат','сестра'):i===2&&j===1?w('дядя ','тётя ')+s:i===1&&j===2?w('племянник','племянница'):i===2&&j===2?w('двоюродный брат','двоюродная сестра'):i===3&&j===1?w('двоюродный дед','двоюродная бабушка'):i>3&&i<7&&j===1?w('двоюродный '+'пра'.repeat(i-3)+'дед','двоюродная '+'пра'.repeat(i-3)+'бабушка'):i===2&&j===3?w('двоюродный племянник','двоюродная племянница'):i===1&&j===3?w('внучатый племянник','внучатая племянница'):i===3&&j===3?w('троюродный брат','троюродная сестра'):w('родственник','родственница')}
 if(sps(v).includes(k))return w('муж','жена');
 if(!deep){for(const x of sps(k)){const q=rel(x,v,1);if(q&&q!=='это вы')return w('муж ','жена ')+q.split(' ').map(t=>GEN[t]||(t.startsWith('пра')?t.replace(/(пра)+/,'$&|').split('|').map(x=>GEN[x]||x).join(''):t)).join(' ')}for(const x of sps(v)){const q=rel(k,x,1);if(q)return w('со стороны жены','со стороны жены').replace('жены',P[x].g==='f'?'жены':'мужа')+': '+q}}
 return ''}
// Место на линейке: год рождения, указанный примерный год или прикидка по родне
function years(){for(const k in P)P[k].y=P[k].b||P[k].est||0;for(let n=0;n<ids().length;n++){let ch=0;for(const k in P)if(!P[k].y){const c=ids().filter(i=>(P[i].f===k||P[i].m===k)&&P[i].y).map(i=>P[i].y),p=pars(k).filter(i=>P[i].y).map(i=>P[i].y),s=ids().filter(i=>(P[k].sp||[]).includes(i)||(P[i].sp||[]).includes(k)).filter(i=>P[i].y);P[k].y=c.length?Math.min(...c)-27:p.length?Math.max(...p)+27:s.length?P[s[0]].y:0;if(P[k].y)ch=1}if(!ch)break}for(const k in P)if(!P[k].y)P[k].y=1900}
let S=innerWidth<700?.78:1;
// Братья и сёстры прямых предков: в дереве они полупрозрачные, по нажатию дерево строится от них
let GH=new Set();
function layout(){const W=132,x={};GH=new Set();
 // Возвращает ширину ветви. Дяди и тёти со стороны отца стоят слева от него, со стороны матери справа
 const up=(k,l,seen,d)=>{const ps=seen.has(k)?[]:pars(k);seen=new Set([...seen,k]);const g=d&&ps.length?sibs(k).filter(i=>x[i]==null&&!GH.has(i)):[];g.forEach(i=>GH.add(i));
  const put=l=>{if(!ps.length){x[k]=l+W/2;return W}let w=0;ps.forEach((p,i)=>w+=up(p,l+w,seen,i?1:-1));x[k]=ps.length>1?(x[ps[0]]+x[ps[1]])/2:x[ps[0]];return Math.max(w,W)};
  const before=new Set(Object.keys(x));let w=put(l);if(!g.length)return w;
  // Слот пропускаем, если над ним чья-то подпись: портрет с подписью занимает около 23 лет по высоте
  let n=0;for(const i of g){do n++;while(n<9&&Object.keys(x).some(o=>!before.has(o)&&Math.abs(x[o]-x[k]-d*W*n)<W*.8&&Math.abs(Y(o)-Y(i))<23));x[i]=x[k]+d*W*n}
  if(d>0)return Math.max(w,x[k]+W*(n+.5)-l);
  const over=l-(x[k]-W*(n+.5));if(over>0){for(const i in x)if(!before.has(i))x[i]+=over;w+=over}return w};
 up(F,0,new Set(),0);
 const dw=(k,n=0)=>n>9?W:Math.max(W*(1+sps(k).length),kids(k).reduce((s,c)=>s+dw(c,n+1),0)),
 down=(k,cx,n=0)=>{if(n>9)return;const ks=kids(k);let l=cx-ks.reduce((s,c)=>s+dw(c),0)/2;for(const c of ks){const w=dw(c),sp=sps(c),m=l+w/2;x[c]=m-sp.length*W/2;sp.forEach((s,i)=>x[s]=x[c]+W*(i+1));down(c,m,n+1);l+=w}},sp=sps(F);
 sp.forEach((s,i)=>x[s]=x[F]+W*(i+1));down(F,x[F]+(sp.length?W/2:0));sibs(F).forEach((s,i)=>x[s]=x[F]-W*(i+1));return x}
// Общее для обоих видов: полосы эпох, линейка лет, события
function frame(y0,y1,Q,C,H){const T=y=>(y-y0)*Q;let bg='',h=`<div class="ru" style="width:${C}px;height:${H}px">`;
 ERAS.forEach((e,i)=>{const a=Math.max(e[0],y0),b=Math.min(ERAS[i+1]?.[0]??9999,y1);if(b>a)bg+=`<div class="band" style="top:${T(a)}px;height:${(b-a)*Q}px"></div>`});
 const st=S<.6?20:10;for(let y=Math.ceil(y0/st)*st;y<Math.min(y1,new Date().getFullYear()+1);y+=st)h+=`<span class="d ${y%100?'':'c'}" style="top:${T(y)}px">${y}</span>`;
 let last=-99;for(const e of EVENTS)if(e[0]>y0&&e[0]<y1&&T(e[0])-last>=46){last=T(e[0]);h+=`<span class="e" style="top:${last}px">${e[0]}. ${e[1]}</span>`}
 h+='</div>';ERAS.forEach((e,i)=>{const a=Math.max(e[0],y0),b=Math.min(ERAS[i+1]?.[0]??9999,y1);if((b-a)*Q>(b-a<5?18:46))h+=`<div class="era" style="top:${T(a)+7}px">${e[1]}</div>`});
 return [`<div style="position:absolute;inset:0">${bg}</div>`,h]}
// Плавный переход: запоминаем, где на экране был каждый портрет, и после перестройки ведём его оттуда на новое место
const shot=()=>{const s=$('sc'),r=s.getBoundingClientRect(),m={},at=e=>{const q=e.getBoundingClientRect();return {e,x:q.left-r.left,y:q.top-r.top,w:q.width,h:q.height}};for(const e of $('cv').querySelectorAll('.pn:not(.out)'))m[e.dataset.t]={...at(e),o:+getComputedStyle(e).opacity};
 return {m,ry:at($('cv').querySelector('.ru')).y-G.y0*G.Q,ln:at($('cv').querySelector('svg.ln'))}};
function glide(a,b){const s=$('sc'),c=$('cv'),vw=s.clientWidth,vh=s.clientHeight,E={duration:480,easing:'cubic-bezier(.3,.1,.2,1)'},calm=matchMedia('(prefers-reduced-motion:reduce)').matches||!c.animate;
 for(const e of c.querySelectorAll('.pn')){const k=e.dataset.t,o=a.m[k],n=b.m[k],i=o?.e.querySelector('.ov img'),j=e.querySelector('.ov img');
  if(i&&j&&i.src===j.src)j.replaceWith(i);if(calm)continue;
  if(o)e.animate([{transform:`translate(${o.x-n.x}px,${o.y-n.y}px)`,opacity:o.o},{transform:'none',opacity:n.o}],E);else e.animate([{opacity:0},{opacity:n.o}],{duration:280,delay:220,fill:'backwards'})}
 if(calm)return;const d=a.ry-b.ry;if(Math.abs(d)>.5)for(const e of [c.firstElementChild,c.querySelector('.ru'),...c.querySelectorAll('.era')])e.animate([{transform:`translateY(${d}px)`},{transform:'none'}],E);
 b.ln.e.animate([{opacity:0},{opacity:1}],{duration:260,delay:260,fill:'backwards'});
 // Ушедшие портреты и прежние линии гаснут там, где стояли
 const bye=(o,ms)=>{const e=o.e;e.classList.add('out');e.removeAttribute('data-t');e.style.left=o.x+s.scrollLeft+'px';e.style.top=o.y+s.scrollTop+'px';c.append(e);const f=e.animate([{opacity:o.o??1},{opacity:0}],{duration:ms,fill:'forwards'});f.onfinish=()=>e.remove()};
 for(const k in a.m){const o=a.m[k];if(!b.m[k]&&o.x<vw&&o.x+o.w>0&&o.y<vh&&o.y+o.h>0)bye(o,200)}bye(a.ln,140)}
function draw(soft){for(const b of $('md').children)b.classList.toggle('on',(b.dataset.m==='bars')===(MODE==='bars'));$('bar').classList.toggle('one',MODE!=='bars');$('kt').hidden=MODE==='bars';$('kb').hidden=MODE!=='bars';if(MODE==='bars')return drawBars();
 const was=soft&&G?.m==='tree'&&G.U===S&&$('sc').clientWidth&&$('cv').querySelector('svg.ln')?shot():null;
 const a0=P[F];$('who').innerHTML=`<b>${esc(a0.full)}</b><div class="mut">${esc([rel(F),yrs(a0)].filter(Boolean).join(', '))}</div>`;
 const home=ME||start();$('act').innerHTML=`${F!==home?`<button class="gh" data-t="${home}" aria-label="В начало" title="В начало"><span class="hm" aria-hidden="true">⌂</span><span class="ht">В начало</span></button>`:!ROLE&&!P[START]?starts().filter(k=>k!==F).map(k=>`<button class="gh" data-t="${k}">${esc(P[k].n)}</button>`).join(''):''}<button class="go" data-p="${F}">Подробнее<span class="ht"> о жизни</span></button>`;
 const W=132*S,Q=8*S,x=layout(),ks=Object.keys(x),nar=innerWidth<700,C=nar?54:228,R=nar?0:200,oh=103*S,
 mn=Math.min(...ks.map(k=>x[k])),mx=Math.max(...ks.map(k=>x[k])),c0=Math.min(...ks.map(Y))-11,c1=Math.max(...ks.map(Y))+17,
  // Поля вокруг дерева, чтобы доску можно было двигать во все стороны
  vw=$('sc').clientWidth,vh=$('sc').clientHeight,M=Math.round(vw*.35),y0=c0-Math.ceil(vh*.3/Q),y1=c1+Math.ceil(vh*.3/Q),H=(y1-y0)*Q,
 w=Math.max((mx-mn)*S+W+C+R+16,vw)+2*M,off=C+(w-C-R-(mx-mn)*S)/2,X=k=>off+(x[k]-mn)*S,T=y=>(y-y0)*Q;
 const fr=frame(y0,y1,Q,C,H);let h=fr[0];const seen=new Set();let ln='';const inx=p=>x[p]!=null?p:0;
 for(const k of ks){const f=inx(P[k].f),m=inx(P[k].m);if(!f&&!m)continue;
  const gl=GH.has(k)?' class="gl"':'',a=f||m,px=f&&m?(X(f)+X(m))/2:X(a)+W/2,py=f&&m?(T(Y(f))+T(Y(m)))/2:T(Y(a)),cy=T(Y(k))-oh/2,by=Math.min(...ks.filter(i=>inx(P[i].f)===f&&inx(P[i].m)===m).map(i=>T(Y(i))))-oh/2-11*S;
  if(f&&m){if(!seen.has(f+'+'+m)){seen.add(f+'+'+m);ln+=`<path d="M${X(f)} ${T(Y(f))}L${X(m)} ${T(Y(m))}"/>`}}else ln+=`<path d="M${X(a)} ${py}H${px}"/>`;
  ln+=`<path${gl} d="M${px} ${gl?by:py}V${by}H${X(k)}V${cy}"/>`}
 for(const k of ks)for(const s of sps(k))if(k<s&&x[s]!=null&&!GH.has(k)&&!GH.has(s)&&!seen.has(k+'+'+s)&&!seen.has(s+'+'+k))ln+=`<path d="M${X(k)} ${T(Y(k))}L${X(s)} ${T(Y(s))}"/>`;
 h+=`<svg class="ln" width="${w}" height="${H}">${ln}</svg>`+fr[1];
 for(const k of ks)h+=`<button class="pn ${k===F?'fo':GH.has(k)?'gt':''}" data-t="${k}" style="left:${X(k)-W/2+3}px;top:${T(Y(k))-oh/2}px;width:${W-6}px">${ov(k)}<b>${esc(P[k].n)}</b><i>${yrs(P[k])}</i></button>`;
 const c=$('cv');c.style.cssText=`width:${w}px;height:${H}px;--s:${S};--fs:${S>.6?Math.max(13,16*S):16*S}px`;c.innerHTML=h;
 G={m:'tree',U:S,off,mn,y0,Q,cx:off+(mx-mn)*S/2,cy:((c0+c1)/2-y0)*Q,ch:(c1-c0)*8};
 const s=$('sc');s.scrollLeft=X(F)-C/2-s.clientWidth/2;s.scrollTop=T(Y(F))-s.clientHeight+(kids(F).length?190:130)*S;
 // Нажатый остаётся под пальцем. От самого края экрана подвигаем его к середине, чтобы была видна родня
 const o=was?.m[F];if(o&&o.x+o.w>C&&o.x<vw&&o.y+o.h>0&&o.y<vh){const cl=(v,a,b)=>Math.max(a,Math.min(Math.max(a,b),v)),g=(vw-C)*.22;s.scrollLeft=X(F)-cl(o.x+o.w/2,C+g,vw-g);s.scrollTop=T(Y(F))-oh/2-cl(o.y,vh*.2,vh-(kids(F).length?240:180)*S)}
 side();if(was)glide(was,shot())}
let G=null,MODE='tree',ORD='age';
// Полосы жизни. Точно известный отрезок: от s до e. Если край неизвестен, us или ue говорит, что полоса там размыта
const NOW=new Date().getFullYear();
function span(k){const a=P[k],s=Y(k);if(a.live)return {s,e:NOW,us:!a.b,ue:false,v:s,w:NOW};if(a.d)return {s:Math.min(s,a.d),e:a.d,us:!a.b,ue:false};
 const l=Math.max(0,a.to||0,...(a.life||[]).map(e=>+e[0]||0),...(a.route||[]).flatMap(r=>(String(r[1]||'').match(/\d{4}/g)||[]).map(Number)),...kids(k).map(c=>P[c].b||0));
 return {s,e:Math.max(l,s+1),us:!a.b,ue:true,none:!a.b&&!l}}
const FD=14, // сколько лет занимает размытый край
 both=(a,b)=>Math.min(a.e,b.e)-Math.max(a.s,b.s);
// Порядок полос: сначала прямая линия, как в дереве, остальные встают рядом с ближайшей роднёй
function order(){if(ORD==='age')return ids().sort((a,b)=>Y(a)-Y(b)||a.localeCompare(b));
 const f=F;F=P[ME]?ME:start();const x=layout();F=f;const l=Object.keys(x).sort((a,b)=>x[a]-x[b]||Y(a)-Y(b)),rest=new Set(ids().filter(k=>!l.includes(k)));
 for(let ch=1;ch&&rest.size;){ch=0;for(const g of [sps,sibs,pars,kids])for(const k of [...rest]){const n=g(k).find(i=>l.includes(i));if(!n)continue;l.splice(l.indexOf(n)+(g===kids?0:1),0,k);rest.delete(k);ch=1}}
 return [...l,...rest]}
function drawBars(){const a0=P[F],sf=span(F),ks=order(),nar=innerWidth<700,C=nar?54:228,R=nar?0:200,W=(nar?10:14)+34*S,Q=8*S,fs=Math.round(9+7*Math.min(S,1.3)),sp=Object.fromEntries(ks.map(k=>[k,span(k)])),
  same=ks.filter(k=>k!==F&&both(sf,sp[k])>0).length;
 $('who').innerHTML=`<b>${esc(a0.full)}</b><div class="mut">${esc([rel(F),yrs(a0)].filter(Boolean).join(', '))}. В одно время: ${same} из ${ks.length-1} родных</div>`;
 $('act').innerHTML=`<button class="gh" id="co">Современники</button><button class="gh" id="or">${ORD==='kin'?'По годам':'По родству'}</button><button class="go" data-p="${F}">Подробнее</button>`;
 $('co').onclick=peers;$('or').onclick=()=>{ORD=ORD==='kin'?'age':'kin';G=null;draw()};
 const vw=$('sc').clientWidth,vh=$('sc').clientHeight,M=Math.round(vw*.2),c0=Math.min(...ks.map(k=>sp[k].s))-FD,c1=NOW+4,y0=c0-Math.ceil(vh*.2/Q),y1=c1+Math.ceil(vh*.2/Q),H=(y1-y0)*Q,
  w=Math.max(ks.length*W+C+R,vw)+2*M,off=C+(w-C-R-ks.length*W)/2,X=k=>off+ks.indexOf(k)*W+W/2,T=y=>(y-y0)*Q,fr=frame(y0,y1,Q,C,H),bw=W-(nar?5:8),LT=nar?.2:.3;
 let h=fr[0]+`<div class="lb" style="top:${T(sf.s)}px;height:${(sf.e-sf.s)*Q}px"></div><div class="nw" style="top:${T(NOW)}px"></div>`;
 for(const k of ks){const p=sp[k],a=P[k],top=T(p.s-(p.us?FD/2:0)),end=T(p.ue?p.e+FD:p.e),hh=Math.max(end-top,5),yy=yrs(a),nm=esc(a.n),fit=t=>t.length*fs*.56+16<hh-(p.us?FD*Q/2:0),
   t=S<LT?'':fit(a.n+', '+yy)?`${nm}, <i>${esc(yy)}</i>`:fit(a.n)?nm:'',out=S>=LT&&!t,on=k===F,x0=Math.max(T(sf.s)-top,0),x1=Math.max(end-T(sf.e),0),ov=both(sf,p)>0,
   mk=[p.us?`transparent,#000 ${FD*Q}px`:'#000,#000',p.ue?`#000 calc(100% - ${FD*Q}px),transparent`:'#000,#000'],m=p.us||p.ue?`-webkit-mask-image:linear-gradient(${mk[0]}),linear-gradient(${mk[1]});-webkit-mask-composite:source-in;mask-image:linear-gradient(${mk[0]}),linear-gradient(${mk[1]});mask-composite:intersect;`:'',
   pd=`padding-top:${p.us?FD*Q/2+4:8}px`;
  h+=`<button class="lf ${on?'fo':''} ${a.live?'lv':''}" data-t="${k}" aria-label="${esc(a.full+', '+yy)}" style="left:${X(k)-bw/2}px;top:${top}px;width:${bw}px;height:${hh}px;font-size:${fs}px">${out?`<span class="ou">${nm}</span>`:''}<span class="la" style="${m}"><span class="l1" style="${pd}">${t}</span>${on||ov?`<span class="l2" style="${pd};${on?'':`clip-path:inset(${x0}px 0 ${x1}px 0)`}">${t}</span>`:''}</span></button>`}
 // Рождение выбранного человека и его детей: линия к родителям
 let ln='';for(const [c,l] of [[F,pars(F)],...kids(F).map(c=>[c,pars(c)])]){if(!l.length)continue;const xs=[c,...l].map(X),y=T(Y(c));ln+=`<path d="M${Math.min(...xs)} ${y}H${Math.max(...xs)}"/>`+l.map(i=>`<circle cx="${X(i)-bw/2}" cy="${y}" r="4"/>`).join('')}
 h+=`<svg class="ln br" width="${w}" height="${H}">${ln}</svg>`+fr[1];
 const c=$('cv'),s=$('sc'),old=G?.m==='bars'&&[s.scrollLeft,s.scrollTop];c.style.cssText=`width:${w}px;height:${H}px`;c.innerHTML=h;
 G={m:'bars',U:W,fx:X(F),off,y0,Q,cx:off+ks.length*W/2,cy:T((c0+c1)/2),ch:(c1-c0)*8};
 if(old){s.scrollLeft=old[0];s.scrollTop=old[1]}
 // Выбранный остаётся на месте; прокручиваем, только если его не видно
 const l=X(F)-s.scrollLeft,tt=T(sf.s)-s.scrollTop,tb=T(sf.e)-s.scrollTop;if(!old||l<C+10||l>s.clientWidth-20)s.scrollLeft=X(F)-C/2-s.clientWidth/2;if(!old||tb<20||tt>s.clientHeight-20)s.scrollTop=Math.min(T((sf.s+sf.e)/2)-s.clientHeight/2,T(NOW)+60-s.clientHeight);side()}
// Список тех, кто жил в одно время с выбранным: сколько лет вместе и разница в возрасте
function peers(){const a=P[F],sf=span(F),yo=n=>`${n} ${lets(n)}`,l=ids().filter(k=>k!==F).map(k=>({k,p:span(k)})).map(o=>({...o,n:both(sf,o.p),d:a.b&&P[o.k].b?P[o.k].b-a.b:null})),yes=l.filter(o=>o.n>0).sort((a,b)=>b.n-a.n),
  may=l.filter(o=>o.n<=0&&((o.p.ue&&o.p.e+FD+16>sf.s&&o.p.s<sf.e)||(sf.ue&&sf.e+FD+16>o.p.s&&sf.s<o.p.e))),near=yes.filter(o=>o.d!=null&&Math.abs(o.d)<=5).sort((a,b)=>Math.abs(a.d)-Math.abs(b.d)),
  row=o=>{const apx=o.p.us||o.p.ue||sf.us||sf.ue,t=[o.n>0?(apx?'примерно ':'')+yo(o.n)+' в одно время':'',o.d==null?'':o.d===0?'одного года':(o.d>0?'моложе на ':'старше на ')+yo(Math.abs(o.d))].filter(Boolean).join(', ');return `<li><button data-t="${o.k}"><b>${esc(P[o.k].full)}</b><small>${esc([rel(o.k),yrs(P[o.k])].filter(Boolean).join(', '))}</small>${t?`<span>${t}</span>`:''}</button></li>`},
  sec=(t,l)=>l.length?`<h3>${t}</h3><ul>${l.map(row).join('')}</ul>`:'';
 const d=document.createElement('dialog');d.className='big co';d.innerHTML=`<div class="ct"><h2>${esc(a.n)}: современники</h2><button class="gh" data-x>Закрыть</button></div><p class="mut">Считаем только по годам жизни. Были ли они знакомы, сайт не знает.</p>${sec('Почти ровесники, разница до 5 лет',near)}${sec('Жили в одно время',yes)}${sec('Возможно, застали друг друга',may)}`;
 document.body.append(d);d.onclick=e=>{if(e.target===d||e.target.closest('button'))d.close()};d.onclose=()=>d.remove();d.showModal()}
// Подписи эпох держатся у правого края видимой части
const side=()=>$('cv').style.setProperty('--sr',Math.max(0,$('cv').offsetWidth-$('sc').scrollLeft-$('sc').clientWidth)+'px');
// Гость начинает с самых младших из видимых: у них нет показанных детей, зато больше всего предков
const starts=()=>{const size=k=>Object.keys(chain(k)).length,l=ids().filter(k=>size(k)&&!kids(k).length).sort((a,b)=>size(b)-size(a)||Y(a)-Y(b)),out=[],used=new Set();for(const k of l){const c=[k,...Object.keys(chain(k))];if(c.every(i=>!used.has(i)))out.push(k);c.forEach(i=>used.add(i))}return out.slice(0,3)},
 start=()=>P[ME]?ME:P[START]?START:starts()[0]||ids()[0];
// «Родился…, умер…, в возрасте…». Возраст точный, только если известны обе полные даты, иначе два соседних числа
const MG=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'],
 lets=n=>n%10===1&&n%100!==11?'год':n%10>1&&n%10<5&&(n%100<11||n%100>14)?'года':'лет',
 full=t=>{const m=/(\d{1,2}) ([а-я]+) (\d{4})/.exec(t||''),i=m?MG.indexOf(m[2]):-1;return i<0?null:[+m[3],i,+m[1]]};
// Место рождения: своё поле, а если оно пустое, первая остановка маршрута, когда она относится к году рождения
const born=k=>{const a=P[k],r=a.route?.[0];return a.bp||(r&&a.b&&String(r[1]||'').startsWith(String(a.b))?r[0]:'')};
// Сколько лет было человеку: точно, если известны обе даты, иначе по разнице лет
const DM=new RegExp('(?:^|[^0-9])(\\d{1,2}) ('+MG.join('|')+')','i'),
 aged=(k,y,t='')=>{const a=P[k];if(!a.b||y<a.b)return '';const b=full((a.facts||[]).find(f=>/^родил(ся|ась)$/i.test(f.t)&&S0(f.s)!=='gue')?.v),m=DM.exec(t);let n=y-a.b;
  if(b&&b[0]===a.b&&m){const i=MG.indexOf(m[2].toLowerCase());if(i<b[1]||(i===b[1]&&+m[1]<b[2]))n--}return n>0?`${n} ${lets(n)}`:''};
const placeRow=(t,n,y)=>{const c=landOf(n),w=wasIn(n,y);return [t,c&&c!==n&&(!w||w===c)?`${n}, ${w===c?'':'сейчас '}${c}`:n,w&&w!==c?`Тогда ${w}. Сейчас ${c}`:'']};
function vita(k){const a=P[k],w=(x,y)=>a.g==='f'?y:x,fc=t=>(a.facts||[]).find(f=>t.test(f.t)&&S0(f.s)!=='gue')?.v,
  bt=fc(/^родил(ся|ась)$/i)||(a.b?String(a.b):''),dt=fc(/^умер(ла)?$/i)||(a.d?String(a.d):''),b=full(bt),d=full(dt),now=new Date().getFullYear();let age='';
 if(a.b&&a.d&&a.d>=a.b){const n=a.d-a.b;if(b&&d&&b[0]===a.b&&d[0]===a.d){const e=n-(d[1]<b[1]||(d[1]===b[1]&&d[2]<b[2])?1:0);age=`, в возрасте ${e} ${e%10===1&&e%100!==11?'года':'лет'}`}else age=n<1?', в возрасте до года':`, в возрасте ${n-1} или ${n} лет`}
 const l=[[w('Родился','Родилась'),bt||(a.ab&&a.est?`около ${a.est} года, по возрасту в записях`:'год неизвестен')]];
 const bp=born(k);if(bp){if(bt.toLowerCase().includes(bp.toLowerCase()))l[0][1]=bt.replace(/,[^,]*$/,'');l.push(placeRow('Место рождения',bp,a.b))}
 if(a.live){if(a.b)l.push([`В ${now} году`,`исполняется ${now-a.b} ${lets(now-a.b)}`])}else l.push([w('Умер','Умерла'),(a.dp&&dt.toLowerCase().includes(a.dp.toLowerCase())?dt.replace(/,[^,]*$/,''):dt||'дата пока неизвестна')+age]);
 if(!a.live&&a.dp)l.push(placeRow('Место смерти',a.dp,a.d));
 return `<dl class="vt">${l.map(x=>`<div><dt>${x[0]}</dt><dd>${esc(x[1])}${x[2]?`<small>${esc(x[2])}</small>`:''}</dd></div>`).join('')}</dl>`}
// Сведения с названием соцсети и ссылкой показываем кнопками под именем
const soc=f=>/^(linkedin|instagram|artstation|facebook|youtube|telegram|tiktok|одноклассники|сайт)$/i.test(f.t||'')&&/^https?:\/\//i.test(f.url||'');
// Все фото человека: портрет, остальные и общие снимки из карточек родных, где он отмечен третьим полем. Нажатие открывает снимок крупно
const gal=a=>{const l=[[a.photo,a.note],...(a.gal||[])].map(([p,t],i)=>({p,t,i,u:a.urls?.[p]})).filter(x=>x.u);
 for(const o of ids())if(o!==a.id)for(const g of P[o].gal||[])if(Array.isArray(g[2])&&g[2].includes(a.id)&&P[o].urls?.[g[0]])l.push({t:g[1],i:-1,u:P[o].urls[g[0]]});
 if(!l.some(x=>x.i))return '';
 return `<h3>Фото</h3><div class="ga">${l.map(x=>`<figure><button data-big="${x.i}" aria-label="Открыть фото крупно"><img src="${esc(x.u)}" alt="${esc(x.t||'Фото без подписи')}"></button><figcaption>${esc(x.t||'')}${canEdit()&&x.i>=0?x.i?`<button class="lnk" data-main="${x.i-1}">Сделать портретом</button>`:'<small>Портрет в дереве</small>':''}</figcaption></figure>`).join('')}</div>`};
async function pics(e,k){const b=e.target.closest('[data-big]'),m=e.target.closest('[data-main]'),a=P[k];
 if(b){const d=document.createElement('dialog'),i=b.querySelector('img');d.className='big';d.innerHTML=`<img src="${esc(i.src)}" alt="${esc(i.alt)}"><p>${esc(i.alt)}</p><button class="gh">Закрыть</button>`;document.body.append(d);d.onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()}
 if(m){m.disabled=true;const {y,...r}=a,g=r.gal[+m.dataset.main],rest=r.gal.filter(x=>x!==g);try{await DB.save({...r,photo:g[0],note:g[1]||undefined,gal:[...(r.photo?[[r.photo,r.note||'']]:[]),...rest]});await reload();route()}catch{m.textContent='Не получилось. Обновите страницу'}}}
function person(k){const a=P[k],so=(a.facts||[]).filter(soc),end=a.d||a.to||(a.live?new Date().getFullYear():0),
 ev=a.b?EVENTS.filter(e=>e[0]>=a.b&&e[0]<=end&&(!e[2]||(e[2]==='w')===(a.side==='w'))):[],
 isB=e=>+e[0]===a.b&&/^родил(ся|ась)(?!\s+(сын|дочь))/i.test(e[1]),isD=e=>+e[0]===a.d&&/^(умер|погиб|скончал)/i.test(e[1]),was=wasIn(born(k),a.b),f=a.g==='f',lf=(a.life||[]).map(e=>[+e[0],e[1]]);
 if(a.b&&!lf.some(isB))lf.unshift([a.b,(f?'Родилась':'Родился')+(born(k)?`: ${born(k)}`:'')]);if(a.d&&!lf.some(isD))lf.push([a.d,f?'Умерла':'Умер']);const dw=a.dp?[a.dp,wasIn(a.dp,a.d)].filter((x,i,l)=>x&&l.indexOf(x)===i).join(', '):'';
 // [год, текст, 1 если событие эпохи, сколько лет было]
 const dage=()=>(/в возрасте ([^<]+)</.exec(vita(k))?.[1]||'').replace(' или ','–'),sm=t=>t?`<small>${esc(t)}</small>`:'';
 const tl=[...lf.map(e=>[e[0],esc(e[1])+sm(isB(e)?was:isD(e)?dw:''),0,isB(e)?'':isD(e)?dage():aged(k,e[0],e[1])]),...ev.map(e=>[e[0],e[1],1,aged(k,e[0],'')])].sort((p,q)=>p[0]-q[0]||(p[2]||0)-(q[2]||0)),
 fam=[['Родители',pars(k)],[a.g==='m'?'Жена':'Муж',sps(k)],['Дети',kids(k)],['Братья и сёстры',sibs(k)],['Двоюродные братья и сёстры',couz(k)]].filter(g=>g[1].length),r=rel(k),link=u=>/^https?:\/\//i.test(u||'')?` (<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">открыть</a>)`:'';
 $('pg').innerHTML=`<div class="bt"><button class="gh" data-t="${k}">Назад к дереву</button>${canEdit()?`<button class="gh" data-go="edit-${k}">Изменить</button><button class="gh" data-go="add-${k}">Добавить родственника</button>`:''}</div><div class="hero">${ov(k)}<div><h2>${esc(a.full)}</h2><p class="mut">${esc([a.maid&&'Урождённая '+a.maid,r&&r[0].toUpperCase()+r.slice(1)].filter(Boolean).join('. '))}</p>${vita(k)}${so.length?`<div class="bt so">${so.map(f=>`<a class="gh" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.t)}</a>`).join('')}</div>`:''}${a.img&&a.note?`<p class="mut">${esc(a.note)}</p>`:''}${a.live&&!ROLE?`<div class="msg ok" id="gst"><p>${MAIL?`Почте ${esc(MAIL)} доступ пока не открыт. Соцсети, фото и подробности видны только родным.`:'Вы смотрите без входа. Соцсети, фото и подробности видны только родным.'}</p><button class="go" data-go="login">${MAIL?'Сменить почту':'Войти'}</button></div>`:''}</div></div>
 ${gal(a)}
 <div class="cols"><section><h3>Что известно</h3><dl>${(a.facts||[]).filter(f=>!soc(f)).map(f=>`<div><dt>${esc(f.t)}</dt><dd>${esc(f.v)}<small>${L[S0(f.s)]}${f.src?': '+esc(f.src):''}${link(f.url)}${f.p?'. Видно только родным':''}</small></dd></div>`).join('')||`<p class="mut">${a.live&&!ROLE?'Подробности о живых видны родным после входа.':'Пока ничего не записано.'}</p>`}</dl></section>
 ${tl.length?`<section><h3>Жизнь и эпоха</h3><ol>${tl.map(t=>`<li class="${t[2]?'ev':''}"><span class="yr">${t[0]}</span><span class="ag">${t[3]||''}</span><span>${t[1]}</span></li>`).join('')}</ol></section>`:''}</div>
 ${a.route?.length?`<h3>Где жил${a.g==='f'?'а':''}</h3><div class="rt">${a.route.map(r=>`<span>${esc(r[0])}<small>${esc(r[1]||'год уточняется')}</small></span>`).join('')}</div>${mob(k)?'<div id="mp"></div>':''}`:''}
 ${fam.length?'<h3>Семья</h3>':''}${fam.map(g=>`<p class="mut">${g[0]}</p><div class="gr">${g[1].map(pc).join('')}</div>`).join('')}
 ${a.ask?`<h3>Чего не хватает</h3><p>${esc(a.ask)}</p>`:''}${canEdit()?`<p><button class="lnk" data-go="history-${k}">История правок</button></p>`:''}`;$('pg').onclick=e=>pics(e,k);if($('mp'))mapUI($('mp'),[k])}
const V={
 people(){$('pg').innerHTML='<h2>Люди</h2><label for="q" style="margin-top:10px">Имя, фамилия, занятие, место, национальность</label><input id="q" type="search" placeholder="Например, колхозник или Любязь"><div id="rs" class="gr"></div>';
  const nz=t=>t.toLowerCase().replace(/ё/g,'е'),f=()=>{const w=nz($('q').value).split(/\s+/).filter(Boolean),r=ids().filter(k=>{const a=P[k],t=nz(JSON.stringify([a.full,a.maid,rel(k),a.b,a.d,a.bp,a.dp,(a.facts||[]).map(z=>[z.t,z.v]),a.life,a.route]));return w.every(z=>t.includes(z))});$('rs').innerHTML=r.map(pc).join('')||'<p>Никого не нашлось. Попробуйте часть слова.</p>'};$('q').oninput=f;f()},
 places(who){const here=n=>ids().filter(k=>P[k].route?.some(r=>r[0]===n)),mv=rts().filter(mob),all=[...mv,...rts().filter(k=>!mv.includes(k))],known=new Set(Object.values(PLACES).flat().map(p=>p[0])),other=[...new Set(ids().flatMap(k=>(P[k].route||[]).map(r=>r[0])))].filter(n=>!known.has(n));
  const sec=[...Object.entries(PLACES),...(other.length?[['Другие места',other.map(n=>[n,'Точки на карте пока нет'])]]:[])].map(([c,l])=>[c,l.filter(p=>here(p[0]).length)]).filter(x=>x[1].length);
  const one=all.includes(who)?who:'',opt=k=>`<option value="${k}" ${k===one?'selected':''}>${esc(P[k].full)}, ${esc(yrs(P[k]))}</option>`,abc=l=>[...l].sort((a,b)=>P[a].full.localeCompare(P[b].full,'ru')).map(opt).join(''),rest=all.filter(k=>!mv.includes(k));
  const pick=all.length?`<label class="pk">Чей путь показать<select id="pk"><option value="">Вся семья</option>${mv.length?`<optgroup label="Переезжали">${abc(mv)}</optgroup>`:''}${rest.length?`<optgroup label="Известно одно место или соседние">${abc(rest)}</optgroup>`:''}</select></label>`:'';
  const onPick=()=>{$('pk').onchange=e=>go(e.target.value?'places-'+e.target.value:'places')};
  // Один человек: его карта и остановки по порядку. Нажатие на остановку показывает её на карте
  if(one){let n=-1;const a=P[one],st=a.route.map(r=>{const g=!!GEO[r[0]],y=when(r[1]);if(g)n++;return {r,i:g?n:-1,ag:y==null?'':aged(one,Math.floor(y),r[1])}});
   $('pg').innerHTML=`<h2>Где жила семья</h2>${pick}<div class="bt pb"><button class="gh" data-go="places">Вся семья</button><button class="gh" data-p="${one}">Карточка человека</button></div><div id="mp"></div><h3>${st.length>1?'Путь по порядку':'Известно одно место'}</h3><ol class="wy" id="wy">${st.map(({r,i,ag},j)=>`<li><button ${i<0?'disabled':`data-i="${i}"`}><i>${j+1}</i><span><b>${esc(r[0])}</b><small>${esc([r[1]||'год уточняется',ag].filter(Boolean).join(', '))}</small>${r[2]?`<span>${esc(r[2])}</span>`:''}${i<0?'<small>Точки на карте пока нет</small>':''}</span></button></li>`).join('')}</ol>`;
   const mark=i=>{for(const b of $('wy').querySelectorAll('button'))b.classList.toggle('on',b.dataset.i===String(i))},step=mapUI($('mp'),[one],mark);onPick();
   $('wy').onclick=e=>{const b=e.target.closest('[data-i]');if(!b||!step)return;step(+b.dataset.i);const m=$('mp').getBoundingClientRect();if(m.top<0||m.top>innerHeight/2)$('mp').scrollIntoView({block:'start',behavior:'smooth'})};return}
  $('pg').innerHTML='<h2>Где жила семья</h2>'+(all.length?pick+'<div id="mp"></div><p class="mut" style="font-size:15px">Нажмите на место или стрелку, чтобы узнать, кто туда приехал. Число в кружке показывает, для скольких родных это последнее известное место на выбранный год. Жёлтые риски под ползунком отмечают переезды. Если год переезда неизвестен, стрелка стоит примерно, между соседними датами. Границы на карте современные. Пунктирный кружок значит, что место примерное.</p>':'')+
  sec.map(([c,l])=>`<h3>${c}</h3>`+l.map(p=>`<div style="margin-bottom:22px"><b>${esc(p[0])}</b>${p[1]?`<p class="mut" style="margin:2px 0">${esc(p[1])}</p>`:''}<div style="height:8px"></div><div class="gr">${here(p[0]).map(pc).join('')}</div></div>`).join('')).join('');
  if(!all.length)return;mapUI($('mp'),all);onPick()},
 stories(){$('pg').innerHTML='<h2>Предания и гипотезы</h2>'+STORIES.map(s=>`<h3>${esc(s.title)}</h3>${s.body.split(/\n\n+/).map(p=>`<p>${esc(p)}</p>`).join('')}<div class="gr">${s.people.filter(k=>P[k]).map(pc).join('')}</div>`).join('')},
 wanted(){$('pg').innerHTML='<h2>Кого ищем</h2><p>Если вы что-то помните об этих людях, расскажите семье. Помогает даже примерный год.</p><div class="gr" style="margin-top:20px">'+ids().filter(k=>!P[k].live&&P[k].ask).map(k=>`<div>${pc(k).replace('class="pc"','class="pc" style="width:100%"')}<p style="margin:8px 4px 14px">${esc(P[k].ask)}</p></div>`).join('')+'</div>'},
 login(){const g=SITE.login.includes('google'),m=SITE.login.includes('mail');$('pg').innerHTML=MAIL?`<h2>Вход</h2><p>Вы вошли как ${esc(MAIL)}.</p>${ROLE?`<p>${{viewer:'Вы видите всё дерево.',editor:'Вы можете добавлять людей и править сведения.',owner:'Вы управляете сайтом и доступом.'}[ROLE]}</p>`:'<p class="msg">Этой почте доступ пока не открыт. Напишите её владельцу сайта, чтобы он вас добавил.</p>'}<p><button class="gh" id="out">Выйти</button></p>`:
  `<h2>Вход для родных</h2>${NEW()?'<p class="msg ok">Новые записи для дерева ждут. Войдите, и они откроются для проверки.</p>':''}${DEAD?'<p class="msg">Эта семейная ссылка больше не действует. Попросите новую у того, кто её прислал.</p>':''}${ROLE?'<p class="msg ok">Вы открыли сайт по семейной ссылке: видно всё дерево, менять ничего нельзя. Чтобы править, войдите со своей почтой.</p>':'<p>О живых без входа видны только имя и год рождения. Их фото, переезды и работу, а также предания и заметки видят те, кому открыл доступ владелец сайта.</p>'}${g?'<div id="gg" style="min-height:44px;margin:18px 0">Загружаю кнопку Google…</div>':''}${m?'<form id="mf"><label>Почта<input id="em" type="email" autocomplete="email" required></label><button class="gh">Прислать ссылку для входа</button></form>':''}<div id="lm" role="status"></div>`;
  const say=(t,c='')=>$('lm').innerHTML=`<p class="msg ${c}">${t}</p>`;
  if($('out'))$('out').onclick=async()=>{await DB.out();location.hash='';location.reload()};
  if($('gg')){const bad=()=>say('Войти не получилось. Обновите страницу и попробуйте ещё раз.');DB.google($('gg'),()=>{const n=NEW();location.hash=n?'new-'+n:'';location.reload()},bad).catch(()=>{if($('gg'))$('gg').textContent='';bad()})}
  if($('mf'))$('mf').onsubmit=e=>{e.preventDefault();DB.mail($('em').value.trim()).then(()=>say('Письмо отправлено. Откройте ссылку из него в этом же браузере.','ok'),()=>say('Письмо не отправилось. Попробуйте позже.'))}}};
// Готовые записи из ссылки #new-…: ждут в этой вкладке, пока человек входит
const NEW=v=>{try{if(v===undefined)return sessionStorage.getItem('new')||'';v?sessionStorage.setItem('new',v):sessionStorage.removeItem('new')}catch{return ''}};
// Путь по дереву: от кого пришли к выбранному человеку. «Назад» возвращает по нему на шаг, а без пути к началу дерева
let TR=[],WAS='';const HOME=()=>ME&&P[ME]?ME:start();
function trail(){if(WAS&&WAS!==F){if(TR.at(-1)===F)TR.pop();else TR.push(WAS)}if(F===HOME())TR=[];TR=TR.filter(k=>P[k]);WAS=F;$('bk').hidden=F===HOME()}
function route(){clearInterval(timer);$('pg').onclick=null;const h=location.hash.slice(1),[t,k,x]=h.split('-');let v='tree';if(t==='bars'||(t==='tree'&&k)){if(MODE!==t&&!G)S=innerWidth<700?(t==='bars'?.6:.78):t==='bars'?.7:1;MODE=t}
 if(t==='new'&&k)NEW(k);
 if(t==='p'&&P[k])v='p';else if(t==='new'&&!canEdit())v='login';else if(V[t]&&(ROLE||!['stories','wanted'].includes(t)))v=t;else if(ED[t]&&canEdit()&&(t!=='access'||ROLE==='owner'))v='ed';
 $('tree').hidden=v!=='tree';$('pg').hidden=v==='tree';$('load').hidden=true;
 if(v==='tree'){F=(t==='tree'||t==='bars')&&P[k]?k:P[F]?F:start();if(F){trail();draw(true)}else{$('tree').hidden=true;$('load').hidden=false;$('load').textContent='В дереве пока никого нет.'}}else{v==='p'?person(k):v==='ed'?ED[t](k,x):V[v](k);scrollTo(0,0)}
 for(const a of document.querySelectorAll('nav a'))a.classList.toggle('on',a.dataset.v===(v==='ed'?t:v))}
const go=h=>{if(location.hash.slice(1)===h)route();else location.hash=h};
document.addEventListener('click',e=>{const b=e.target.closest('[data-t],[data-p],[data-go]');if(!b)return;const p=b.dataset.p||(b.classList.contains('fo')&&b.dataset.t);go(b.dataset.go||(p?'p-'+p:MODE+'-'+b.dataset.t))});
$('bk').onclick=()=>go(MODE+'-'+(TR.at(-1)||HOME()));
$('md').onclick=e=>{const b=e.target.closest('[data-m]');if(!b||b.dataset.m===MODE)return;S=innerWidth<700?(b.dataset.m==='bars'?.6:.78):b.dataset.m==='bars'?.7:1;G=null;go(b.dataset.m+'-'+F)};
// На телефоне портреты можно приблизить сильнее
const ZM=innerWidth<700?2.2:1.5,ZN=innerWidth<700?.17:.25;
// Масштаб вокруг точки экрана: то, что было под ней, под ней и остаётся
const z=(v,px=$('sc').clientWidth/2,py=$('sc').clientHeight/2)=>{const s=$('sc'),a=(s.scrollLeft+px-G.off)/G.U,b=(s.scrollTop+py)/G.Q+G.y0;S=Math.min(ZM,Math.max(ZN,v));draw();s.scrollLeft=a*G.U+G.off-px;s.scrollTop=(b-G.y0)*G.Q-py;side()};
// Доска: зажать мышкой и двигать. На телефоне работает обычная прокрутка пальцем
{const s=$('sc');let g=null,moved=false;
 s.addEventListener('scroll',side,{passive:true});s.ondragstart=e=>e.preventDefault();
 s.onpointerdown=e=>{moved=false;if(e.pointerType==='touch'||e.button>1)return;const r=s.getBoundingClientRect();if(e.clientX-r.left>s.clientWidth||e.clientY-r.top>s.clientHeight)return;if(e.button===1)e.preventDefault();g=[e.clientX,e.clientY,s.scrollLeft,s.scrollTop]};
 s.onpointermove=e=>{if(!g)return;const dx=e.clientX-g[0],dy=e.clientY-g[1];if(!moved){if(Math.hypot(dx,dy)<5)return;moved=true;s.setPointerCapture(e.pointerId);s.classList.add('dr')}s.scrollLeft=g[2]-dx;s.scrollTop=g[3]-dy};
 s.onpointerup=s.onpointercancel=()=>{g=null;s.classList.remove('dr')};
 s.addEventListener('click',e=>{if(moved){moved=false;e.stopPropagation();e.preventDefault()}},true);
 s.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const r=s.getBoundingClientRect();z(S*Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*.004),e.clientX-r.left,e.clientY-r.top)},{passive:false});
 // Два пальца: приближаем само дерево. При перерисовке портрет под пальцем исчезает, поэтому слушаем его самого, а не доску
 let w=null,q=0;const pos=t=>{const r=s.getBoundingClientRect(),[a,b]=t;return {d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1,x:(a.clientX+b.clientX)/2-r.left,y:(a.clientY+b.clientY)/2-r.top}},
  move=e=>{if(!w)return;if(e.cancelable)e.preventDefault();if(e.touches.length<2)return;w.n=pos(e.touches);q=q||requestAnimationFrame(()=>{q=0;if(!w?.n)return;const n=w.n;z(w.S*n.d/w.d,w.x,w.y);s.scrollLeft-=n.x-w.x;s.scrollTop-=n.y-w.y;w.x=n.x;w.y=n.y})},
  end=e=>{if(!w||e.touches.length>1)return;for(const t of w.t){t.removeEventListener('touchmove',move);t.removeEventListener('touchend',end);t.removeEventListener('touchcancel',end)}w=null};
 s.addEventListener('touchstart',e=>{if(e.touches.length!==2)return;if(e.cancelable)e.preventDefault();if(w)end({touches:[]});w={...pos(e.touches),S,t:[...new Set([...e.touches].map(t=>t.target))]};for(const t of w.t){t.addEventListener('touchmove',move,{passive:false});t.addEventListener('touchend',end);t.addEventListener('touchcancel',end)}},{passive:false});
 s.addEventListener('gesturestart',e=>e.preventDefault())}$('zi').onclick=()=>z(S*1.2);$('zo').onclick=()=>z(S/1.2);
$('za').onclick=()=>{if(MODE==='bars'){const s=$('sc');S=Math.min(ZM,Math.max(ZN,s.clientHeight/G.ch));draw();s.scrollLeft=ids().length*G.U+60>s.clientWidth?Math.max(G.off-(innerWidth<700?60:240),Math.min(G.fx-s.clientWidth/2-27,G.off+ids().length*G.U+24-s.clientWidth)):G.cx-s.clientWidth/2-114;s.scrollTop=G.cy-s.clientHeight/2;return side()}const s=$('sc'),x=Object.values(layout()),n=innerWidth<700;S=Math.min(1.5,Math.max(ZN,Math.min((s.clientWidth-(n?70:444))/(Math.max(...x)-Math.min(...x)+132),s.clientHeight/G.ch)));draw();const l=n?54:228,r=n?0:200;s.scrollLeft=G.cx-l-(s.clientWidth-l-r)/2;s.scrollTop=G.cy-s.clientHeight/2;side()};
let LT=0;
async function reload(){const t=await DB.load();LT=Date.now();P={};for(const p of t.people){if(!/^[a-z0-9]{1,24}$/.test(p.id))continue;p.n=p.n||p.full||'Без имени';p.full=p.full||p.n;P[p.id]=p}ROLE=t.role;ME=P[t.me]?t.me:null;START=t.start;if(t.dead)DEAD=true;MAIL=t.email;STORIES=t.stories;years();
 $('nav').innerHTML=[['tree','Дерево'],['people','Люди и поиск'],['places','Места'],...(ROLE?[['stories','Предания'],['wanted','Кого ищем']]:[]),...(ROLE==='owner'?[['access','Доступ']]:[])].map(n=>`<a href="#${n[0]}" data-v="${n[0]}">${n[1]}</a>`).join('');
 $('acc').innerHTML=`<button data-go="login">${MAIL?'Аккаунт':'Войти'}</button>`}
// Открытая давно страница сама берёт свежие данные: при возврате к ней и при переходах. Начатую правку не трогаем
const sig=()=>ROLE+MAIL+ids().map(k=>k+P[k].at+P[k].n).join();let fb=false;
async function fresh(age){if(fb||!LT||document.hidden||Date.now()-LT<age||ED[location.hash.slice(1).split('-')[0]]||document.querySelector('dialog[open]'))return;fb=true;const h=location.hash,o=sig(),y=scrollY;
 try{await reload();if(ED[location.hash.slice(1).split('-')[0]])return;if(sig()!==o){route();if(h===location.hash)scrollTo(0,y)}}catch(e){console.error(e)}finally{fb=false}}
document.addEventListener('visibilitychange',()=>fresh(20000));addEventListener('focus',()=>fresh(20000));addEventListener('pageshow',()=>fresh(20000));
addEventListener('hashchange',()=>{route();fresh(60000)});let lw=innerWidth;addEventListener('resize',()=>{if(innerWidth!==lw&&!$('tree').hidden){lw=innerWidth;draw()}});
if(!DB.ready)$('load').textContent='Сайт готовится. Загляните позже.';
else reload().then(()=>{if(/[?&](code|error)=/.test(location.search))history.replaceState(null,'',location.pathname+location.hash);route()}).catch(e=>{console.error(e);$('load').innerHTML='Не получилось загрузить дерево. <button class="gh" id="rt">Попробовать ещё раз</button>';$('rt').onclick=()=>location.reload()});

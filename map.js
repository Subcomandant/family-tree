// Карта мест и маршрутов. Берёт людей из P (app.js), точки из world.js, контуры из land.js.
const my=y=>Math.log(Math.tan(Math.PI/4+y*Math.PI/360))*180/Math.PI,CL=['#ff7d66','#fff','#9fd0ff','#ffd27a'],rts=()=>ids().filter(k=>P[k].route?.some(r=>GEO[r[0]]));
// mob: места человека достаточно далеко друг от друга, чтобы рисовать маршрут
const mob=k=>{const g=(P[k].route||[]).map(r=>GEO[r[0]]).filter(Boolean);return g.some(a=>Math.hypot(a[0]-g[0][0],a[1]-g[0][1])>.4)};
let timer=0;
// Карточка места: кто здесь жил, откуда приехал, когда и куда уехал потом
function placeInfo(n){const d=Object.values(PLACES).flat().find(p=>p[0]===n)?.[1],l=ids().flatMap(k=>(P[k].route||[]).map((r,j,a)=>r[0]===n?{k,r,from:a[j-1],to:a[j+1],y:when(r[1])??(P[k].live?guess(k).find(g=>g.r===r)?.y:null)??9999}:0).filter(Boolean)).sort((a,b)=>a.y-b.y||Y(a.k)-Y(b.k));
 return `<h4>${esc(n)}</h4>${d?`<p class="mut">${esc(d)}</p>`:''}${GEO[n]?.[2]?'<p class="mut">Точка на карте примерная.</p>':''}<ul>${l.map(({k,r,from,to})=>`<li><button data-p="${k}">${esc(P[k].n)}</button> <b>${esc(r[1]||'год уточняется')}</b>${r[2]?`<br>${esc(r[2])}`:''}${from?`<br><span class="mut">Откуда: ${esc(from[0])}</span>`:''}${to?`<br><span class="mut">Куда потом: ${esc(to[0])}${to[1]?', '+esc(to[1]):''}</span>`:''}</li>`).join('')}</ul>`}
// Карта: el контейнер, who список людей. Возвращает step(i): показать путь до i-й остановки
function mapOf(el,who,TL){let vx,vy,z,upto=99,at=null,W=el.clientWidth,H=el.clientHeight;
 const R=who.map((k,i)=>({c:CL[i%CL.length],i,s:P[k].route.filter(r=>GEO[r[0]])})),pts=[...new Set(R.flatMap(r=>r.s.map(s=>s[0])))],
 land=LAND.map(c=>c[1].map(r=>r.map(p=>[p[0],my(p[1])])));
 const xs=pts.map(p=>GEO[p][0]),ys=pts.map(p=>my(GEO[p][1]));
 vx=(Math.min(...xs)+Math.max(...xs))/2;vy=(Math.min(...ys)+Math.max(...ys))/2;
 z=Math.min(70,(W-(W<500?90:150))/(Math.max(...xs)-Math.min(...xs)||1),(H-110)/(Math.max(...ys)-Math.min(...ys)||1));
 el.innerHTML='<svg role="img" aria-label="Карта мест и переездов"></svg><div class="zm"><button data-z="-" aria-label="Дальше">−</button><button data-z="+" aria-label="Ближе">+</button></div><div class="inf" role="region" aria-label="Сведения о месте" hidden></div>';
 const inf=el.lastChild,open=(l,x=W)=>{inf.hidden=!l;if(l){inf.classList.toggle('r',x<W/2);inf.innerHTML='<button class="x" data-x aria-label="Закрыть">×</button>'+l.split('|').map(placeInfo).join('');inf.scrollTop=0}},hit=c=>`<g class="hp" data-pl="${esc(c.n.join('|'))}" tabindex="0" role="button" aria-label="${esc(c.n.join(', '))}"><circle cx="${c.x}" cy="${c.y}" r="22" fill="transparent"/>`;
 const X=a=>(a[0]-vx)*z+W/2,Yy=a=>H/2-(my(a[1])-vy)*z,sv=el.firstChild;
 const base=on=>{let h=land.map(c=>`<path class="ld" d="${c.map(r=>'M'+r.map(p=>((p[0]-vx)*z+W/2).toFixed(1)+' '+(H/2-(p[1]-vy)*z).toFixed(1)).join('L')+'Z').join('')}"/>`).join('');
  for(const n in LANDN)if(!on.includes(n)&&!on.some(q=>Math.abs(Yy(GEO[q])-Yy(LANDN[n]))<20&&Math.abs(X(GEO[q])-X(LANDN[n]))<120))h+=`<text class="cn" x="${X(LANDN[n])}" y="${Yy(LANDN[n])}">${n}</text>`;return h};
 // Карта на момент времени at: кто где живёт и какие переезды уже случились
 function drT(){const now=TL.at(at),on=Object.keys(now.seen);let h=base(on),top='';const lb=[];
  for(const m of TL.moves){const p=Math.min(1,(at-m.y)/m.len);if(p<=0)continue;const a=GEO[m.a],b=GEO[m.b],x1=X(a),y1=Yy(a),x2=X(b),y2=Yy(b),d=Math.hypot(x2-x1,y2-y1);if(d<14)continue;
   const k=.16+.1*(m.i%4),cx=(x1+x2)/2+(y2-y1)*k,cy=(y1+y2)/2-(x2-x1)*k,q0=Math.atan2(y2-cy,x2-cx),tx=x2-19*Math.cos(q0),ty=y2-19*Math.sin(q0),
    ux=x1+(cx-x1)*p,uy=y1+(cy-y1)*p,vx2=cx+(tx-cx)*p,vy2=cy+(ty-cy)*p,ex=ux+(vx2-ux)*p,ey=uy+(vy2-uy)*p,q=Math.atan2(vy2-uy,vx2-ux),w=t=>`${(ex-12*Math.cos(q+t)).toFixed(1)} ${(ey-12*Math.sin(q+t)).toFixed(1)}`,fresh=p<1||at-m.y-m.len<2;
   h+=`<path class="hp" data-pl="${esc(m.b)}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}Q${ux.toFixed(1)} ${uy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="transparent" stroke-width="18"/><path class="rl" stroke="${CL[m.i%CL.length]}" ${fresh?'style="stroke-width:4.5"':'opacity=".5"'} d="M${x1.toFixed(1)} ${y1.toFixed(1)}Q${ux.toFixed(1)} ${uy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}M${w(.5)}L${ex.toFixed(1)} ${ey.toFixed(1)}L${w(-.5)}"/>`;
   if(p<1){let ly=ey-14;while(lb.some(o=>Math.abs(o[0]-ex)<150&&Math.abs(o[1]-ly)<18))ly-=18;lb.push([ex,ly]);top+=`<text class="pl" x="${ex.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle">${esc(P[m.k].n)}</text>`}}
  const cl=[];for(const n of on){const x=X(GEO[n]),y=Yy(GEO[n]),c=cl.find(c=>Math.hypot(c.x-x,c.y-y)<34);c?c.n.push(n):cl.push({x,y,n:[n]})}
  for(const c of cl){const q=c.n.reduce((s,n)=>s+(now.here[n]||0),0),r=q?11+2*Math.sqrt(q):5,l=c.x>W*.62,ns=c.n.filter(n=>now.here[n]);const show=ns.length?ns:c.n.slice(-1);
   h+=hit(c)+`<circle cx="${c.x}" cy="${c.y}" r="${r}" fill="${q?'#fff':'#16291f'}" stroke="${q?'#fff':'#8aa78f'}" stroke-width="2.5" ${c.n.every(n=>GEO[n][2])&&!q?'stroke-dasharray="4 3"':''}/>${q?`<text x="${c.x}" y="${c.y+5.5}" text-anchor="middle" fill="#16291f" font-size="16" font-weight="700">${q}</text>`:''}`+show.map((n,i)=>`<text class="pl" ${q?'':'opacity=".65"'} x="${c.x+(l?-r-6:r+6)}" y="${c.y+5+(i-(show.length-1)/2)*18}" text-anchor="${l?'end':'start'}">${esc(n)}</text>`).join('')+'</g>'}
  sv.innerHTML=h+top}
 function dr(){if(at!=null)return drT();let h=base(pts);
  for(const r of R)r.s.slice(1,upto+1).forEach((s,j)=>{const a=GEO[r.s[j][0]],b=GEO[s[0]],x1=X(a),y1=Yy(a),x2=X(b),y2=Yy(b),d=Math.hypot(x2-x1,y2-y1);if(d<14)return;
   const k=.16+.1*r.i,cx=(x1+x2)/2+(y2-y1)*k,cy=(y1+y2)/2-(x2-x1)*k,q=Math.atan2(y2-cy,x2-cx),ex=x2-9*Math.cos(q),ey=y2-9*Math.sin(q),w=t=>`${(ex-11*Math.cos(q+t)).toFixed(1)} ${(ey-11*Math.sin(q+t)).toFixed(1)}`;
   h+=`<path class="rl" stroke="${r.c}" ${upto<99&&j<upto-1?'opacity=".45"':''} d="M${x1} ${y1}Q${cx} ${cy} ${ex} ${ey}M${w(.5)}L${ex} ${ey}L${w(-.5)}"/>`});
  const cur=upto<99?R[0].s[upto][0]:0,cl=[];for(const p of pts){const x=X(GEO[p]),y=Yy(GEO[p]),c=cl.find(c=>Math.hypot(c.x-x,c.y-y)<30);c?c.n.push(p):cl.push({x,y,n:[p]})}
  for(const c of cl){const on=c.n.includes(cur),ap=c.n.every(n=>GEO[n][2]),l=c.x>W*.62;h+=hit(c)+`<circle cx="${c.x}" cy="${c.y}" r="${on?9:6.5}" fill="${on?'#c5301f':ap?'#16291f':'#fff'}" stroke="#fff" stroke-width="2.5" ${ap?'stroke-dasharray="4 3"':''}/>`+c.n.map((n,i)=>`<text class="pl" x="${c.x+(l?-14:14)}" y="${c.y+5+(i-(c.n.length-1)/2)*18}" text-anchor="${l?'end':'start'}">${esc(n)}</text>`).join('')+'</g>'}
  sv.innerHTML=h}
 const zm=f=>{z=Math.min(700,Math.max(5,z*f));dr()},pt=new Map();
 let dn=null,tap=false;
 // Открываем по click, а не по отпусканию пальца, иначе этот же click попал бы в появившуюся карточку
 el.onclick=e=>{if(tap){tap=false;return open(document.elementFromPoint(e.clientX,e.clientY)?.closest?.('[data-pl]')?.dataset.pl||'',e.clientX-el.getBoundingClientRect().left)}if(e.target.closest('[data-x]'))return open('');const b=e.target.closest('[data-z]');if(b)zm(b.dataset.z==='+'?1.6:1/1.6)};
 el.onkeydown=e=>{const g=e.target.closest('[data-pl]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();open(g.dataset.pl)}else if(e.key==='Escape')open('')};
 el.onpointerdown=e=>{if(e.target.closest('button,.inf'))return;tap=false;dn=pt.size?null:[e.clientX,e.clientY];pt.set(e.pointerId,[e.clientX,e.clientY]);el.setPointerCapture(e.pointerId)};
 el.onpointermove=e=>{const o=pt.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];if(dn){if(Math.hypot(n[0]-dn[0],n[1]-dn[1])<6&&pt.size<2)return;dn=null}
  if(pt.size>1){const q=[...pt].find(p=>p[0]!==e.pointerId)[1],f=Math.hypot(n[0]-q[0],n[1]-q[1])/(Math.hypot(o[0]-q[0],o[1]-q[1])||1);z=Math.min(700,Math.max(5,z*f))}else{vx-=(n[0]-o[0])/z;vy+=(n[1]-o[1])/z}
  pt.set(e.pointerId,n);dr()};
 el.onpointercancel=e=>{pt.delete(e.pointerId);dn=null};
 el.onpointerup=e=>{if(!pt.delete(e.pointerId)||!dn)return;dn=null;tap=true};
 const ro=new ResizeObserver(()=>{if(el.clientWidth){W=el.clientWidth;H=el.clientHeight;dr()}});ro.observe(el);dr();
 return (i,t=null)=>{upto=i;at=t;dr()}}
// Движение семьи по годам. Остановки без года на ленту не попадают, их список показан под картой.
const MON=['янв','фев','мар','апр','ма','июн','июл','авг','сен','окт','ноя','дек'],
 when=t=>{const y=/(1[5-9]|20)\d\d/.exec(t||'');if(!y)return null;const m=MON.findIndex(x=>(t||'').toLowerCase().slice(0,y.index).includes(x));return +y[0]-(/^\s*до\s/i.test(t)?1:0)+(m<0?0:m/12)};
// Живому человеку остановки без года между двумя датами расставляем поровну: порядок известен, годы примерные
function guess(k){const a=P[k],Z=new Date().getFullYear(),r=a.route.filter(r=>GEO[r[0]]).map(r=>({r,y:when(r[1])}));if(!a.live)return r;
 for(let i=0;i<r.length;i++){if(r[i].y!=null)continue;let j=i;while(j<r.length&&r[j].y==null)j++;if(!i){i=j;continue}
  const lo=Math.max(r[i-1].y,i===1&&a.b?a.b+17:0),hi=j<r.length?r[j].y:Z,n=j-i+1;for(let q=i;q<j;q++){r[q].y=lo+Math.max(.1,hi-lo)*(q-i+1)/n;r[q].ap=1}i=j}return r}
function timeline(who){const Z=new Date().getFullYear(),stops=[],moves=[],lost=new Set();
 who.forEach((k,i)=>{const a=P[k],l=[];for(const {r,y,ap} of guess(k)){if(y==null)lost.add(r[0]);else l.push({k,i,y:Math.max(y,l.length?l[l.length-1].y+.05:0),p:r[0],w:ap?'Год уточняется.':r[1],t:r[2]||''})}
  // Год смерти неизвестен: считаем человека на месте только до последней известной даты
  const last=a.live?Z+1:a.d?a.d+1:Math.max(a.to||0,...l.flatMap(s=>(s.w.match(/\d{4}/g)||[]).map(Number)),...(a.life||[]).map(e=>+e[0]||0))+1;
  l.forEach((s,j)=>{const n=l[j+1];s.end=n?n.y:Math.max(last,s.y+1);if(n&&n.p!==s.p){const len=Math.min(.9,Math.max(.08,((l[j+2]?.y??n.y+9)-n.y)*.8));n.in=n.y+len;moves.push({k,i,a:s.p,b:n.p,y:n.y,len})}stops.push(s)})});
 stops.sort((a,b)=>a.y-b.y);const from=stops.length?Math.floor(stops[0].y):Z;
 return {stops,moves,lost:[...lost].filter(n=>!stops.some(s=>s.p===n)),from,to:Z,at(t){const seen={},here={};for(const s of stops)if((s.in||s.y)<=t){seen[s.p]=1;if(t<s.end)here[s.p]=(here[s.p]||0)+1}return {seen,here}}}}
function timeUI(box,who){const T=timeline(who);if(T.to-T.from<2)return false;
 box.innerHTML=`<div class="map"></div><div class="tm"><button class="go" id="tp">Пуск</button><div><input type="range" id="ty" min="${T.from}" max="${T.to}" step="1" value="${T.to}" aria-label="Год"><div class="tk" aria-hidden="true"></div></div><output id="to" for="ty"></output></div><div id="ti" class="ti" role="status"></div>`;
 const st=mapOf(box.firstChild,who,T),r=$('ty'),bt=$('tp'),pct=y=>(y-T.from)/(T.to-T.from)*100;let cur=T.to+.99,goal=cur,play=false,raf=0,prev=0,said='';
 const tk=box.querySelector('.tk');tk.innerHTML=[...new Set(T.moves.map(m=>Math.floor(m.y)))].map(y=>`<i style="left:${pct(y)}%"></i>`).join('')+`<span>${T.from}</span><span>${T.to}</span>`;
 const show=()=>{const y=Math.min(T.to,Math.floor(cur));st(99,cur);if(document.activeElement!==r||play)r.value=y;$('to').textContent=y;r.setAttribute('aria-valuetext',y+' год');
   const past=T.stops.filter(s=>s.y<=cur),ly=past.length?Math.floor(past[past.length-1].y):0,ev=past.filter(s=>Math.floor(s.y)===ly).slice(-3),e=[...ERAS].reverse().find(e=>y>=e[0]);
   const h=(e?`<span class="mut">${esc(e[1])}</span>`:'')+ev.map(s=>`<p><b>${esc(s.w)}</b> ${esc(P[s.k].n)}: ${esc(s.p)}${s.t?'. '+esc(s.t):''}</p>`).join('');if(h!==said){said=h;$('ti').innerHTML=h}},
  stop=()=>{play=false;bt.textContent='Пуск'},
  tick=n=>{raf=0;if(!box.isConnected||!bt.isConnected)return;const dt=Math.min(.05,(n-prev)/1000);prev=n;
   if(play){const slow=T.moves.some(m=>cur>=m.y-.05&&cur<m.y+m.len);cur+=dt*(slow?.45:7);if(cur>=T.to+.99){cur=goal=T.to+.99;stop()}}
   else{const d=goal-cur;cur=Math.abs(d)<.02?goal:cur+d*Math.min(1,dt*7)}
   show();if(play||cur!==goal)raf=requestAnimationFrame(tick)},
  run=()=>{if(!raf){prev=performance.now();raf=requestAnimationFrame(tick)}};
 r.oninput=()=>{stop();goal=+r.value+.99;if(matchMedia('(prefers-reduced-motion:reduce)').matches){cur=goal;show()}else run()};
 bt.onclick=()=>{if(play){goal=cur;stop();return}if(cur>=T.to+.9)cur=T.from;play=true;bt.textContent='Пауза';run()};
 if(T.lost.length)box.insertAdjacentHTML('beforeend',`<p class="mut" style="font-size:15px">Без года, поэтому не на ленте: ${T.lost.map(esc).join(', ')}.</p>`);
 show();return true}
// Карта с кнопкой «Показать путь»
function mapUI(box,who,mark=()=>{}){clearInterval(timer);if(who.length>1&&timeUI(box,who))return;box.innerHTML='<div class="map"></div><div class="cap"></div>';const st=mapOf(box.firstChild,who),cap=box.lastChild,s=who.length===1?P[who[0]].route.filter(r=>GEO[r[0]]):[];
 if(s.length<2){cap.innerHTML=`<p class="mut">${who.length>1?who.filter(mob).map((k,i)=>`<b style="color:${CL[i%CL.length]};margin-right:14px">${esc(P[k].n)}</b>`).join('')+'<br>Выберите человека, чтобы пройти его путь по шагам.':s.length?esc([s[0][0],s[0][1]].filter(Boolean).join(', ')):''}</p>`;return}
 const all=()=>{clearInterval(timer);st(99);mark(-1);cap.innerHTML=`<button class="go" data-m="1">Показать путь</button><p class="mut">${esc(s.map(x=>x[0]).join(' → '))}</p>`},
 go=i=>{if(!cap.isConnected){clearInterval(timer);return}st(i);mark(i);cap.innerHTML=`<button class="gh" data-m="0">Весь маршрут</button><p><b>${esc([s[i][1],s[i][0]].filter(Boolean).join(', '))}</b><br>${esc(s[i][2])}</p>`};
 cap.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;if(b.dataset.m==='0')return all();let i=0;go(0);clearInterval(timer);timer=setInterval(()=>{if(++i>=s.length)clearInterval(timer);else go(i)},2600)};all();return i=>{clearInterval(timer);go(i)}}

// Карта мест и маршрутов. Берёт людей из P (app.js), точки из world.js, контуры из land.js.
const my=y=>Math.log(Math.tan(Math.PI/4+y*Math.PI/360))*180/Math.PI,CL=['#ff7d66','#fff','#9fd0ff','#ffd27a'],rts=()=>ids().filter(k=>P[k].route?.some(r=>GEO[r[0]]));
// mob: места человека достаточно далеко друг от друга, чтобы рисовать маршрут
const mob=k=>{const g=(P[k].route||[]).map(r=>GEO[r[0]]).filter(Boolean);return g.some(a=>Math.hypot(a[0]-g[0][0],a[1]-g[0][1])>.4)};
let timer=0;
// Карта: el контейнер, who список людей. Возвращает step(i): показать путь до i-й остановки
function mapOf(el,who){let vx,vy,z,upto=99,W=el.clientWidth,H=el.clientHeight;
 const R=who.map((k,i)=>({c:CL[i%CL.length],i,s:P[k].route.filter(r=>GEO[r[0]])})),pts=[...new Set(R.flatMap(r=>r.s.map(s=>s[0])))],
 land=LAND.map(c=>c[1].map(r=>r.map(p=>[p[0],my(p[1])])));
 const xs=pts.map(p=>GEO[p][0]),ys=pts.map(p=>my(GEO[p][1]));
 vx=(Math.min(...xs)+Math.max(...xs))/2;vy=(Math.min(...ys)+Math.max(...ys))/2;
 z=Math.min(70,(W-(W<500?90:150))/(Math.max(...xs)-Math.min(...xs)||1),(H-110)/(Math.max(...ys)-Math.min(...ys)||1));
 el.innerHTML='<svg role="img" aria-label="Карта мест и переездов"></svg><div class="zm"><button data-z="-" aria-label="Дальше">−</button><button data-z="+" aria-label="Ближе">+</button></div>';
 const X=a=>(a[0]-vx)*z+W/2,Yy=a=>H/2-(my(a[1])-vy)*z,sv=el.firstChild;
 function dr(){let h=land.map(c=>`<path class="ld" d="${c.map(r=>'M'+r.map(p=>((p[0]-vx)*z+W/2).toFixed(1)+' '+(H/2-(p[1]-vy)*z).toFixed(1)).join('L')+'Z').join('')}"/>`).join('');
  for(const n in LANDN)if(!pts.includes(n))h+=`<text class="cn" x="${X(LANDN[n])}" y="${Yy(LANDN[n])}">${n}</text>`;
  for(const r of R)r.s.slice(1,upto+1).forEach((s,j)=>{const a=GEO[r.s[j][0]],b=GEO[s[0]],x1=X(a),y1=Yy(a),x2=X(b),y2=Yy(b),d=Math.hypot(x2-x1,y2-y1);if(d<14)return;
   const k=.16+.1*r.i,cx=(x1+x2)/2+(y2-y1)*k,cy=(y1+y2)/2-(x2-x1)*k,q=Math.atan2(y2-cy,x2-cx),ex=x2-9*Math.cos(q),ey=y2-9*Math.sin(q),w=t=>`${(ex-11*Math.cos(q+t)).toFixed(1)} ${(ey-11*Math.sin(q+t)).toFixed(1)}`;
   h+=`<path class="rl" stroke="${r.c}" ${upto<99&&j<upto-1?'opacity=".45"':''} d="M${x1} ${y1}Q${cx} ${cy} ${ex} ${ey}M${w(.5)}L${ex} ${ey}L${w(-.5)}"/>`});
  const cur=upto<99?R[0].s[upto][0]:0,cl=[];for(const p of pts){const x=X(GEO[p]),y=Yy(GEO[p]),c=cl.find(c=>Math.hypot(c.x-x,c.y-y)<30);c?c.n.push(p):cl.push({x,y,n:[p]})}
  for(const c of cl){const on=c.n.includes(cur),ap=c.n.every(n=>GEO[n][2]),l=c.x>W*.62;h+=`<circle cx="${c.x}" cy="${c.y}" r="${on?9:6.5}" fill="${on?'#c5301f':ap?'#16291f':'#fff'}" stroke="#fff" stroke-width="2.5" ${ap?'stroke-dasharray="4 3"':''}/>`+c.n.map((n,i)=>`<text class="pl" x="${c.x+(l?-14:14)}" y="${c.y+5+(i-(c.n.length-1)/2)*18}" text-anchor="${l?'end':'start'}">${n}</text>`).join('')}
  sv.innerHTML=h}
 const zm=f=>{z=Math.min(700,Math.max(5,z*f));dr()},pt=new Map();
 el.onclick=e=>{const b=e.target.closest('[data-z]');if(b)zm(b.dataset.z==='+'?1.6:1/1.6)};
 el.onpointerdown=e=>{if(e.target.closest('button'))return;pt.set(e.pointerId,[e.clientX,e.clientY]);el.setPointerCapture(e.pointerId)};
 el.onpointermove=e=>{const o=pt.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];
  if(pt.size>1){const q=[...pt].find(p=>p[0]!==e.pointerId)[1],f=Math.hypot(n[0]-q[0],n[1]-q[1])/(Math.hypot(o[0]-q[0],o[1]-q[1])||1);z=Math.min(700,Math.max(5,z*f))}else{vx-=(n[0]-o[0])/z;vy+=(n[1]-o[1])/z}
  pt.set(e.pointerId,n);dr()};
 el.onpointerup=el.onpointercancel=e=>pt.delete(e.pointerId);
 const ro=new ResizeObserver(()=>{if(el.clientWidth){W=el.clientWidth;H=el.clientHeight;dr()}});ro.observe(el);dr();
 return i=>{upto=i;dr()}}
// Карта с кнопкой «Показать путь»
function mapUI(box,who){clearInterval(timer);box.innerHTML='<div class="map"></div><div class="cap"></div>';const st=mapOf(box.firstChild,who),cap=box.lastChild,s=who.length===1?P[who[0]].route.filter(r=>GEO[r[0]]):[];
 if(s.length<2){cap.innerHTML=`<p class="mut">${who.length>1?who.filter(mob).map((k,i)=>`<b style="color:${CL[i%CL.length]};margin-right:14px">${esc(P[k].n)}</b>`).join('')+'<br>Выберите человека, чтобы пройти его путь по шагам.':s.length?esc(s[0][0]+', '+s[0][1]):''}</p>`;return}
 const all=()=>{clearInterval(timer);st(99);cap.innerHTML=`<button class="go" data-m="1">Показать путь</button><p class="mut">${esc(s.map(x=>x[0]).join(' → '))}</p>`},
 go=i=>{if(!cap.isConnected){clearInterval(timer);return}st(i);cap.innerHTML=`<button class="gh" data-m="0">Весь маршрут</button><p><b>${esc(s[i][1])}, ${esc(s[i][0])}</b><br>${esc(s[i][2])}</p>`};
 cap.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;if(b.dataset.m==='0')return all();let i=0;go(0);clearInterval(timer);timer=setInterval(()=>{if(++i>=s.length)clearInterval(timer);else go(i)},2600)};all()}

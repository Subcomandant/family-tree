// Всё общение с базой. Остальной код о ней ничего не знает.
const DB=(()=>{let c,key='';
 // Ключ семейной ссылки: приходит после #family-, запоминается в этом браузере и сразу убирается из адресной строки
 try{const m=/^#family-([a-z0-9]{32,80})$/.exec(location.hash);if(m){localStorage.setItem('family',m[1]);history.replaceState(null,'',location.pathname+location.search)}key=localStorage.getItem('family')||''}catch{}
 addEventListener('hashchange',()=>{if(location.hash.startsWith('#family-'))location.reload()});
 const fx=(u,o={})=>{if(key&&/\/(rest|storage)\/v1\//.test(String(u.url||u))){const h=new Headers(o.headers);h.set('x-family-key',key);o={...o,headers:h}}return fetch(u,o)};
 const ok=r=>{if(r.error)throw r.error;return r.data},
 pack=p=>{const {id,live,photo,at,img,urls,...data}=p;return {id,living:!!live,photo:photo||null,data}};
 return {
  ready:!!(SITE.url&&SITE.key),
  async load(){c=c||supabase.createClient(SITE.url,SITE.key,{auth:{flowType:'pkce'},global:{fetch:fx}});
   const {data:{session}}=await c.auth.getSession(),t=ok(await c.rpc('tree')),all=p=>[p.photo,...(p.gal||[]).map(g=>g[0])].filter(Boolean),ph=[...new Set(t.people.flatMap(all))];
   if(ph.length){const u=ok(await c.storage.from('photos').createSignedUrls(ph,21600));const m=Object.fromEntries(u.map(x=>[x.path,x.signedUrl]));for(const p of t.people){p.img=m[p.photo];p.urls=Object.fromEntries(all(p).map(x=>[x,m[x]]))}}
   let dead=false;if(key&&!t.role&&!session){dead=true;key='';try{localStorage.removeItem('family')}catch{}}
   return {...t,email:session?.user?.email||'',dead}},
  // Кнопка Google: вход по подписанному токену, секретный ключ сайту не нужен. Google получает хеш nonce, база сверяет его с исходным.
  async google(el,done,fail){
   if(!window.google?.accounts)await new Promise((y,n)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client?hl=ru';s.onload=y;s.onerror=n;document.head.append(s)});
   const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''),nonce=hex(crypto.getRandomValues(new Uint8Array(24))),
    hash=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(nonce)));
   google.accounts.id.initialize({client_id:SITE.google,nonce:hash,callback:r=>c.auth.signInWithIdToken({provider:'google',token:r.credential,nonce}).then(x=>x.error?fail(x.error):done(),fail)});
   google.accounts.id.renderButton(el,{theme:'outline',size:'large',shape:'pill',text:'signin_with',locale:'ru',width:280})},
  async mail(email){ok(await c.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname}}))},
  async out(){await c.auth.signOut({scope:'local'})},
  async add(p){ok(await c.from('people').insert(pack(p)))},
  // Правка проходит, только если карточку никто не изменил с тех пор, как её открыли
  async save(p){const {id,...r}=pack(p),d=ok(await c.from('people').update(r).eq('id',id).eq('updated_at',p.at).select('id'));if(!d.length)throw Error('conflict')},
  async del(id){const d=ok(await c.from('people').delete().eq('id',id).select('id'));if(!d.length)throw Error('conflict')},
  async upload(id,blob){const path=id+'/'+crypto.randomUUID()+'.jpg';ok(await c.storage.from('photos').upload(path,blob,{contentType:'image/jpeg'}));return path},
  async history(id){let q=c.from('history').select('*').order('id',{ascending:false}).limit(30);if(id)q=q.eq('person_id',id);return ok(await q)},
  async restore(h){const r={living:h.living,data:h.data,photo:h.photo};ok(await c.from('people').upsert({id:h.person_id,...r}))},
  async family(act){return ok(await c.rpc('family_link',{act}))},
  async members(){return ok(await c.from('members').select('*').order('email'))},
  async setMember(m){ok(await c.from('members').upsert(m))},
  async delMember(e){ok(await c.from('members').delete().eq('email',e))}}})();

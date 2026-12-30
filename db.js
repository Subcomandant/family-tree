// Всё общение с базой. Остальной код о ней ничего не знает.
const DB=(()=>{let c;const ok=r=>{if(r.error)throw r.error;return r.data},
 pack=p=>{const {id,live,photo,at,img,...data}=p;return {id,living:!!live,photo:photo||null,data}};
 return {
  ready:!!(SITE.url&&SITE.key),
  async load(){c=c||supabase.createClient(SITE.url,SITE.key,{auth:{flowType:'pkce'}});
   const {data:{session}}=await c.auth.getSession(),t=ok(await c.rpc('tree')),ph=t.people.filter(p=>p.photo).map(p=>p.photo);
   if(ph.length){const u=ok(await c.storage.from('photos').createSignedUrls(ph,21600));for(const p of t.people)p.img=u.find(x=>x.path===p.photo)?.signedUrl}
   return {...t,email:session?.user?.email||''}},
  async google(){ok(await c.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}}))},
  async mail(email){ok(await c.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname}}))},
  async out(){await c.auth.signOut({scope:'local'})},
  async add(p){ok(await c.from('people').insert(pack(p)))},
  // Правка проходит, только если карточку никто не изменил с тех пор, как её открыли
  async save(p){const {id,...r}=pack(p),d=ok(await c.from('people').update(r).eq('id',id).eq('updated_at',p.at).select('id'));if(!d.length)throw Error('conflict')},
  async del(id){const d=ok(await c.from('people').delete().eq('id',id).select('id'));if(!d.length)throw Error('conflict')},
  async upload(id,blob){const path=id+'/'+crypto.randomUUID()+'.jpg';ok(await c.storage.from('photos').upload(path,blob,{contentType:'image/jpeg'}));return path},
  async history(id){let q=c.from('history').select('*').order('id',{ascending:false}).limit(30);if(id)q=q.eq('person_id',id);return ok(await q)},
  async restore(h){const r={living:h.living,data:h.data,photo:h.photo};ok(await c.from('people').upsert({id:h.person_id,...r}))},
  async members(){return ok(await c.from('members').select('*').order('email'))},
  async setMember(m){ok(await c.from('members').upsert(m))},
  async delMember(e){ok(await c.from('members').delete().eq('email',e))}}})();

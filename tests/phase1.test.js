const {test}=require('node:test');
const assert=require('node:assert/strict');
const c=require('../phase1-core');
const {reorder}=require('../phase1-ai');
const gem={lat:8.7,lng:76.8};
test('GPS proximity, invalid coordinates and accuracy',()=>{
 assert.equal(c.nearby(gem,{...gem,accuracy:20}),true);
 assert.equal(c.nearby(gem,{lat:8.71,lng:76.8,accuracy:20}),false);
 assert.equal(c.nearby(gem,{...gem,accuracy:201}),false);
 assert.equal(c.nearby(gem,{...gem,accuracy:-1}),false);
 assert.equal(c.nearby(gem,{...gem,lat:'8.7',accuracy:20}),false);
 assert.equal(c.coord(91,0),false);
});
const report={status:'open',crowd:'low',road:'good',parking:'available',fee:0,currency:'INR'};
test('reports reject invalid values and permit zero fee',()=>{
 assert.deepEqual(c.validateReport(report),report);
 assert.equal(c.validateReport({...report,fee:-1}),null);
 assert.equal(c.validateReport({...report,status:'fake'}),null);
 assert.equal(c.validateReport({...report,fee:'0'}),null);
 assert.equal(c.validateReport({status:'unknown',crowd:'unknown',road:'unknown',parking:'unknown'}),null);
});
test('report summary preserves conflicting observations and unknowns',()=>{
 const a=c.summarize([{...report,updatedAt:'now'},{...report,status:'closed',crowd:'unknown',fee:null}]);
 assert.deepEqual(a.fields.status,{open:1,closed:1});assert.deepEqual(a.fields.crowd,{low:1});assert.equal(a.fees[0].amount,0);assert.equal(a.windowHours,48);
 assert.equal(c.summarize([]).updatedAt,null);
});
test('passport XP, badges and districts',()=>{
 const p=c.progress(Array.from({length:5},()=>({cat:'Nature',district:'Kollam',state:'Kerala',country:'India'})),2);
 assert.equal(p.xp,300);assert.equal(p.level,2);assert.equal(p.nextLevelXp,200);assert.equal(p.districts,1);assert.equal(p.badges.find(b=>b.name==='Nature Lover').unlocked,true);
});
test('AI cannot invent IDs or duplicate results',()=>assert.deepEqual(reorder(['a','b','c'],['invented','b','b']),['b','a','c']));
test('route registration, duplicate check-in, user ownership and report validation with mock storage',async()=>{
 const routes={};const app={};for(const verb of ['get','post','delete'])app[verb]=(p,...f)=>routes[verb+' '+p]=f.at(-1);
 const visits=new Map(),id='123456789012345678901234';let reportWrites=0;
 const mongoose={Schema:class{},models:{},model:(name)=>name.endsWith('Visit')?{updateOne:async(q,u)=>{if(visits.has(q._id))return{upsertedCount:0};visits.set(q._id,u.$setOnInsert);return{upsertedCount:1};}}:name.endsWith('Report')?{updateOne:async()=>{reportWrites++;}}:{}};
 const Gem={findById:()=>({lean:async()=>({...gem,_id:id,safety:{lvl:'low'},title:'Sample'})})};
 require('../phase1')({app,mongoose,Gem,firebaseAuth:()=>{}});
 const call=async(path,body,user='userA')=>{let code=200,output;const res={status(n){code=n;return this},json(v){output=v;return this}};await routes[path]({params:{id},body,dbUser:{_id:user}},res);return{code,output};};
 const key='post /api/phase1/checkin/:id',body={...gem,accuracy:25};
 assert.equal((await call(key,body)).output.newVisit,true);assert.equal((await call(key,body)).output.newVisit,false);assert.equal((await call(key,body,'userB')).output.newVisit,true);assert.equal((await call(key,{...body,accuracy:300})).code,400);
 assert.equal((await call('post /api/phase1/conditions/:id',{...body,...report,fee:-2})).code,400);assert.equal(reportWrites,0);assert.equal((await call('post /api/phase1/conditions/:id',{...body,...report})).code,200);assert.equal(reportWrites,1);
});
test('AI configuration status exposes no secrets, and ranking requires consent',async()=>{
 const keys=['HG_ENABLE_AI','GROQ_API_KEY','GROQ_MODEL'];const before=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 const routes={};const app={get:(p,fn)=>routes[p]=fn,post:(p,auth,fn)=>routes[p]=fn};
 require('../phase1-ai')({app,Gem:{find(){throw Error('No candidate lookup without consent');}},firebaseAuth:()=>{},prefix:'/api/phase1'});
 const call=async(p,body)=>{let data,cache;const res={set(k,v){if(k==='Cache-Control')cache=v;return this},json(v){data=v;return this},status(){return this}};await routes['/api/phase1/assistant/'+p]({body},res);return{data,cache};};
 try{
  keys.forEach(k=>delete process.env[k]);
  assert.deepEqual(await call('status'),{data:{available:false},cache:'no-store'});
  process.env.HG_ENABLE_AI='true';process.env.GROQ_API_KEY='test-not-real';
  assert.equal((await call('status')).data.available,false);
  process.env.GROQ_MODEL='test-model';
  assert.deepEqual(await call('status'),{data:{available:true},cache:'no-store'});
  const ids=['123456789012345678901234'];
  assert.deepEqual((await call('rank',{query:'Waterfalls',ids,consent:false})).data,{mode:'local',ids});
 }finally{for(const k of keys){if(before[k]===undefined)delete process.env[k];else process.env[k]=before[k];}}
});

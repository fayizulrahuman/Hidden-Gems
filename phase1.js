'use strict';
// Additive routes. Uses the existing Firebase middleware and Gem model.
const core = require('./phase1-core');
module.exports = function registerPhase1({app,mongoose,Gem,firebaseAuth}) {
  const {Schema} = mongoose;
  const model = (name, schema) => mongoose.models[name] || mongoose.model(name,new Schema(schema,{versionKey:false}));
  const Visit = model('HGPhase1Visit',{_id:String,userId:{type:String,index:true},gemId:{type:String,index:true},title:String,cat:String,district:String,state:String,country:String,createdAt:Date});
  const Report = model('HGPhase1Report',{_id:String,userId:{type:String,index:true},gemId:{type:String,index:true},status:String,crowd:String,road:String,parking:String,fee:Number,currency:String,updatedAt:Date});
  const Collection = model('HGPhase1Collection',{_id:String,userId:{type:String,index:true},name:String,gems:[String],updatedAt:Date});
  const prefix='/api/phase1';
  require('./phase1-ai')({app,Gem,firebaseAuth,prefix});
  const auth=firebaseAuth;
  const uid=req=>String(req.dbUser._id);
  const validId=id=>typeof id==='string' && /^[a-f0-9]{24}$/i.test(id);
  const error=(res,status,message)=>res.status(status).json({error:message});
  const wrap=fn=>async(req,res)=>{try{await fn(req,res)}catch(e){console.error('Phase 1:',e.message);error(res,500,'Unable to complete this request. Try again.')}};
  const gemFor=async(req,res)=>{if(!validId(req.params.id)){error(res,400,'Invalid destination');return null;}const g=await Gem.findById(req.params.id).lean();if(!g){error(res,404,'Destination not found');return null;}return g;};
  app.get(prefix+'/health',(_,res)=>res.json({ok:true,version:1}));
  app.get(prefix+'/conditions/:id',auth,wrap(async(req,res)=>{
    const g=await gemFor(req,res);if(!g)return;
    const reports=await Report.find({gemId:String(g._id),updatedAt:{$gte:new Date(Date.now()-48*3600000)}}).sort({updatedAt:-1}).limit(100).lean();
    res.json(core.summarize(reports));
  }));
  app.post(prefix+'/conditions/:id',auth,wrap(async(req,res)=>{
    const g=await gemFor(req,res);if(!g)return;
    const b=req.body||{},data=core.validateReport(b);if(!data)return error(res,400,'Select valid conditions and fee');
    if(!core.nearby(g,b))return error(res,400,'A location reading within 500 m, with accuracy of 200 m or better, is required.');
    const id=uid(req)+':'+String(g._id),now=new Date();
    try{await Report.updateOne({_id:id,$or:[{updatedAt:{$lte:new Date(now-10*60000)}},{updatedAt:{$exists:false}}]},{$set:{...data,userId:uid(req),gemId:String(g._id),updatedAt:now}},{upsert:true});}
    catch(e){if(e.code===11000)return error(res,429,'You can update this report every 10 minutes.');throw e;}
    res.json({ok:true});
  }));
  app.post(prefix+'/checkin/:id',auth,wrap(async(req,res)=>{
    const g=await gemFor(req,res);if(!g)return;
    if(g.safety?.lvl!=='low')return error(res,400,'Check-ins are only available for destinations marked low risk.');
    if(!core.nearby(g,req.body||{}))return error(res,400,'A location reading within 500 m, with accuracy of 200 m or better, is required.');
    const id=uid(req)+':'+String(g._id);
    let result;
    try { result=await Visit.updateOne({_id:id},{$setOnInsert:{userId:uid(req),gemId:String(g._id),title:g.title,cat:g.cat,district:g.district,state:g.state,country:g.country,createdAt:new Date()}},{upsert:true}); } catch(e) { if(e.code===11000)return res.json({ok:true,newVisit:false}); throw e; }
    res.json({ok:true,newVisit:result.upsertedCount===1});
  }));
  app.get(prefix+'/passport',auth,wrap(async(req,res)=>{
    const userId=uid(req),visits=await Visit.find({userId}).sort({createdAt:-1}).lean();
    const contributions=await Gem.countDocuments({authorId:userId});
    res.json({...core.progress(visits,contributions),visits:visits.map(({gemId,title,cat,district,state,country,createdAt})=>({gemId,title,cat,district,state,country,createdAt}))});
  }));
  app.get(prefix+'/collections',auth,wrap(async(req,res)=>res.json(await Collection.find({userId:uid(req)}).sort({updatedAt:-1}).select('-userId').lean())));
  app.post(prefix+'/collections',auth,wrap(async(req,res)=>{
    const name=typeof req.body?.name==='string'?req.body.name.trim():'';
    const ids=req.body?.gems;
    if(!name||name.length>60||!Array.isArray(ids)||ids.length>50||!ids.every(validId))return error(res,400,'Enter a name and select up to 50 valid destinations.');
    const gems=[...new Set(ids)];if(await Gem.countDocuments({_id:{$in:gems}})!==gems.length)return error(res,400,'A selected destination no longer exists.');
    const id=uid(req)+':'+name.toLowerCase();
    if(!await Collection.exists({_id:id}) && await Collection.countDocuments({userId:uid(req)})>=20)return error(res,400,'Maximum 20 collections.');
    await Collection.updateOne({_id:id,userId:uid(req)},{$set:{name,gems,updatedAt:new Date()}},{upsert:true});res.json({ok:true});
  }));
  app.delete(prefix+'/collections',auth,wrap(async(req,res)=>{
    const name=typeof req.body?.name==='string'?req.body.name.trim():'';if(!name||name.length>60)return error(res,400,'Invalid collection');
    await Collection.deleteOne({_id:uid(req)+':'+name.toLowerCase(),userId:uid(req)});res.json({ok:true});
  }));
};

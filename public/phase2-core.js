/* Pure helpers shared by the browser and tests. */
(function(root,factory){const core=factory();if(typeof module==='object'&&module.exports)module.exports=core;else root.HG2Core=core;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const valid=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&Math.abs(p.lat)<=90&&Math.abs(p.lng)<=180;
const rad=x=>x*Math.PI/180;
function distance(a,b){if(!valid(a)||!valid(b))return Infinity;const h=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lng-a.lng)/2)**2;return 12742*Math.asin(Math.sqrt(Math.min(1,h)));}
function bearing(a,b){const d=rad(b.lng-a.lng),y=Math.sin(d)*Math.cos(rad(b.lat)),x=Math.cos(rad(a.lat))*Math.sin(rad(b.lat))-Math.sin(rad(a.lat))*Math.cos(rad(b.lat))*Math.cos(d);return (Math.atan2(y,x)*180/Math.PI+360)%360;}
const eligible=g=>valid(g)&&['low','moderate'].includes(g.safety?.lvl);
const nearest=(p,items,r)=>items.filter(eligible).map(g=>({g,d:distance(p,g),b:bearing(p,g)})).filter(x=>x.d<=r).sort((a,b)=>a.d-b.d);
const districts=['Thiruvananthapuram','Kollam','Pathanamthitta','Alappuzha','Kottayam','Idukki','Ernakulam','Thrissur','Palakkad','Malappuram','Kozhikode','Wayanad','Kannur','Kasaragod'];
const aliases={trivandrum:'thiruvananthapuram',quilon:'kollam',alleppey:'alappuzha',calicut:'kozhikode',kasargod:'kasaragod',trichur:'thrissur',palghat:'palakkad',cannanore:'kannur'};
const norm=s=>String(s||'').trim().toLowerCase();
function districtProgress(visits){const found=new Set(visits.filter(v=>norm(v.state)==='kerala').map(v=>aliases[norm(v.district)]||norm(v.district)));return districts.map(name=>({name,visited:found.has(norm(name))}));}
function osmResults(elements,origin,r){const seen=new Set();return elements.flatMap(x=>{const t=x.tags||{},p={lat:x.lat??x.center?.lat,lng:x.lon??x.center?.lon};if(!valid(p)||!t.name||['private','no'].includes(t.access)||['private','no'].includes(t.foot))return [];const d=distance(origin,p),id=`${x.type}/${x.id}`;if(d>r||seen.has(id))return [];seen.add(id);return [{...p,id,title:String(t.name).slice(0,160),cat:String(t.waterway||t.natural||t.tourism||t.historic||t.amenity||t.leisure||'attraction'),d,access:t.access||'unknown'}];}).sort((a,b)=>a.d-b.d).slice(0,60);}
function order(origin,items){const left=items.filter(eligible).slice(),out=[];let p=origin;while(left.length){left.sort((a,b)=>distance(p,a)-distance(p,b));p=left.shift();out.push(p);}return out;}
function estimate(route,visitMin,people,mileage,fuel,food,fees){if(![route.distance,route.duration,visitMin,people,mileage,fuel,food,fees].every(Number.isFinite)||route.distance<0||route.duration<0||visitMin<0||people<1||mileage<=0||fuel<0||food<0||fees<0)throw Error('Invalid trip inputs');const km=route.distance/1000,minutes=route.duration/60+visitMin,cost=km/mileage*fuel+people*food+fees;return {km,minutes,cost,perPerson:cost/people};}
function weekStart(now=new Date()){const d=new Date(now);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d;}
function recommendations(items,favs){const cats=new Set(items.filter(g=>favs.includes(String(g.id))).map(g=>g.cat));return items.filter(g=>eligible(g)&&!favs.includes(String(g.id))).map(g=>({g,score:(cats.has(g.cat)?2:0)+Math.min(1,(g.verifs?.length||0)/3)})).sort((a,b)=>b.score-a.score).map(x=>x.g);}
return {valid,distance,bearing,eligible,nearest,districtProgress,osmResults,order,estimate,weekStart,recommendations};});

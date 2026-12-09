const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../public/phase1.js'),'utf8');
// Expose the production search helpers without mounting the browser UI.
const script=code.slice(0,code.indexOf('new MutationObserver(mount)'))+'globalThis.helpers={resolveArea,matchesArea,parseQuery,searchResults,moods,txt};})();';
const context={esc:String,document:{querySelector:()=>({})},km:()=>7};
vm.runInNewContext(script,context);
const {resolveArea,matchesArea,parseQuery,searchResults,moods,txt}=context.helpers;
const listings=[{id:'a',title:'Rajathottam',district:' Kollam  ',state:'Kerala',country:'India',cat:'Viewpoint',safety:{lvl:'low'},lat:8.9,lng:76.7},{id:'b',title:'Meenmutty Waterfalls',district:'Thiruvananthapuram',state:'Kerala',country:'India',desc:'A peaceful place near Kollam',cat:'Nature',safety:{lvl:'moderate'},lat:8.7,lng:76.8}];
test('Kollam query uses normalized district and ignores description mentions',()=>{const a=resolveArea('Peaceful places in Kollam',listings);assert.equal(a.label,'Kollam');assert.equal(a.key,'district');assert.equal(matchesArea(listings[0],a),true);assert.equal(matchesArea(listings[1],a),false);const r=searchResults(listings.filter(g=>matchesArea(g,a)),null,null,g=>moods.peaceful.test(txt(g)));assert.equal(r.matches.length,1);assert.equal(r.matches[0].id,'a');assert.equal(r.other.length,0);});
test('district takes priority over state and aliases are recognized',()=>{assert.equal(resolveArea('places in Kollam, Kerala',listings).key,'district');assert.equal(resolveArea('places in Trivandrum',listings).n,'thiruvananthapuram');});
test('known district without listings produces no matches',()=>{const a=resolveArea('places in Idukki',listings);assert.equal(listings.filter(g=>matchesArea(g,a)).length,0);});
test('explicit unknown area does not fall back to all areas',()=>{const a=resolveArea('places in Atlantis',listings);assert.equal(a.n,'atlantis');assert.equal(listings.filter(g=>matchesArea(g,a)).length,0);});
test('nearby, distance and time searches do not create an area',()=>{for(const q of ['Waterfalls nearby','Places within 50 km','Places near me','Places in the evening'])assert.equal(resolveArea(q,listings),null,q);assert.equal(parseQuery('places within 50 km under ₹500').radius,50);});
test('manual override limits the geographic scope',()=>{const a=resolveArea('peaceful places in Kollam',listings,'Thiruvananthapuram');assert.equal(matchesArea(listings[1],a),true);assert.equal(matchesArea(listings[0],a),false);});
test('moderate-risk destinations remain visible',()=>{const a=resolveArea('waterfalls in Trivandrum',listings);const r=searchResults(listings.filter(g=>matchesArea(g,a)),null,null,()=>true);assert.equal(r.matches.length,1);assert.equal(r.matches[0].id,'b');});

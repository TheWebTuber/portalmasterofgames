// Lightweight DOM contract tests, not a claim of browser rendering verification.
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.hidden=false;this.disabled=false;this.value='';this.checked=true;this.dataset={};this.style={setProperty(){}};this.className='';this.textContent='';this.attrs={};this.classList={add:()=>{},remove:()=>{},toggle:()=>{}};}
 append(...items){this.children.push(...items);}replaceChildren(...items){this.children=items;}setAttribute(k,v){this.attrs[k]=v;}focus(){}scrollIntoView(){}click(){if(!this.disabled)return this.onclick?.();}
}
function app(motion = false, { location, roomServer = "" } = {}) {
 const html = fs.readFileSync(__dirname + "/../../fools-stage-instant.html", "utf8");
 const ids = {};
 for (const [, id] of html.matchAll(/id="([^"]+)"/g)) {
   const element = new Element("div");
   element.id = id;
   ids[id] = element;
 }
 ids.mode.value = "local";
 ids.effects.checked = motion;
 ids["fast-speed"].checked = false;
 ids["room-server"].content = roomServer;
 const nav = ["play", "online", "characters", "portal", "rules"].map(id => {
   const item = new Element("button");
   item.dataset.view = id;
   return item;
 });
 const timers = new Map();
 let sequence = 0;
 const document={body:new Element('body'),getElementById:id=>{if(!ids[id])throw Error('Missing HTML ID '+id);return ids[id];},createElement:t=>new Element(t),querySelectorAll:s=>s==='[data-view]'?nav:s==='.view'?nav.map(n=>ids[n.dataset.view]):[]};
 const delays=new Map();
 const storage=new Map(),context=vm.createContext({document,location,window:{addEventListener(){}},navigator:{onLine:true},matchMedia:()=>({matches:false}),crypto,structuredClone,TextEncoder,Blob,URL,URLSearchParams,confirm:()=>true,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},setTimeout:(fn,delay)=>{timers.set(++sequence,fn);delays.set(sequence,delay);return sequence;},clearTimeout:id=>{timers.delete(id);delays.delete(id);}});
 for(const name of ['data','characters','engine','reader','portal','d20-animation','online','ui'])vm.runInContext(fs.readFileSync(__dirname+'/../src/'+name+'.js','utf8'),context);
 return {ids,nav,context,storage,timers,delays};
}

test("Private Duel directs the PMOG page to the hosted game and opens the lobby there", () => {
  const gameUrl = "https://fools-stage-instant-online.creatorpromote.com/fools-stage-instant";
  const destinations = [];
  const pmogLocation = new URL("https://pmog.creatorpromote.com/fools-stage-instant");
  pmogLocation.assign = url => destinations.push(url);
  const pmog = app(false, { location: pmogLocation });
  pmog.nav.find(button => button.dataset.view === "online").click();
  assert.deepEqual(destinations, [gameUrl]);

  const hostedLocation = new URL(gameUrl);
  hostedLocation.assign = pmogLocation.assign;
  const hosted = app(false, { location: hostedLocation, roomServer: "same-origin" });
  hosted.nav.find(button => button.dataset.view === "online").click();
  assert.equal(hosted.ids.online.hidden, false);
  assert.equal(hosted.ids.play.hidden, true);
  assert.deepEqual(destinations, [gameUrl]);
});

test('local UI duel renders kits, completes, rematches and saves without hardware',async()=>{
 const {ids,storage,context}=app();vm.runInContext('Math.random = () => 0.25',context);assert.equal(ids.cast.children.length,2);await ids.start.click();assert.equal(ids.arena.hidden,false);assert.equal(ids.casting.hidden,true);assert.equal(ids.actions.children.length,7);assert.match(ids.log.children[0].textContent,/Heads.*Player 1/);
 let steps=0;while(!ids.result.children.length&&steps++<120){const attack=ids.actions.children.find(b=>b.dataset.action==='attack');assert.equal(attack.disabled,false);await attack.click();}
 assert.ok(steps<=120);assert.ok(ids.result.children.length);assert.equal(ids.performance.children.length,2);
 assert.ok(ids.collection.children.some(row=>row.children.some(c=>String(c.textContent).includes('Progress pending'))));
 const row=ids.collection.children[0];await row.children.find(c=>c.textContent==='Save locally').click();assert.ok(storage.get('fsi.characters.v1'));
 vm.runInContext('Math.random = () => 0.75',context);
 const oldResult=ids.result.children.find(c=>c.textContent==='Encore · rematch');await oldResult.click();assert.equal(ids.result.children.length,0);assert.equal(ids.performance.children.length,1);assert.match(ids.log.children[0].textContent,/Tails.*Player 2/);
 await ids.forfeit.click();assert.equal(ids.arena.hidden,true);assert.equal(ids.casting.hidden,false);
});
test('AI UI schedules a turn, disables player input, then returns control',async()=>{
 const {ids,timers,context}=app();vm.runInContext('Math.random = () => 0.75',context);ids.mode.value='ai';await ids.start.click();assert.ok(ids.actions.children.every(b=>b.disabled));assert.equal(timers.size,1);
 const fn=[...timers.values()][0];await fn();assert.ok(ids.actions.children.some(b=>!b.disabled));assert.equal(ids.performance.children.length,1);
});
test('portal UI loads once and remains playable after removal and disconnect',async()=>{
 const {ids}=app();await ids.connect.click();ids.tag.value='0';await ids.present.click();await ids.scan.click();assert.match(ids.notice.textContent,/remove your character/);await ids.remove.click();await ids.disconnect.click();await ids.start.click();assert.equal(ids.arena.hidden,false);assert.match(ids['reader-status'].textContent,/disconnected/);
});
test("normal and fast scenes use different timings and reject repeated clicks", async () => {
  for (const speed of [1, 2]) {
    const { ids, context, timers, delays } = app(true);
    vm.runInContext("Math.random = () => 0.25", context);
    ids.mode.value = "ai";
    ids["fast-speed"].checked = speed === 2;
    const pending = () => [...timers][0];
    await ids.start.click();
    assert.equal(delays.get(pending()[0]), speed === 2 ? 600 : 1680);
    assert.equal(ids.log.children.length, 0);
    pending()[1]();
    assert.equal(ids.log.children.length, 1);
    const strike = ids.actions.children.find(button => button.dataset.action === "attack");
    await strike.click();
    await strike.onclick(); // Bypass the disabled control to exercise the handler guard.
    assert.equal(delays.get(pending()[0]), speed === 2 ? 480 : 1480);
    assert.equal(ids.log.children.length, 1);
    pending()[1]();
    assert.equal(ids.log.children.length, 2);
    assert.equal(delays.get(pending()[0]), speed === 2 ? 425 : 1050);
  }
});

test("stopping motion reveals a pending result and abandoning cancels a roll", async () => {
  const { ids, context, timers } = app(true);
  vm.runInContext("Math.random = () => 0.25", context);
  await ids.start.click();
  ids.effects.checked = false;
  ids.effects.onchange();
  assert.match(ids.log.children[0].textContent, /Heads/);
  assert.equal(timers.size, 0);
  ids.effects.checked = true;
  ids.effects.onchange();
  await ids.actions.children.find(button => button.dataset.action === "attack").click();
  const delayedReveal = [...timers.values()][0];
  await ids.forfeit.click();
  delayedReveal();
  assert.equal(timers.size, 0);
  assert.equal(ids.arena.hidden, true);
  assert.equal(ids.log.children.length, 1);
});

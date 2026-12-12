const {test}=require('node:test');const assert=require('node:assert/strict');
for(const name of ['data','characters','engine','reader'])require('../src/'+name+'.js');
const make = id => FSI.createCharacter(id);
const battle = (a, b, toss = 0) => FSI.newBattle([make(a), make(b)], "duel", () => toss);
const act=(b,id,rng=()=>.6)=>FSI.act(b,b.turn,id,FSI.abilities[id].target==='self'?b.turn:1-b.turn,rng);
test("the coin selects either seat once and play alternates after it", () => {
  const saves = [make("alias"), make("corvin")];
  for (const [toss, face, seat] of [[0.499, "Heads", 0], [0.5, "Tails", 1]]) {
    let flips = 0;
    const opening = FSI.newBattle(saves, "duel", () => { flips++; return toss; });
    assert.equal(opening.turn, seat);
    assert.equal(opening.openingCoin, face);
    assert.match(opening.log[0], new RegExp(`Player ${seat + 1}`));
    const next = act(opening, "pass");
    assert.equal(next.turn, 1 - seat);
    assert.equal(next.openingCoin, face);
    assert.equal(flips, 1);
  }
});
test('focus increases preview and damage, consumed on hit and miss',()=>{
 let b=battle('corvin','alias');const base=FSI.attackPreview(b,0,'shot');b=act(b,'survey');b=act(b,'pass');
 const focused=FSI.attackPreview(b,0,'shot');assert.equal(focused.modifier,base.modifier+4);assert.ok(focused.chance>=base.chance);
 const hit=act(b,'shot');assert.equal(hit.participants[0].focus,false);assert.equal(hit.events.at(-1).damage,15);
 const miss=act(b,'shot',()=>0);assert.equal(miss.participants[0].focus,false);assert.equal(miss.events.at(-1).hit,false);
});
test('preview agrees with all 20 possible attack rolls, including evasion',()=>{
 for(const focus of [false,true])for(const evade of [0,4]){const b=battle('corvin','alias');b.participants[0].focus=focus;b.participants[1].evade=evade;let hits=0;for(let roll=1;roll<=20;roll++)if(act(b,'shot',()=>(roll-.5)/20).events.at(-1).hit)hits++;assert.equal(FSI.attackPreview(b,0,'shot').chance,hits*5);}
});
test('escape heals and grants evasion for exactly one opposing turn',()=>{
 let b=battle('corvin','alias');b.participants[0].hp=20;b=act(b,'route');assert.equal(b.participants[0].hp,26);assert.equal(b.participants[0].evade,4);
 assert.equal(FSI.attackPreview(b,1,'attack').difficulty,16);b=act(b,'pass');assert.equal(b.participants[0].evade,0);
});
test('shards fuel fracture and are consumed on a miss; barrier absorbs damage',()=>{
 let b=battle('bonak','alias');b=act(b,'gather');assert.equal(b.participants[0].shards,2);b=act(b,'pass');
 const hit=act(b,'cube');assert.equal(hit.participants[0].shards,0);assert.equal(hit.events.at(-1).damage,18);
 const miss=act(b,'cube',()=>0);assert.equal(miss.participants[0].shards,0);assert.equal(miss.events.at(-1).hit,false);
 b=battle('bonak','alias');b=act(b,'ward');b=act(b,'attack');assert.equal(b.participants[0].hp,38);assert.equal(b.participants[0].shield,0);
});
test('oath retaliates once and supports simultaneous knockout draw',()=>{
 let b=battle('alias','corvin',0.5);b=act(b,'pass');b=act(b,'oath');assert.equal(b.participants[0].riposte,3);
 const originalHP=b.participants[1].hp;b=act(b,'attack');assert.equal(b.participants[1].hp,originalHP-3);assert.equal(b.participants[0].riposte,0);
 b=battle('alias','corvin',0.5);b=act(b,'pass');b=act(b,'oath');b.participants[0].hp=1;b.participants[1].hp=3;b=act(b,'attack');assert.equal(b.finished,true);assert.equal(b.winner,null);
});
test('wounded bonus, drain and class restrictions work',()=>{
 let b=battle('alias','corvin',0.5);b=act(b,'pass');const normal=act(b,'hunt');b.participants[0].hp=20;const wounded=act(b,'hunt');assert.equal(wounded.events.at(-1).damage,normal.events.at(-1).damage+6);
 const drained=act(b,'shadow');assert.equal(drained.participants[0].hp,22);assert.throws(()=>act(b,'survey'),/Unknown/);
});
test('new statuses never enter portable saves and reset between matches',()=>{
 const w=FSI.loadCharacter(make('bonak')),other=make('alias');let b=FSI.newBattle([w.value,other],'x',()=>0);b=act(b,'gather');assert.equal(FSI.parseSave(FSI.exportSave(w)).xp,0);const reset=FSI.newBattle([w.value,other],'y',()=>0);assert.equal(reset.participants[0].shards,0);assert.equal(reset.participants[0].shield,0);assert.deepEqual(reset.events,[]);
});
test('all AI pairings finish, return legal actions, bounded health/energy and unique rewards',()=>{
 for(const a of FSI.definitions)for(const d of FSI.definitions)for(let seed=1;seed<=15;seed++){
 const w=FSI.loadCharacter(make(a.id)),rng=FSI.seeded(seed);let b=FSI.newBattle([w.value,make(d.id)],a.id+d.id+seed,rng);
 while(!b.finished){const id=FSI.aiAction(b);b=act(b,id,rng);for(const p of b.participants){assert.ok(p.hp>=0&&p.hp<=p.stats.hp);assert.ok(p.energy>=0&&p.energy<=p.stats.energy);}}
 assert.ok(b.turns<=FSI.config.maxTurns);FSI.reward(w,b,0);assert.equal(FSI.reward(w,b,0),0);
 }
});

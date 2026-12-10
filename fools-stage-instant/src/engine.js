// Pure shared combat engine. Reader, storage and UI state never enter this module.
FSI.seeded = seed => () => {seed|=0;seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
FSI.roll = (sides,rng) => {if(![4,6,8,10,12,20,100].includes(sides))throw Error('Unsupported die');const n=rng();if(n<0||n>=1||!Number.isFinite(n))throw Error('Invalid random source');return 1+Math.floor(n*sides);};
FSI.newBattle = (saves, id, random = Math.random) => {
  if (saves.length !== 2 || saves[0].instanceId === saves[1].instanceId) {
    throw Error("Choose two distinct character instances");
  }
  const participants = saves.map(save => {
    const character = FSI.validateSave(save);
    const stats = structuredClone(FSI.definition(character.characterId));
    return {
      ...character,
      stats,
      hp: stats.hp,
      energy: stats.energy,
      guard: false,
      cooldowns: {},
      focus: false,
      evade: 0,
      riposte: 0,
      shield: 0,
      shards: 0,
    };
  });
  const toss = random();
  if (!Number.isFinite(toss) || toss < 0 || toss >= 1) {
    throw Error("Invalid random source");
  }
  const turn = toss < 0.5 ? 0 : 1;
  const openingCoin = turn === 0 ? "Heads" : "Tails";
  return {
    id,
    participants,
    turn,
    openingCoin,
    turns: 0,
    finished: false,
    winner: null,
    events: [],
    log: [`Coin toss: ${openingCoin}. Player ${turn + 1} (${participants[turn].nickname}) goes first.`],
  };
};
FSI.actions = p => ['attack',...p.stats.skills,'defend','heal','pass'];
FSI.actionError = (b,seat,id,target) => {
 if(b.finished)return 'This match is finished';if(!Number.isInteger(seat)||seat!==b.turn)return 'Not your turn';
 const p=b.participants[seat],a=FSI.abilities[id];if(!a||!FSI.actions(p).includes(id))return 'Unknown ability';
 if(target!==(a.target==='self'?seat:1-seat))return 'Illegal target';if(p.energy<a.cost)return 'Not enough energy';if(p.cooldowns[id]>0)return `Ready in ${p.cooldowns[id]} turn(s)`;
 if(id==='survey'&&p.focus)return 'Already focused';if(id==='gather'&&p.shards>=3)return 'Shards are full';return '';
};
FSI.attackPreview = (b,seat,id) => {
 const p=b.participants[seat],q=b.participants[1-seat],a=FSI.abilities[id];
 const modifier=p.stats.accuracy+(a.accuracy||0)+(p.focus?4:0),difficulty=10+q.stats.defense+q.evade;
 return {modifier,difficulty,chance:Math.min(95,Math.max(5,(21-Math.max(2,difficulty-modifier))*5))};
};
FSI.statusLabels = p => [p.guard&&'Guard · ½ damage',p.riposte&&`Riposte · ${p.riposte}`,p.focus&&'Focus · +4 aim / damage',p.evade&&`Evasion · +${p.evade}`,p.shield&&`Barrier · ${p.shield}`,p.shards&&`Shards · ${p.shards}/3`].filter(Boolean);
FSI.act = (original,seat,id,target,rng) => {
 const error=FSI.actionError(original,seat,id,target);if(error)throw Error(error);
 const b=structuredClone(original),p=b.participants[seat],q=b.participants[target],a=FSI.abilities[id];
 const event={actor:seat,target,ability:id,name:a.name,roll:null,damage:0,healing:0,critical:false,hit:true,detail:''};
 p.energy-=a.cost;
 const heal=amount=>{const gained=Math.min(p.stats.hp-p.hp,amount);p.hp+=gained;event.healing=gained;return gained;};
 if(a.effect==='guard'){p.guard=true;p.riposte=a.riposte||0;p.energy=Math.min(p.stats.energy,p.energy+(a.restore||2));event.detail=p.riposte?`Guard raised. The next hit returns ${p.riposte} damage.`:'Guard raised; +2 energy.';}
 else if(a.effect==='recover'){p.energy=Math.min(p.stats.energy,p.energy+3);event.detail='Recovered 3 energy.';}
 else if(a.effect==='heal'){heal(FSI.roll(a.die,rng)+a.power);event.detail=`Restored ${event.healing} HP.`;}
 else if(a.effect==='focus'){p.focus=true;event.detail='Next attack gains +4 accuracy and +4 damage, then focus is consumed.';}
 else if(a.effect==='escape'){heal(a.heal);p.evade=a.evasion;event.detail=`Restored ${event.healing} HP; +${p.evade} evasion until next turn.`;}
 else if(a.effect==='gather'){p.shards=Math.min(3,p.shards+2);p.energy=Math.min(p.stats.energy,p.energy+1);event.detail=`Gathered shards: ${p.shards}/3. Recovered 1 energy.`;}
 else if(a.effect==='barrier'){p.shield=Math.max(p.shield,a.shield);event.detail=`Barrier absorbs ${p.shield} damage. Does not stack.`;}
 else {
   const {modifier,difficulty}=FSI.attackPreview(b,seat,id),die=FSI.roll(20,rng),focus=p.focus?4:0,shards=a.consumeShards?p.shards:0;
   p.focus=false;if(a.consumeShards)p.shards=0;
   event.roll=die;event.modifier=modifier;event.difficulty=difficulty;event.critical=die===20;event.hit=die===20||(die!==1&&die+modifier>=difficulty);
   if(event.hit){
     event.damageRoll=FSI.roll(a.die,rng);event.damageDie=a.die;
     let damage=Math.max(1,event.damageRoll+p.stats.attack+a.power+focus+shards*3+(a.woundedBonus&&p.hp<=p.stats.hp/2?a.woundedBonus:0)-q.stats.defense);
     if(event.critical)damage*=2;if(q.guard){damage=Math.ceil(damage/2);q.guard=false;}
     const absorbed=Math.min(q.shield,damage);q.shield-=absorbed;damage-=absorbed;
     event.damage=Math.min(q.hp,damage);q.hp=Math.max(0,q.hp-damage);
     const retaliation=q.riposte;q.riposte=0;if(retaliation)p.hp=Math.max(0,p.hp-retaliation);
     if(a.drain&&p.hp>0)heal(Math.min(a.drain,event.damage));
     event.detail=`${event.damage} damage${absorbed?` · ${absorbed} absorbed`:''}${retaliation?` · ${retaliation} retaliated`:''}${event.healing?` · restored ${event.healing} HP`:''}${shards?` · ${shards} shards spent`:''}.`;
   }else event.detail=`Miss.${focus?' Focus spent.':''}${shards?` ${shards} shards spent.`:''}`;
 }
 p.cooldowns[id]=a.cooldown;b.turns++;
 const resolution=event.roll!==null?`D20 ${event.roll} + ${event.modifier} vs ${event.difficulty}. ${event.critical?'CRITICAL! ':''}`:'';
 b.log.push(`${p.nickname} · ${a.name}: ${resolution}${event.detail}`);b.events.push(event);
 if(b.participants.some(x=>x.hp===0)){b.finished=true;b.winner=b.participants.every(x=>x.hp===0)?null:b.participants[0].hp>0?0:1;}
 else if(b.turns>=FSI.config.maxTurns){b.finished=true;b.winner=null;b.log.push('Turn limit reached: draw.');}
 if(!b.finished){b.turn=1-seat;const next=b.participants[b.turn];next.guard=false;next.riposte=0;next.evade=0;next.energy=Math.min(next.stats.energy,next.energy+1);for(const key of Object.keys(next.cooldowns))next.cooldowns[key]=Math.max(0,next.cooldowns[key]-1);}
 return b;
};
FSI.aiAction = b => {
 const p=b.participants[b.turn],q=b.participants[1-b.turn];
 const can=id=>!FSI.actionError(b,b.turn,id,FSI.abilities[id].target==='self'?b.turn:1-b.turn);
 if(p.hp<p.stats.hp*.48){if(can('route'))return 'route';if(can('heal'))return 'heal';if(can('ward')&&p.shield===0)return 'ward';}
 if(p.stats.id==='corvin'){if(!p.focus&&q.hp>12&&can('survey'))return 'survey';if(can('shot'))return 'shot';}
 if(p.stats.id==='bonak'){if(!p.shards&&q.hp>12&&p.energy>=4&&can('gather'))return 'gather';if(can('cube'))return 'cube';}
 if(p.stats.id==='alias'){if(p.hp<=p.stats.hp/2&&can('hunt'))return 'hunt';if(q.energy>=3&&p.hp<p.stats.hp*.8&&can('oath'))return 'oath';if(can('shadow'))return 'shadow';}
 if(p.energy<2&&q.hp>10&&can('defend'))return 'defend';return 'attack';
};

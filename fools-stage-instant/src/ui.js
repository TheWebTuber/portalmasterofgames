(() => {
  const $ = (id) => document.getElementById(id),
    node = (tag, text, className) => {
      const e = document.createElement(tag);
      if (text !== undefined) e.textContent = text;
      if (className) e.className = className;
      return e;
    };
  let company = FSI.definitions.map((d) =>
      FSI.loadCharacter(FSI.createCharacter(d.id)),
    ),
    seats = [0, 1],
    battle = null,
    matchMode = "ai",
    timer = null;
  const reader = new FSI.MockReader(),
    tags = company.map((w) => structuredClone(w.value));
  let presented = -1;
  const notice = (text) => {
    $("notice").textContent = text;
  };
  const safe =
    (fn) =>
    async (...args) => {
      try {
        await fn(...args);
      } catch (e) {
        notice(e.message);
      }
    };
  const button = (text, fn) => {
    const b = node("button", text);
    b.onclick = safe(fn);
    return b;
  };
  const view = (id) => {
    document.querySelectorAll(".view").forEach((e) => (e.hidden = e.id !== id));
    document
      .querySelectorAll("[data-view]")
      .forEach((e) => e.classList.toggle("active", e.dataset.view === id));
  };
  document
    .querySelectorAll("[data-view]")
    .forEach((b) => (b.onclick = () => view(b.dataset.view)));
  function select(options, value, onchange) {
    const s = node("select");
    options.forEach(([v, t]) => {
      const o = node("option", t);
      o.value = v;
      s.append(o);
    });
    s.value = value;
    s.onchange = () => onchange(s.value);
    return s;
  }
  function blankArtSlot() {
    const slot = node("div", undefined, "portrait");
    slot.setAttribute("aria-hidden", "true");
    return slot;
  }
  function refresh() {
    $("cast").replaceChildren();
    seats.forEach((index, seat) => {
      const w = company[index],
        d = FSI.definition(w.value.characterId),
        c = node("article", undefined, "card");
      c.style.setProperty("--accent", d.color);
      const selector = select(
        company.map((w, i) => [i, w.value.nickname + " · Lv " + w.value.level]),
        index,
        (v) => {
          seats[seat] = Number(v);
          refresh();
        },
      );
      selector.setAttribute(
        "aria-label",
        "Player " + (seat + 1) + " character",
      );
      selector.disabled = !!battle && !battle.finished;
      c.append(
        selector,
        node("div", "PLAYER "+(seat+1)+" / "+d.role, "card-edition"),
        blankArtSlot(),
        node("h3", w.value.nickname),
        node("div", d.class + " / " + d.element, "meta"),
        node("blockquote", d.tagline),
      );
      const stats = node("div", undefined, "stats");
      for (const [label, val] of [
        ["Health", d.hp],
        ["Attack", d.attack],
        ["Defense", d.defense],
        ["Energy", d.energy],
      ]) {
        const s = node("span", label);
        s.append(node("strong", val));
        stats.append(s);
      }
      c.append(stats);
      const kit=node('div',undefined,'kit-preview');d.skills.forEach(id=>{const a=FSI.abilities[id];const label=node('span',(a.icon||'✦')+' '+a.name);label.title=a.description;kit.append(label);});c.append(kit,node('p',d.tip,'cast-tip'));
      c.onpointermove = (e) => {
        if (
          !$("effects").checked ||
          e.pointerType !== "mouse" ||
          matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          return;
        const r = c.getBoundingClientRect();
        c.style.transform = `perspective(900px) rotateY(${(e.clientX - r.left - r.width / 2) / 45}deg) rotateX(${-(e.clientY - r.top - r.height / 2) / 65}deg)`;
      };
      c.onpointerleave = () => (c.style.transform = "");
      $("cast").append(c);
    });
    $("collection").replaceChildren();
    company.forEach((w) => {
      const row = node("article", undefined, "saved-character");
      row.append(
        node("h3", w.value.nickname + " · Level " + w.value.level),
        node(
          "p",
          `${w.value.xp} XP · ${w.source === "mock" ? "Simulated physical snapshot" : "Digital character"} · Revision ${w.value.saveRevision}`,
        ),
        node(
          "p",
          w.dirty
            ? `Progress pending · +${w.value.xp - w.base.xp} XP since loaded/committed base`
            : "No pending progression",
          w.dirty ? "dirty" : "",
        ),
      );
      row.append(
        button("Export JSON", () => download(w)),
        button("Save locally", () => saveLocal(w)),
        button("Save later", () =>
          notice(
            "Progress retained in this session. Export a JSON backup before closing.",
          ),
        ),
      );
      if (w.source === "mock")
        row.append(
          button("Save to simulated tag", () => {
            if (
              !confirm(
                "Save pending progression to the presented matching simulated tag?",
              )
            )
              return;
            try {
              FSI.saveToReader(w, reader);
            } finally {
              if (presented >= 0 && reader.tag)
                tags[presented] = structuredClone(reader.tag);
              refresh();
            }
            notice(
              w.dirty
                ? "Previous write verified; newer progression is still pending."
                : "Saved and verified — you can remove it.",
            );
          }),
        );
      $("collection").append(row);
    });
    $("tag").replaceChildren(
      ...tags.map((t, i) => {
        const o = node("option", t.nickname);
        o.value = i;
        return o;
      }),
    );
    $("start").disabled = !!battle && !battle.finished;
    $("mode").disabled = !!battle && !battle.finished;
    $("casting").hidden=!!battle;
    status();
  }
  function status() {
    $("reader-status").textContent =
      `Simulator ${reader.connected ? "connected" : "disconnected"} · ${reader.tag ? "Tag present: " + reader.tag.nickname : "No tag present"} · gameplay always available`;
    $("connection").textContent = navigator.onLine
      ? "Digital play ready"
      : "Offline · digital play ready";
  }
  function download(w) {
    const blob = new Blob([FSI.exportSave(w)], { type: "application/json" }),
      url = URL.createObjectURL(blob),
      a = node("a");
    a.href = url;
    a.download = "fools-stage-character.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notice("Character snapshot exported. Any physical tag remains unchanged.");
  }
  function saveLocal(w) {
    const stored = JSON.parse(
      localStorage.getItem("fsi.characters.v1") || "[]",
    );
    if (!Array.isArray(stored)) throw Error("Local save collection is invalid");
    const next = stored
      .map(FSI.validateSave)
      .filter((s) => s.instanceId !== w.value.instanceId);
    next.push(FSI.validateSave(w.value));
    localStorage.setItem("fsi.characters.v1", JSON.stringify(next));
    if (w.source === "digital") {
      w.base = structuredClone(w.value);
      w.dirty = false;
    }
    refresh();
    notice(
      w.source === "mock"
        ? "Local snapshot saved. Physical progression is still pending."
        : "Saved on this browser. Export JSON for a portable backup.",
    );
  }
  function add(save) {
    if (battle && !battle.finished)
      throw Error("Finish or abandon the match before loading characters");
    const existing = company.find(
      (w) => w.value.instanceId === save.instanceId,
    );
    if (existing)
      throw Error(
        "This instance is already loaded. Reload the page before restoring a different snapshot; export pending progress first.",
      );
    company.push(FSI.loadCharacter(save));
    refresh();
  }
  function renderBattle() {
    $('arena').hidden=false;
    const active=battle.participants[battle.turn],automated=matchMode!=='local'&&battle.turn===1;
    $('act-label').textContent='THE GRAND DUEL / ROUND '+(Math.floor(battle.turns/2)+1);
    $('turn').textContent=battle.finished?'The curtain falls.':active.nickname+' takes the stage.';
    $('turn-hint').textContent=battle.finished?'Your progress is ready to travel.':automated?'Your rival is choosing a move…':active.stats.tip;
    $('combatants').replaceChildren();
    const latest=battle.events.at(-1);
    battle.participants.forEach((p,i)=>{
      const c=node('article',undefined,'fighter'+(!battle.finished&&battle.turn===i?' current':''));c.style.setProperty('--accent',p.stats.color);
      c.append(blankArtSlot());
      const body=node('div',undefined,'fighter-body');
      body.append(node('div',(i===0?'PLAYER ONE':matchMode==='local'?'PLAYER TWO':'YOUR RIVAL')+' · '+p.stats.class+' / '+p.stats.element,'meta'),node('h3',p.nickname));
      const hp=node('progress');hp.max=p.stats.hp;hp.value=p.hp;hp.setAttribute('aria-label',p.nickname+' health');
      body.append(node('div',p.hp+' / '+p.stats.hp+' HP','health-label'),hp);
      const energy=node('div',undefined,'energy');energy.setAttribute('aria-label',p.energy+' of '+p.stats.energy+' energy');
      for(let j=0;j<p.stats.energy;j++){const pip=node('span',j<p.energy?'◆':'◇');pip.setAttribute('aria-hidden','true');energy.append(pip);}energy.append(node('small',p.energy+' ENERGY'));body.append(energy);
      const statuses=node('div',undefined,'status-chips');const labels=FSI.statusLabels(p);(labels.length?labels:['Ready for the spotlight']).forEach(text=>statuses.append(node('span',text)));body.append(statuses);c.append(body);
      if(latest&&latest.target===i&&latest.damage>0){c.classList.add('impact');c.append(node('span','−'+latest.damage,'floating-number'));}
      if(latest&&latest.actor===i&&latest.healing>0)c.append(node('span','+'+latest.healing,'floating-number healing'));
      $('combatants').append(c);
    });
    $('performance').replaceChildren();
    if (battle.turns === 0) {
      const opening = node("div", undefined, "opening-coin");
      const coin = node("span", String(battle.turn + 1), "coin-face");
      coin.setAttribute("aria-hidden", "true");
      const result = node("div");
      result.append(
        node("small", "Coin toss · " + battle.openingCoin),
        node("strong", `Player ${battle.turn + 1} (${active.nickname}) goes first.`),
      );
      opening.append(coin, result);
      $("performance").append(opening);
    }
    battle.events.slice(-2).forEach(e=>{const card=node('article',undefined,'roll-result'+(e.critical?' critical':''));
      const die=node('div',e.roll===null?(FSI.abilities[e.ability].icon||'✦'):e.roll,'die');die.setAttribute('aria-label',e.roll===null?'Guaranteed effect':'D20 result '+e.roll);
      const text=node('div');text.append(node('small',battle.participants[e.actor].nickname+' / '+(e.roll===null?'GUARANTEED':e.critical?'CRITICAL':e.hit?'HIT':'MISS')),node('strong',e.name));
      if(e.roll!==null)text.append(node('span','D20 '+e.roll+' + '+e.modifier+' vs '+e.difficulty+(e.damageRoll?' · D'+e.damageDie+' damage roll '+e.damageRoll:'')));
      text.append(node('p',e.detail));card.append(die,text);$('performance').append(card);
    });
    $('actions').replaceChildren();$('action-hint').textContent=battle.finished?'Performance complete':automated?'Waiting for rival':active.energy+' energy available · choose one action';
    FSI.actions(active).forEach(id=>{const a=FSI.abilities[id],target=a.target==='self'?battle.turn:1-battle.turn;
      const b=button('',()=>take(id));b.className='ability'+(active.stats.skills.includes(id)?' signature':'');b.dataset.action=id;
      b.append(node('span',a.icon||({attack:'⚔',defend:'♜',heal:'✚',pass:'↻'}[id]),'ability-icon'),node('strong',a.name),node('p',a.description));
      const error=FSI.actionError(battle,battle.turn,id,target);
      b.append(node('small',error||a.cost+' ENERGY · '+(a.target==='enemy'?FSI.attackPreview(battle,battle.turn,id).chance+'% HIT':'SELF · GUARANTEED')));
      b.disabled=!!error||automated;b.title=error||a.description;$('actions').append(b);
    });
    $('log').replaceChildren(...battle.log.map(text=>node('li',text)));$('log').scrollTop=$('log').scrollHeight;$('forfeit').disabled=battle.finished;
    $('result').replaceChildren();
    if(battle.finished){const winner=battle.winner===null?null:battle.participants[battle.winner];
      $('result').append(node('div','✦ CURTAIN CALL ✦','eyebrow'),node('h2',winner?winner.nickname+' steals the spotlight.':'A beautifully matched duel.'),node('p',matchMode==='local'?'Both characters earned XP. Save your progress when ready.':(battle.winner===0?'60':'30')+' XP earned. Your character stays with you.'),button('Encore · rematch',start),button('Choose a new cast',()=>{battle=null;$('arena').hidden=true;refresh();$('start').focus();}),button('Save / export progress',()=>view('characters')));
    }
    document.body.classList.toggle('dueling',!battle.finished);
  }
  function take(id) {
    if (!battle || battle.finished) return;
    const target =
      FSI.abilities[id].target === "self" ? battle.turn : 1 - battle.turn;
    battle = FSI.act(battle, battle.turn, id, target, Math.random);
    if (battle.finished) {
      seats.forEach((index, seat) => {
        if (matchMode === "local" || seat === 0)
          FSI.reward(company[index], battle, seat);
      });
      notice(
        "Match complete — XP added to your working characters. Save when ready.",
      );
      refresh();
    }
    renderBattle();
    scheduleAI();
  }
  function scheduleAI() {
    clearTimeout(timer);
    if (
      battle &&
      !battle.finished &&
      matchMode !== "local" &&
      battle.turn === 1
    )
      timer = setTimeout(
        safe(() =>
          take(matchMode === "training" ? "pass" : FSI.aiAction(battle)),
        ),
        1250,
      );
  }
  function start() {
    if (battle && !battle.finished) throw Error("A match is already active");
    matchMode = $("mode").value;
    battle = FSI.newBattle(
      seats.map((i) => company[i].value),
      crypto.randomUUID(),
    );
    notice(
      "Playing without reader. Changes to tags cannot affect this battle.",
    );
    refresh();
    renderBattle();
    scheduleAI();
    $("arena").scrollIntoView({ block: "start" });
    $("arena").focus({preventScroll:true});
  }
  $("start").onclick = safe(start);
  $("forfeit").onclick = () => {
    if (!confirm("Abandon this match? No XP will be awarded.")) return;
    clearTimeout(timer);
    battle = null;
    document.body.classList.remove("dueling");
    $("arena").hidden = true;
    refresh();
    notice("Match abandoned. Existing pending progression retained.");
  };
  $("definition").replaceChildren(
    ...FSI.definitions.map((d) => {
      const o = node("option", d.name);
      o.value = d.id;
      return o;
    }),
  );
  $("create").onsubmit = safe((e) => {
    e.preventDefault();
    add(FSI.createCharacter($("definition").value, $("nickname").value.trim()));
    notice("New digital character created.");
  });
  $("import").onchange = safe(async () => {
    const file = $("import").files[0];
    if (!file) return;
    if (file.size > 8192) throw Error("Save exceeds 8 KB limit");
    add(FSI.parseSave(await file.text()));
    $("import").value = "";
    notice(
      "Digital snapshot imported. This does not synchronize a physical tag.",
    );
  });
  $("load-local").onclick = safe(() => {
    if (battle && !battle.finished)
      throw Error("Finish the match before restoring saves");
    const raw = localStorage.getItem("fsi.characters.v1");
    if (!raw) {
      notice("No local saves found.");
      return;
    }
    const values = JSON.parse(raw);
    if (!Array.isArray(values) || values.length > 200)
      throw Error("Invalid collection");
    const valid = values.map(FSI.validateSave);
    if (new Set(valid.map((v) => v.instanceId)).size !== valid.length)
      throw Error("Duplicate instances");
    if (
      company.some((w) => w.dirty) &&
      !confirm("Replace the working collection? Export pending progress first.")
    )
      return;
    if (!valid.length) return;
    company = valid.map(FSI.loadCharacter);
    if (company.length === 1)
      company.push(FSI.loadCharacter(FSI.createCharacter("corvin")));
    seats = [0, 1];
    refresh();
    notice("Local digital snapshots loaded.");
  });
  $("delete-local").onclick = safe(() => {
    if (
      confirm(
        "Delete all browser-local character saves? Loaded characters stay in memory.",
      )
    ) {
      localStorage.removeItem("fsi.characters.v1");
      notice("Local saves deleted.");
    }
  });
  $("connect").onclick = () => {
    reader.connect();
    status();
  };
  $("disconnect").onclick = () => {
    reader.disconnect();
    presented = -1;
    status();
    notice("Reader disconnected. Loaded characters remain playable.");
  };
  $("present").onclick = () => {
    presented = Number($("tag").value);
    reader.present(tags[presented]);
    status();
  };
  $("remove").onclick = () => {
    reader.remove();
    presented = -1;
    status();
    notice("Tag removed. Loaded characters remain playable.");
  };
  $("scan").onclick = safe(() => {
    if (battle && !battle.finished)
      throw Error("Finish the match before switching loaded characters");
    const w = FSI.readOnce(reader),
      i = company.findIndex((c) => c.value.instanceId === w.value.instanceId);
    if (i >= 0) {
      if (company[i].dirty)
        throw Error(
          "Progress pending — export or save before refreshing this character",
        );
      company[i] = w;
    } else company.push(w);
    refresh();
    notice("Loaded — you can remove your character now.");
  });
  $("effects").onchange = () => {
    document.body.classList.toggle("no-motion", !$("effects").checked);
    document.querySelectorAll(".card").forEach((c) => (c.style.transform = ""));
  };
  window.addEventListener("beforeunload", (e) => {
    if (company.some((w) => w.dirty)) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
  window.addEventListener("online", status);
  window.addEventListener("offline", status);
  refresh();
})();

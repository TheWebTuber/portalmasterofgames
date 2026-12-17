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
    aiTimer = null;
  let scene = null;
  const onlineClient = FSI.roomClient($("room-server").content);
  const canSendDuelCharacter = globalThis.location?.origin === FSI.pmogOrigin;
  const roomSessionKey = "fsi.private-duel.v1";
  let onlineRoom = null;
  let joiningRoom = false;
  let pollTimer = null;
  let sendingMove = false;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const motionEnabled = () => $("effects").checked && !reducedMotion.matches;
  const paced = (normal, fast) => $("fast-speed").checked ? fast : normal;
  const reader = new FSI.MockReader(),
    tags = company.map((w) => structuredClone(w.value));
  const canScanPhone = globalThis.isSecureContext && typeof globalThis.NDEFReader === "function";
  const canConnectUsb = globalThis.isSecureContext && typeof navigator.serial?.requestPort === "function";
  const usb = new FSI.UsbPortal(navigator.serial, () => {
    showPortal("ready", "USB portal disconnected. Loaded characters remain playable.");
    status();
  });
  let portalBusy = false;
  let phoneScan = null;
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
    if (id !== "portal") phoneScan?.abort();
    document.querySelectorAll(".view").forEach((e) => (e.hidden = e.id !== id));
    document
      .querySelectorAll("[data-view]")
      .forEach((e) => e.classList.toggle("active", e.dataset.view === id));
  };
  document
    .querySelectorAll("[data-view]")
    .forEach((b) => (b.onclick = () => {
      if (b.dataset.view === "online" && !onlineClient.available) {
        location.assign(FSI.publicDuelUrl || "https://fools-stage-instant-online.creatorpromote.com/fools-stage-instant");
        return;
      }
      view(b.dataset.view);
    }));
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
    const selectedOnline = $("online-character").value;
    $("online-character").replaceChildren(...company.map(working => {
      const option = node("option", working.value.nickname + " · Level " + working.value.level);
      option.value = working.value.instanceId;
      return option;
    }));
    $("online-character").value = company.some(working => working.value.instanceId === selectedOnline)
      ? selectedOnline : company[seats[0]].value.instanceId;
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
          `${w.value.xp} XP · ${({mock:"Simulated tag", phone:"Phone NFC snapshot", usb:"USB tag snapshot", digital:"Digital character"})[w.source]} · Revision ${w.value.saveRevision}`,
        ),
        node(
          "p",
          w.dirty
            ? `Progress pending · +${w.value.xp - w.base.xp} XP since loaded/committed base`
            : "No pending progression",
          w.dirty ? "dirty" : "",
        ),
      );
      if (canSendDuelCharacter)
        row.append(button("Play online", () => FSI.openDuelWithCharacter(w.value)));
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
      if (w.source === "phone" || w.source === "usb") {
        const save = button("Save to tag via USB", () => {
          if (!usb.connected) return view("portal");
          if (!confirm(`Save ${w.value.nickname} with ${w.value.xp} XP to the matching NFC tag?`)) return;
          view("portal");
          return portalAction("saving", "Hold the matching tag at the USB portal until the save is verified.", async () => {
            await usb.save(w);
            if (onlineRoom?.working === w) saveOnlineSession();
            refresh();
            return w.dirty
              ? "Save verified. Newer progress is still pending."
              : "Saved and verified — you can remove your character now.";
          });
        });
        row.append(save);
      }
      $("collection").append(row);
    });
    const tagSelection = $("tag").value;
    $("tag").replaceChildren(
      ...tags.map((t, i) => {
        const o = node("option", t.nickname);
        o.value = i;
        return o;
      }),
    );
    $("tag").value = tags[tagSelection] ? tagSelection : "0";
    $("start").disabled = !!onlineRoom || joiningRoom || (!!battle && !battle.finished);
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
    $("phone-support").textContent = canScanPhone
      ? "Tap a prepared character tag against the back of your NFC-enabled phone."
      : "Phone scanning requires a supported Android browser and an HTTPS page. You can import JSON on this device.";
    $("phone-scan").disabled = !canScanPhone || portalBusy;
    $("cancel-phone").hidden = !phoneScan;
    $("usb-support").textContent = !canConnectUsb
      ? "USB requires a browser with Web Serial on an HTTPS page and a compatible portal."
      : usb.connected ? "Connected. Present a tag to scan or save."
        : "Connect a serial portal that supports the Fool’s Stage protocol.";
    $("usb-connect").hidden = usb.connected;
    $("usb-connect").disabled = !canConnectUsb || portalBusy;
    $("usb-scan").hidden = !usb.connected;
    $("usb-disconnect").hidden = !usb.connected;
    $("usb-scan").disabled = portalBusy;
    $("usb-disconnect").disabled = portalBusy;
    $("scan").disabled = portalBusy;
    $("simulate-scan").disabled = portalBusy;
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
    if (onlineRoom?.working === w) saveOnlineSession();
    refresh();
    notice(
      w.source !== "digital"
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
  function coinVisual(side, spinning = false) {
    const stage = node("span", undefined, "coin-visual");
    stage.setAttribute("aria-hidden", "true");
    const coin = node("span", undefined, "coin-body");
    coin.dataset.side = side.toLowerCase();
    if (spinning) coin.classList.add("coin-spinning");
    for (let layer = -3; layer <= 3; layer += 2) {
      const rim = node("span", undefined, "coin-rim");
      rim.style.setProperty("--depth", `${layer}px`);
      coin.append(rim);
    }
    coin.append(
      node("span", "✦", "coin-face coin-heads"),
      node("span", "☾", "coin-face coin-tails"),
    );
    stage.append(coin);
    return stage;
  }
  function playScene(duration, onFinish) {
    const current = { stopAnimation: null };
    current.finish = () => {
      if (scene !== current) return;
      cancelScene();
      onFinish();
    };
    current.timeout = setTimeout(current.finish, duration);
    scene = current;
    $("arena").style.setProperty("--scene-duration", `${duration}ms`);
    for (const control of $("actions").children) control.disabled = true;
    return current;
  }
  function cancelScene() {
    if (!scene) return;
    clearTimeout(scene.timeout);
    scene.stopAnimation?.();
    scene = null;
  }
  function renderBattle(tossing = false) {
    $('arena').hidden=false;
    const active = battle.participants[battle.turn];
    const online = matchMode === "online";
    const automated = online ? battle.turn !== onlineRoom?.state.seat : matchMode !== "local" && battle.turn === 1;
    $('act-label').textContent='THE GRAND DUEL / ROUND '+(Math.floor(battle.turns/2)+1);
    $('turn').textContent = tossing ? "The opening toss" : battle.finished ? "The curtain falls." : active.nickname + " takes the stage.";
    $('turn-hint').textContent = tossing ? "Heads for Player 1. Tails for Player 2." : battle.finished ? "Your progress is ready to travel." : automated ? "Your rival is choosing a move…" : active.stats.tip;
    $('combatants').replaceChildren();
    const latest=battle.events.at(-1);
    battle.participants.forEach((p,i)=>{
      const c=node('article',undefined,'fighter'+(!tossing&&!battle.finished&&battle.turn===i?' current':''));c.style.setProperty('--accent',p.stats.color);
      c.append(blankArtSlot());
      const body=node('div',undefined,'fighter-body');
      const seatLabel = online ? (i === onlineRoom.state.seat ? "YOU" : "YOUR RIVAL") :
        (i === 0 ? "PLAYER ONE" : matchMode === "local" ? "PLAYER TWO" : "YOUR RIVAL");
      body.append(node('div',seatLabel+' · '+p.stats.class+' / '+p.stats.element,'meta'),node('h3',p.nickname));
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
    if (!tossing && battle.turns === 0) {
      const opening = node("div", undefined, "opening-coin");
      const result = node("div");
      result.append(
        node("small", "Coin toss · " + battle.openingCoin),
        node("strong", `Player ${battle.turn + 1} (${active.nickname}) goes first.`),
      );
      opening.append(coinVisual(battle.openingCoin), result);
      $("performance").append(opening);
    }
    battle.events.slice(-2).forEach(e=>{const card=node('article',undefined,'roll-result'+(e.critical?' critical':''));
      const die=node('div',e.roll===null?(FSI.abilities[e.ability].icon||'✦'):e.roll,'die');die.setAttribute('aria-label',e.roll===null?'Guaranteed effect':'D20 result '+e.roll);
      const text=node('div');text.append(node('small',battle.participants[e.actor].nickname+' / '+(e.roll===null?'GUARANTEED':e.critical?'CRITICAL':e.hit?'HIT':'MISS')),node('strong',e.name));
      if(e.roll!==null)text.append(node('span','D20 '+e.roll+' + '+e.modifier+' vs '+e.difficulty+(e.damageRoll?' · D'+e.damageDie+' damage roll '+e.damageRoll:'')));
      text.append(node('p',e.detail));card.append(die,text);$('performance').append(card);
    });
    $('actions').replaceChildren();$('action-hint').textContent=tossing?'Waiting for the coin':battle.finished?'Performance complete':automated?'Waiting for rival':active.energy+' energy available · choose one action';
    if (!tossing) FSI.actions(active).forEach(id=>{const a=FSI.abilities[id],target=a.target==='self'?battle.turn:1-battle.turn;
      const b=button('',()=>take(id));b.className='ability'+(active.stats.skills.includes(id)?' signature':'');b.dataset.action=id;
      b.append(node('span',a.icon||({attack:'⚔',defend:'♜',heal:'✚',pass:'↻'}[id]),'ability-icon'),node('strong',a.name),node('p',a.description));
      const error=FSI.actionError(battle,battle.turn,id,target);
      b.append(node('small',error||a.cost+' ENERGY · '+(a.target==='enemy'?FSI.attackPreview(battle,battle.turn,id).chance+'% HIT':'SELF · GUARANTEED')));
      b.disabled=!!error||automated||(online && sendingMove);b.title=error||a.description;$('actions').append(b);
    });
    $('log').replaceChildren(...(tossing ? [] : battle.log.map(text=>node('li',text))));$('log').scrollTop=$('log').scrollHeight;$('forfeit').disabled=battle.finished;
    $('result').replaceChildren();
    if(battle.finished){const winner=battle.winner===null?null:battle.participants[battle.winner];
      const won = battle.winner === (online ? onlineRoom.state.seat : 0);
      const message = matchMode === "local" ? "Both characters earned XP. Save your progress when ready." :
        (won ? FSI.config.winXP : FSI.config.playXP) + " XP earned. Your character stays with you.";
      $('result').append(
        node('div','✦ CURTAIN CALL ✦','eyebrow'),
        node('h2',winner?winner.nickname+' steals the spotlight.':'A beautifully matched duel.'),
        node('p', message),
        button(online ? 'Back to Private Duel' : 'Encore · rematch', online ? leaveOnline : start),
        button('Save / export progress',()=>view('characters')),
      );
      if (!online) $('result').append(button('Choose a new cast',()=>{battle=null;$('arena').hidden=true;refresh();$('start').focus();}));
    }
    document.body.classList.toggle('dueling',!battle.finished);
  }
  function take(id) {
    if (!battle || battle.finished || scene) return;
    if (matchMode === "online") return sendOnlineMove(id);
    const target =
      FSI.abilities[id].target === "self" ? battle.turn : 1 - battle.turn;
    animateTurn(FSI.act(battle, battle.turn, id, target, Math.random));
  }
  function animateTurn(next) {
    if (!motionEnabled()) {
      finishTurn(next);
      return;
    }

    const event = next.events.at(-1);
    const attacking = event.roll !== null;
    const duration = attacking ? paced(1480, 480) : paced(760, 260);
    const current = playScene(duration, () => finishTurn(next));
    const stage = node("div", undefined, "combat-scene");
    const text = node("div");
    text.append(
      node("small", battle.participants[event.actor].nickname),
      node("strong", attacking ? `${event.name} · Rolling D20…` : event.name),
    );
    stage.append(text);
    if (attacking) {
      const die = node("canvas", undefined, "rolling-die");
      die.setAttribute("aria-hidden", "true");
      current.stopAnimation = FSI.animateD20(die, event.roll, duration * 0.88);
      if (current.stopAnimation) stage.prepend(die);
    }
    const actor = $("combatants").children[event.actor];
    actor.classList.remove("impact");
    actor.classList.add(attacking && !$("fast-speed").checked ? "fighter-lunge" : "fighter-cast");
    actor.style.setProperty("--lunge", event.actor === 0 ? "11px" : "-11px");
    $("performance").replaceChildren(stage);
    $("action-hint").textContent = attacking ? "Rolling D20…" : "Resolving move…";
  }
  function finishTurn(next) {
    battle = next;
    if (battle.finished) {
      if (matchMode === "online") {
        FSI.awardMatchXp(onlineRoom.working, battle.id, battle.winner === onlineRoom.state.seat);
        saveOnlineSession();
      } else {
        seats.forEach((index, seat) => {
          if (matchMode === "local" || seat === 0)
            FSI.reward(company[index], battle, seat);
        });
      }
      notice(
        "Match complete — XP added to your working characters. Save when ready.",
      );
      refresh();
    }
    renderBattle();
    scheduleAI();
    if (matchMode === "online") showOnlineBattle();
  }
  function scheduleAI() {
    clearTimeout(aiTimer);
    aiTimer = null;
    if (
      battle &&
      !battle.finished &&
      (matchMode === "ai" || matchMode === "training") &&
      battle.turn === 1
    )
      aiTimer = setTimeout(
        safe(() => {
          aiTimer = null;
          take(matchMode === "training" ? "pass" : FSI.aiAction(battle));
        }),
        paced(1050, 425),
      );
  }
  function start() {
    if (onlineRoom || joiningRoom) throw Error("Leave the private room before starting another match.");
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
    showOpening();
  }
  function showOpening() {
    if (motionEnabled()) {
      renderBattle(true);
      playScene(paced(1680, 600), () => {
        renderBattle();
        scheduleAI();
        if (matchMode === "online") showOnlineBattle();
      });
      const opening = node("div", undefined, "opening-coin opening-coin-spinning");
      opening.append(coinVisual(battle.openingCoin, true), node("strong", "Flipping the coin…"));
      $("performance").replaceChildren(opening);
    } else {
      renderBattle();
      scheduleAI();
    }
    $("arena").scrollIntoView({ block: "start" });
    $("arena").focus({preventScroll:true});
  }

  function updateLobby(message) {
    const state = onlineRoom?.state;
    $("online-entry").hidden = !!onlineRoom;
    $("online-room").hidden = !onlineRoom;
    $("create-room").disabled = joiningRoom || !onlineClient.available;
    $("join-room-button").disabled = joiningRoom || !onlineClient.available;
    $("room-code").textContent = state?.code ? "FSI-" + state.code : "";
    $("copy-invite").hidden = !state?.code;
    $("open-duel").hidden = !state?.battle;
    if (!state?.code) {
      $("invite-link-label").hidden = true;
      $("invite-link").value = "";
    }
    const status = message || (state?.phase === "waiting" ? "Waiting for a friend. The invite is usable once, within 10 minutes."
      : state?.phase === "playing" ? "Both players are in the duel."
        : state?.phase === "finished" ? "Duel complete."
          : onlineClient.available ? "Invite a friend to the stage."
            : "Private Duel needs a room server. AI and local matches are available from The stage.");
    $("online-status").textContent = status;
  }

  function saveOnlineSession() {
    try {
      if (!onlineRoom) {
        globalThis.sessionStorage?.removeItem(roomSessionKey);
        return;
      }
      const { token, working } = onlineRoom;
      globalThis.sessionStorage?.setItem(roomSessionKey, JSON.stringify({
        endpoint: onlineClient.endpoint, token, base: working.base, value: working.value,
        source: working.source, usbPrepared: working.usbPrepared ?? null,
        rewardIds: [...working.rewardIds],
      }));
    } catch { /* Rooms remain playable when browser storage is blocked. */ }
  }

  function clearOnlineRoom(message) {
    clearTimeout(pollTimer);
    onlineRoom = null;
    sendingMove = false;
    saveOnlineSession();
    if (matchMode === "online") {
      cancelScene();
      matchMode = "ai";
      battle = null;
      $("arena").hidden = true;
      document.body.classList.remove("dueling");
    }
    view("online");
    refresh();
    updateLobby(message);
    notice(message);
  }

  function showOnlineBattle() {
    const next = onlineRoom?.state?.battle;
    if (!next || scene) return;
    if (matchMode !== "online" || battle?.id !== next.id) {
      matchMode = "online";
      battle = next;
      refresh();
      view("play");
      if (next.finished) finishTurn(next);
      else if (next.turns === 0) showOpening();
      else renderBattle();
      return;
    }
    if (next.turns === battle.turns + 1) animateTurn(next);
    else if (next.turns > battle.turns) finishTurn(next);
  }

  function receiveOnlineState(state) {
    if (!state || !onlineRoom || state.revision <= (onlineRoom.state?.revision ?? -1)) return;
    onlineRoom.state = state;
    if (state.phase === "closed") {
      clearOnlineRoom("The other player left the room.");
      return;
    }
    updateLobby();
    showOnlineBattle();
  }

  function pollOnline(delay = 850) {
    clearTimeout(pollTimer);
    const room = onlineRoom;
    if (!room || room.state?.phase === "finished") return;
    pollTimer = setTimeout(async () => {
      try {
        const state = await onlineClient.state(room.token, room.state?.revision);
        if (onlineRoom !== room) return;
        if (room.reconnecting) {
          room.reconnecting = false;
          updateLobby();
          notice("Connected to the private room.");
        }
        receiveOnlineState(state);
      } catch (error) {
        if (onlineRoom !== room) return;
        if (error.status === 410) {
          clearOnlineRoom(error.message);
          return;
        }
        if (!room.reconnecting) {
          room.reconnecting = true;
          updateLobby("Connection interrupted. Trying to rejoin…");
          notice("Connection interrupted. Trying to rejoin the private room…");
        }
      }
      if (onlineRoom === room) pollOnline(room.reconnecting ? 2200 : 850);
    }, delay);
  }

  async function enterOnline(command) {
    if (joiningRoom || onlineRoom) return;
    if (battle && !battle.finished) throw Error("Finish the current match before opening a private room.");
    const working = company.find(entry => entry.value.instanceId === $("online-character").value);
    if (!working) throw Error("Choose a character for the duel.");
    joiningRoom = true;
    $("start").disabled = true;
    updateLobby(command === "create" ? "Creating your room…" : "Joining your friend…");
    try {
      const result = command === "create" ? await onlineClient.create(working.value)
        : await onlineClient.join($("invite-code").value, working.value);
      onlineRoom = { token: result.token, working, state: null };
      saveOnlineSession();
      const url = new URL(location.href);
      if (new URLSearchParams(url.hash.slice(1)).has("invite")) {
        url.hash = "";
        history.replaceState(null, "", url);
      }
      receiveOnlineState(result.state);
      pollOnline();
    } catch (error) {
      updateLobby(error.message);
      throw error;
    } finally {
      joiningRoom = false;
      $("start").disabled = !!onlineRoom || (!!battle && !battle.finished);
      $("create-room").disabled = !onlineClient.available;
      $("join-room-button").disabled = !onlineClient.available;
    }
  }

  async function sendOnlineMove(id) {
    const room = onlineRoom;
    if (!room || sendingMove || room.state.seat !== battle.turn) return;
    sendingMove = true;
    for (const control of $("actions").children) control.disabled = true;
    try {
      const state = await onlineClient.move(room.token, id, battle.turns);
      if (onlineRoom === room) receiveOnlineState(state);
    } catch (error) {
      if (onlineRoom === room) notice(error.message);
    } finally {
      if (onlineRoom === room) {
        sendingMove = false;
        if (!scene) renderBattle();
      }
    }
  }

  async function leaveOnline() {
    if (!onlineRoom) return;
    const room = onlineRoom;
    try {
      await onlineClient.leave(room.token);
      if (onlineRoom === room) clearOnlineRoom("You left the private room.");
    } catch (error) {
      if (onlineRoom === room) clearOnlineRoom(error.status === 410
        ? "That private room has expired."
        : "You left on this device. The server could not be reached to close the room.");
    }
  }

  function restoreOnlineSession() {
    if (!onlineClient.available) return;
    try {
      const saved = JSON.parse(globalThis.sessionStorage?.getItem(roomSessionKey) || "null");
      if (!saved || saved.endpoint !== onlineClient.endpoint || !/^[A-Za-z0-9_-]{43}$/.test(saved.token)) return;
      const working = FSI.loadCharacter(saved.base);
      working.value = FSI.validateSave(saved.value);
      if (working.value.instanceId !== working.base.instanceId) return;
      if (["mock", "phone", "usb"].includes(saved.source)) working.source = saved.source;
      if (saved.usbPrepared) working.usbPrepared = FSI.validateSave(saved.usbPrepared);
      working.dirty = JSON.stringify(working.base) !== JSON.stringify(working.value);
      working.rewardIds = new Set(Array.isArray(saved.rewardIds) ? saved.rewardIds : []);
      company.push(working);
      onlineRoom = { token: saved.token, working, state: null, reconnecting: true };
      view("online");
      refresh();
      updateLobby("Rejoining your private room…");
      pollOnline(0);
    } catch { /* Ignore an unreadable saved session. */ }
  }

  $("create-room").onclick = safe(() => enterOnline("create"));
  $("join-room").onsubmit = safe(event => { event.preventDefault(); return enterOnline("join"); });
  $("copy-invite").onclick = safe(async () => {
    const code = onlineRoom?.state?.code;
    if (!code) return;
    const url = new URL(location.href);
    url.hash = "invite=" + code;
    $("invite-link").value = url.href;
    $("invite-link-label").hidden = false;
    try {
      await navigator.clipboard.writeText(url.href);
      updateLobby("Invite copied. The first friend to join uses it.");
    } catch {
      $("invite-link").select();
      updateLobby("Copy the selected link to invite your friend.");
    }
  });
  $("leave-room").onclick = safe(() => {
    if (onlineRoom?.state?.phase === "playing" && !confirm("Leave this room and end the duel?")) return;
    return leaveOnline();
  });
  $("open-duel").onclick = () => {
    view("play");
    $("arena").scrollIntoView({ block: "start" });
  };
  $("start").onclick = safe(start);
  $("forfeit").onclick = safe(() => {
    if (!confirm("Abandon this match? No XP will be awarded.")) return;
    if (matchMode === "online") return leaveOnline();
    clearTimeout(aiTimer);
    aiTimer = null;
    cancelScene();
    battle = null;
    document.body.classList.remove("dueling");
    $("arena").hidden = true;
    refresh();
    notice("Match abandoned. Existing pending progression retained.");
  });
  for (const id of ["setup-fast-speed", "fast-speed"]) {
    $(id).onchange = () => {
      const fast = $(id).checked;
      $("setup-fast-speed").checked = fast;
      $("fast-speed").checked = fast;
      $("arena").classList.toggle("fast-duel", fast);
    };
  }
  reducedMotion.addEventListener?.("change", () => {
    if (!motionEnabled()) scene?.finish();
  });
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
    if (onlineRoom || joiningRoom) throw Error("Leave the private room before replacing your characters.");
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
  function showPortal(state, message) {
    $("portal-stage").dataset.state = state;
    $("portal-message").textContent = message;
  }
  async function portalAction(state, prompt, operation) {
    if (portalBusy) return;
    portalBusy = true;
    showPortal(state, prompt);
    status();
    try {
      const message = await operation();
      showPortal("success", message);
      notice(message);
    } catch (error) {
      showPortal("error", error.message);
      notice(error.message);
    } finally {
      portalBusy = false;
      status();
    }
  }
  function requireScanWindow() {
    if (onlineRoom || joiningRoom) throw Error("Leave the private room before switching loaded characters.");
    if (battle && !battle.finished)
      throw Error("Finish the match before switching loaded characters");
  }
  function loadPortalCharacter(w) {
    requireScanWindow();
    const i = company.findIndex(c => c.value.instanceId === w.value.instanceId);
    if (i >= 0) {
      if (company[i].dirty)
        throw Error(
          "Progress pending — export or save before refreshing this character",
        );
      company[i] = w;
    } else company.push(w);
    refresh();
    return "Loaded — you can remove your character now. " + w.value.nickname + " is ready to play.";
  }
  const scannedCharacter = (save, source) => Object.assign(FSI.loadCharacter(save), { source });
  $("portal-characters").onclick = () => view("characters");
  $("scan").onclick = () => portalAction("reading", "Reading the presented tag…", () => {
    requireScanWindow();
    return loadPortalCharacter(FSI.readOnce(reader));
  });
  $("simulate-scan").onclick = () => portalAction("reading", "Opening the simulated portal…", () => {
    requireScanWindow();
    reader.connect();
    reader.present(tags[Number($("tag").value)]);
    try {
      return loadPortalCharacter(FSI.readOnce(reader));
    } finally {
      reader.remove();
      presented = -1;
    }
  });
  $("phone-scan").onclick = () => portalAction("reading", "Hold a character tag against your phone.", async () => {
    requireScanWindow();
    phoneScan = new AbortController();
    status();
    try {
      const save = await FSI.scanPhone(phoneScan.signal);
      return loadPortalCharacter(scannedCharacter(save, "phone"));
    } finally {
      phoneScan = null;
    }
  });
  $("cancel-phone").onclick = () => phoneScan?.abort();
  $("usb-connect").onclick = () => portalAction("reading", "Choose your portal in the browser’s USB picker.", async () => {
    await usb.connect();
    return "USB portal connected. Scan a character when ready.";
  });
  $("usb-scan").onclick = () => portalAction("reading", "Hold a character tag at the USB portal.", async () => {
    requireScanWindow();
    return loadPortalCharacter(scannedCharacter(await usb.read(), "usb"));
  });
  $("usb-disconnect").onclick = () => portalAction("ready", "Disconnecting the USB portal…", async () => {
    await usb.disconnect();
    return "USB portal disconnected. Loaded characters remain playable.";
  });
  $("effects").onchange = () => {
    document.body.classList.toggle("no-motion", !$("effects").checked);
    if (!motionEnabled()) scene?.finish();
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
  updateLobby();
  function showInvite() {
    const invite = new URLSearchParams(globalThis.location?.hash?.slice(1)).get("invite");
    if (invite && /^[A-Z0-9]{8}$/i.test(invite)) {
      $("invite-code").value = "FSI-" + invite.toUpperCase();
      view("online");
    }
  }
  window.addEventListener("hashchange", showInvite);
  showInvite();
  const incomingCharacter = FSI.receiveDuelCharacter?.();
  if (incomingCharacter) {
    view("online");
    joiningRoom = true;
    refresh();
    updateLobby("Receiving your character from PMOG…");
    safe(async () => {
      try {
        let save = await incomingCharacter;
        // A returning player may have earned more XP on the online site.
        try {
          const stored = JSON.parse(localStorage.getItem("fsi.characters.v1") || "[]");
          const local = stored.find(entry => entry?.instanceId === save.instanceId && entry.characterId === save.characterId);
          if (local) {
            const validated = FSI.validateSave(local);
            if (validated.saveRevision > save.saveRevision ||
                (validated.saveRevision === save.saveRevision && validated.xp > save.xp)) save = validated;
          }
        } catch { /* The transferred snapshot works even when browser storage is unavailable. */ }
        add(save);
        $("online-character").value = save.instanceId;
        saveOnlineSession();
        notice(`${save.nickname} is ready for Private Duel.`);
      } finally {
        joiningRoom = false;
        refresh();
        updateLobby();
      }
    })();
  } else {
    restoreOnlineSession();
  }
})();

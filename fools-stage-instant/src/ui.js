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
        node("div", d.symbol, "portrait"),
        node("div", "Placeholder emblem · artwork pending", "placeholder"),
        node("h3", w.value.nickname),
        node("div", d.class + " / " + d.element, "meta"),
        node("blockquote", d.lore),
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
    $("arena").hidden = false;
    $("turn").textContent = battle.finished
      ? "Curtain call"
      : `Turn ${battle.turns + 1} · ${battle.participants[battle.turn].nickname}`;
    $("combatants").replaceChildren();
    battle.participants.forEach((p, i) => {
      const c = node(
        "article",
        undefined,
        "fighter" + (!battle.finished && battle.turn === i ? " current" : ""),
      );
      const hp = node("progress");
      hp.max = p.stats.hp;
      hp.value = p.hp;
      hp.setAttribute("aria-label", p.nickname + " health");
      c.append(
        node("h3", p.nickname),
        hp,
        node(
          "p",
          `${p.hp}/${p.stats.hp} HP · ${p.energy}/${p.stats.energy} energy${p.guard ? " · Guard active" : ""}`,
        ),
      );
      $("combatants").append(c);
    });
    $("actions").replaceChildren();
    const seat = battle.turn,
      p = battle.participants[seat];
    FSI.actions(p).forEach((id) => {
      const a = FSI.abilities[id],
        target = a.target === "self" ? seat : 1 - seat,
        b = button(a.name, () => take(id));
      b.title = a.description;
      b.append(
        node(
          "small",
          a.cost +
            " energy" +
            (p.cooldowns[id] ? " · " + p.cooldowns[id] + " turn cooldown" : ""),
        ),
      );
      if (a.target === "enemy") {
        const difficulty = 10 - battle.participants[target].stats.defense,
          needed = difficulty - p.stats.accuracy - (a.accuracy || 0);
        b.append(
          node(
            "span",
            Math.min(95, Math.max(5, (21 - Math.max(2, needed)) * 5)) +
              "% hit chance",
          ),
        );
      }
      b.disabled =
        !!FSI.actionError(battle, seat, id, target) ||
        (matchMode !== "local" && seat === 1);
      $("actions").append(b);
    });
    $("log").replaceChildren(...battle.log.map((s) => node("li", s)));
    $("log").scrollTop = $("log").scrollHeight;
    $("forfeit").disabled = battle.finished;
    $("result").replaceChildren();
    if (battle.finished) {
      $("result").append(
        node(
          "p",
          battle.winner === null
            ? "A draw. Both wanderers live to try again."
            : battle.participants[battle.winner].nickname + " wins the duel.",
        ),
        button("Rematch", start),
        button("Save / export progress", () => view("characters")),
        button("Save later", () =>
          notice("Progress retained. Play again or export before closing."),
        ),
      );
    }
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
        550,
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
  }
  $("start").onclick = safe(start);
  $("forfeit").onclick = () => {
    if (!confirm("Abandon this match? No XP will be awarded.")) return;
    clearTimeout(timer);
    battle = null;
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

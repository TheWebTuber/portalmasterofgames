(() => {
  const find = (selector) => document.querySelector(selector);
  const query = find("#query");
  const extras = find(".extras");
  const dialog = find("#game-details");
  const featured = [3527290, 1975580, 322330, 641990]
    .map((id) => gameCatalog.find((game) => game.id === id))
    .filter(Boolean);
  let current = 0;

  function cover(game) {
    const img = new Image();
    img.alt = "";
    img.loading = "lazy";
    img.src = "images/game-library/" + (game.id === "feud" ? "feud.png" : game.id + ".jpg");
    if (game.id === "feud") img.className = "wordmark";
    img.onerror = () => {
      img.hidden = true;
    };
    return img;
  }

  function gameplay(link, game) {
    link.hidden = !game.video;
    if (game.video) link.href = "https://www.youtube.com/watch?v=" + game.video;
    else link.removeAttribute("href");
  }

  function showDetails(game) {
    find(".poster").replaceChildren(cover(game));
    find("#game-title").textContent = game.title;
    find("#game-genre").textContent = [game.genre, game.price, game.steam && "Steam library", game.played && "Played"]
      .filter(Boolean).join(" · ");
    find("#about").textContent = game.about;
    find("#game-modes").textContent = game.modes.join(" · ");
    find("#mode-note").textContent = game.modeNote || "";
    gameplay(find("#game-video"), game);
    const external = find(".external");
    external.href = game.site || "https://store.steampowered.com/app/" + game.id + "/";
    external.textContent = game.site ? "Official site ↗" : "View on Steam ↗";
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  dialog.querySelector(".dismiss").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  function spotlight(index) {
    current = (index + featured.length) % featured.length;
    const game = featured[current];
    const scene = new Image();
    scene.alt = "";
    scene.src = "images/game-library/" + game.id + "-wide.jpg";
    find(".scene").replaceChildren(scene);
    find("#featured-title").textContent = game.title;
    find("#featured-intro").textContent = game.intro;
    find("#position").textContent = (current + 1) + " / " + featured.length;
    gameplay(find("#watch"), game);
  }
  find("#more").addEventListener("click", () => showDetails(featured[current]));
  find("#prev").addEventListener("click", () => spotlight(current - 1));
  find("#next").addEventListener("click", () => spotlight(current + 1));
  if (featured.length) spotlight(0);
  else find(".spotlight").hidden = true;

  const normalize = (text) => text.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");
  const cards = gameCatalog.map((game) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "game";
    card.setAttribute("aria-haspopup", "dialog");
    const art = document.createElement("span");
    art.className = "art";
    art.append(cover(game));
    const title = document.createElement("strong");
    title.textContent = game.title;
    const intro = document.createElement("span");
    intro.textContent = game.intro;
    const cost = document.createElement("span");
    cost.className = "game-price";
    cost.dataset.price = game.price;
    cost.textContent = game.price;
    card.append(art, title, cost, intro);
    card.addEventListener("click", () => showDetails(game));
    return { card, game, key: normalize([game.title, game.genre, game.aliases].join(" ")) };
  });

  const byTitle = new Intl.Collator("en", { sensitivity: "base", numeric: true, ignorePunctuation: true });
  function orderGames(sort) {
    // Keep the original featured order intact when switching between sorts.
    const ordered = cards.slice();
    if (sort) {
      const direction = sort === "az" ? 1 : -1;
      ordered.sort((a, b) => direction * byTitle.compare(a.game.title, b.game.title));
    }
    find("#games").replaceChildren(...ordered.map(({ card }) => card));
  }

  const panel = find("#filters");
  const form = find("#filter-form");
  const openFilters = find("#open-filters");
  const showGames = find("#show-games");
  const choices = find("#choices");

  for (const name of [...new Set(gameCatalog.map((game) => game.genre))].sort()) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = "genre";
    input.value = name;
    label.append(input, name);
    find("#genres").append(label);
  }

  // The dialog previews a draft. Only submitting changes the visible library.
  let applied = new FormData(form);

  function matches(filters) {
    const term = normalize(query.value);
    const group = filters.get("collection");
    const status = filters.get("status");
    const mode = filters.get("mode");
    const genres = filters.getAll("genre");
    const price = filters.get("price");
    return ({ game, key }) => key.includes(term)
      && (!group || game.steam)
      && (!status || Boolean(game.played) === (status === "played"))
      && (!mode || game.modes.includes(mode))
      && (!price || game.price === price)
      && (!genres.length || genres.includes(game.genre))
      && (!filters.has("videos") || game.video);
  }

  function filter() {
    const match = matches(applied);
    let count = 0;
    for (const item of cards) {
      item.card.hidden = !match(item);
      if (!item.card.hidden) count++;
    }
    const group = applied.get("collection");
    const filtered = query.value.trim() || applied.get("status") || applied.has("genre")
      || applied.get("mode") || applied.get("price") || applied.has("videos");
    extras.hidden = Boolean(filtered);
    find("#count").textContent = filtered
      ? count + " of " + cards.length + " games"
      : group === "steam"
        ? count + " games · " + extras.querySelectorAll("li").length + " extras below"
        : count + " games I own or have played";
    find("#empty").hidden = count > 0;
  }

  function preview() {
    const count = cards.filter(matches(new FormData(form))).length;
    showGames.disabled = count === 0;
    showGames.textContent = count === 0 ? "No matches" : "Show " + count + (count === 1 ? " game" : " games");
  }

  function renderChoices() {
    choices.replaceChildren();
    for (const input of form.querySelectorAll("input:checked")) {
      if (!input.value) continue;
      const label = input.labels[0].textContent.trim();
      const chip = document.createElement("button");
      chip.type = "button";
      chip.textContent = label;
      chip.setAttribute("aria-label", "Remove " + label);
      chip.addEventListener("click", () => {
        const index = [...choices.children].indexOf(chip);
        if (input.type === "radio") input.closest("fieldset").querySelector("input[checked]").checked = true;
        else input.checked = false;
        applyFilters();
        (choices.children[index] || choices.lastElementChild || openFilters).focus();
      });
      choices.append(chip);
    }
    const total = choices.childElementCount;
    find("#active-filters").hidden = total === 0;
    find("#filter-count").hidden = total === 0;
    find("#filter-count").textContent = total;
  }

  function applyFilters() {
    const previousSort = applied.get("sort");
    applied = new FormData(form);
    if (previousSort !== applied.get("sort")) orderGames(applied.get("sort"));
    renderChoices();
    filter();
  }

  function cancelFilters() {
    for (const input of form.querySelectorAll("input")) {
      input.checked = applied.getAll(input.name).includes(input.value);
    }
    panel.close();
  }

  openFilters.addEventListener("click", () => {
    preview();
    panel.showModal();
    find(".filter-fields").scrollTop = 0;
  });
  form.addEventListener("change", preview);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    applyFilters();
    panel.close();
  });
  find("#reset-filters").addEventListener("click", () => {
    form.reset();
    preview();
  });
  panel.querySelector(".dismiss").addEventListener("click", cancelFilters);
  panel.addEventListener("cancel", (event) => {
    event.preventDefault();
    cancelFilters();
  });
  panel.addEventListener("click", (event) => {
    if (event.target === panel) cancelFilters();
  });

  query.addEventListener("input", filter);
  find("#clear-filters").addEventListener("click", () => {
    form.reset();
    applyFilters();
    openFilters.focus();
  });
  find("#clear").addEventListener("click", () => {
    query.value = "";
    form.reset();
    applyFilters();
    query.focus();
  });
  orderGames();
  filter();
})();

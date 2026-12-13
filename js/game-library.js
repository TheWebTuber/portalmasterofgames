(() => {
  const find = (selector) => document.querySelector(selector);
  const query = find("#query");
  const collection = find("#collection");
  const extras = find(".extras");
  const genre = find("#genre");
  const price = find("#price");
  const sort = find("#sort");
  const channel = find(".video-only");
  const dialog = find("dialog");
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
    gameplay(find("#game-video"), game);
    const external = find(".external");
    external.href = game.site || "https://store.steampowered.com/app/" + game.id + "/";
    external.textContent = game.site ? "Official site ↗" : "View on Steam ↗";
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  find(".dismiss").addEventListener("click", () => dialog.close());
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
  function orderGames() {
    // Keep the original featured order intact when switching between sorts.
    const ordered = cards.slice();
    if (sort.value) {
      const direction = sort.value === "az" ? 1 : -1;
      ordered.sort((a, b) => direction * byTitle.compare(a.game.title, b.game.title));
    }
    find("#games").replaceChildren(...ordered.map(({ card }) => card));
  }

  for (const name of [...new Set(gameCatalog.map((game) => game.genre))].sort()) {
    genre.add(new Option(name, name));
  }

  function filter() {
    const term = normalize(query.value);
    const videosOnly = channel.getAttribute("aria-pressed") === "true";
    const group = collection.value;
    let count = 0;
    for (const { card, game, key } of cards) {
      card.hidden = !key.includes(term) || (genre.value && genre.value !== game.genre)
        || (price.value && price.value !== game.price)
        || (videosOnly && !game.video) || (group && !game[group]);
      if (!card.hidden) count++;
    }
    const filtered = Boolean(term || genre.value || price.value || videosOnly);
    extras.hidden = filtered || group === "played";
    find("#count").textContent = filtered
      ? count + " of " + cards.length + " games"
      : group === "steam"
        ? count + " games · " + extras.querySelectorAll("li").length + " extras below"
        : group === "played" ? count + " games I’ve played" : count + " games I own or have played";
    find("#empty").hidden = count > 0;
  }

  query.addEventListener("input", filter);
  collection.addEventListener("change", filter);
  genre.addEventListener("change", filter);
  price.addEventListener("change", filter);
  sort.addEventListener("change", orderGames);
  channel.addEventListener("click", () => {
    channel.setAttribute("aria-pressed", channel.getAttribute("aria-pressed") !== "true");
    filter();
  });
  find("#clear").addEventListener("click", () => {
    query.value = genre.value = collection.value = price.value = "";
    channel.setAttribute("aria-pressed", "false");
    filter();
    query.focus();
  });
  orderGames();
  filter();
})();

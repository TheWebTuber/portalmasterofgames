// Private rooms use short HTTPS requests so the game can stay on static hosting.
FSI.roomClient = (configured = "", page = globalThis.location) => {
  let endpoint = null;
  const loopback = page && ["localhost", "127.0.0.1", "[::1]"].includes(page.hostname);
  if (configured.trim() === "same-origin") {
    if (page?.protocol === "https:" || loopback) endpoint = page.origin;
  } else if (configured.trim() && page) {
    try {
      const address = new URL(configured, page.href);
      if (address.protocol === "https:" && !address.username && !address.password) endpoint = address.origin;
    } catch { /* Leave remote play unavailable for an invalid endpoint. */ }
  } else if (loopback) {
    endpoint = page.origin;
  }

  async function send(command, { token, data } = {}) {
    if (!endpoint) throw Error("Open the game through the local room server to try Private Duel.");
    const headers = {};
    if (token) headers.Authorization = "Bearer " + token;
    if (data) headers["Content-Type"] = "application/json";
    let response;
    try {
      response = await fetch(endpoint + "/api/duels/" + command, {
        method: data ? "POST" : "GET",
        headers,
        body: data ? JSON.stringify(data) : undefined,
        signal: AbortSignal.timeout(6000),
        credentials: "omit",
        cache: "no-store",
      });
    } catch {
      throw Error("The room server could not be reached.");
    }
    if (response.status === 204) return null;
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = Error(result.error || "The room server could not complete that request.");
      error.status = response.status;
      throw error;
    }
    return result;
  }

  const publicProfile = character => ({ characterId: character.characterId, nickname: character.nickname });
  return {
    available: endpoint !== null,
    endpoint,
    create: character => send("create", { data: { character: publicProfile(character) } }),
    join: (code, character) => send("join", { data: { code, character: publicProfile(character) } }),
    state: (token, revision = -1) => send("state?since=" + revision, { token }),
    move: (token, ability, turn) => send("move", { token, data: { ability, turn } }),
    leave: token => send("leave", { token, data: {} }),
  };
};

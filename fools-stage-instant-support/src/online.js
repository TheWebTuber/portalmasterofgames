// Private rooms use short HTTPS requests so the game can stay on static hosting.
FSI.pmogOrigin = "https://pmog.creatorpromote.com";
FSI.publicDuelUrl = "https://fools-stage-instant-online.creatorpromote.com/fools-stage-instant";

(() => {
  const duelOrigin = new URL(FSI.publicDuelUrl).origin;
  const transferHash = "#receive-character";
  const readyMessage = "fsi.character-ready";
  const saveMessage = "fsi.character-save";
  const transferTimeout = 12_000;

  FSI.openDuelWithCharacter = (value) => {
    const save = FSI.validateSave(value);
    const duelTab = window.open(FSI.publicDuelUrl + transferHash, "_blank");
    if (!duelTab) throw Error("Allow this site to open a new tab, then try Play online again.");

    return new Promise((resolve, reject) => {
      function sendCharacter(event) {
        if (event.origin !== duelOrigin || event.source !== duelTab || event.data !== readyMessage) return;
        window.removeEventListener("message", sendCharacter);
        clearTimeout(timeout);
        duelTab.postMessage({ type: saveMessage, save }, duelOrigin);
        resolve();
      }

      const timeout = setTimeout(() => {
        window.removeEventListener("message", sendCharacter);
        reject(Error("The online tab did not accept the character. Try Play online again."));
      }, transferTimeout);
      window.addEventListener("message", sendCharacter);
    });
  };

  FSI.receiveDuelCharacter = () => {
    if (globalThis.location?.origin !== duelOrigin || location.hash !== transferHash) return null;
    history.replaceState(null, "", location.pathname + location.search);
    const opener = window.opener;
    if (!opener) return Promise.reject(Error("Open Play online from My characters on the PMOG game page."));

    return new Promise((resolve, reject) => {
      function finish() {
        window.removeEventListener("message", receiveCharacter);
        clearTimeout(timeout);
        window.opener = null;
      }

      function receiveCharacter(event) {
        if (event.origin !== FSI.pmogOrigin || event.source !== opener || event.data?.type !== saveMessage) return;
        finish();
        try {
          resolve(FSI.validateSave(event.data.save));
        } catch (error) {
          reject(error);
        }
      }

      const timeout = setTimeout(() => {
        finish();
        reject(Error("No character arrived. Return to the PMOG tab and click Play online again."));
      }, transferTimeout);
      window.addEventListener("message", receiveCharacter);
      opener.postMessage(readyMessage, FSI.pmogOrigin);
    });
  };
})();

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

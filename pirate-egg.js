(() => {
  const SECRET = "mi sento un pirata giocoso";
  const COLORS = [
    { name: "Blu", emoji: "🔵" },
    { name: "Verde", emoji: "🟢" },
    { name: "Giallo", emoji: "🟡" },
    { name: "Arancione", emoji: "🟠" },
    { name: "Viola", emoji: "🟣" }
  ];
  let board = [];
  let selected = -1;
  let score = 0;
  let moves = 0;
  let root;

  function randomLevel() { return Math.floor(Math.random() * 3); }
  function neighbours(a, b) {
    const ar = Math.floor(a / 4), ac = a % 4;
    const br = Math.floor(b / 4), bc = b % 4;
    return Math.abs(ar - br) + Math.abs(ac - bc) === 1;
  }
  function draw() {
    const grid = root.querySelector(".pirate-grid");
    grid.innerHTML = "";
    board.forEach((level, index) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "pirate-ball" + (selected === index ? " selected" : "");
      tile.textContent = COLORS[level].emoji;
      tile.setAttribute("aria-label", "Pallina " + COLORS[level].name);
      tile.addEventListener("click", () => choose(index));
      grid.appendChild(tile);
    });
    root.querySelector(".pirate-score").textContent = "Punti: " + score;
    root.querySelector(".pirate-moves").textContent = "Fusioni: " + moves;
  }
  function choose(index) {
    if (selected === -1) {
      selected = index;
      draw();
      return;
    }
    if (selected === index) {
      selected = -1;
      draw();
      return;
    }
    const first = selected;
    if (neighbours(first, index) && board[first] === board[index]) {
      if (board[first] < COLORS.length - 1) {
        board[first]++;
        board[index] = randomLevel();
        score += (board[first] + 1) * 10;
        moves++;
      } else {
        board[index] = randomLevel();
        score += 50;
        moves++;
      }
      selected = -1;
    } else {
      selected = index;
    }
    draw();
  }
  function reset() {
    board = Array.from({ length: 16 }, randomLevel);
    selected = -1;
    score = 0;
    moves = 0;
    draw();
  }
  function close() {
    if (root) root.remove();
    root = null;
  }
  function open() {
    if (root) return;
    root = document.createElement("section");
    root.className = "pirate-game";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", "pirate-title");
    root.innerHTML = `
      <div class="pirate-card">
        <button class="pirate-close" type="button" aria-label="Chiudi gioco">✕</button>
        <div class="pirate-kicker">🏴‍☠️ EASTER EGG SBLOCCATO</div>
        <h2 id="pirate-title">PIRATA GIOCOSO!</h2>
        <p>Unisci due palline uguali vicine per creare una pallina di livello superiore.</p>
        <div class="pirate-stats"><strong class="pirate-score">Punti: 0</strong><strong class="pirate-moves">Fusioni: 0</strong></div>
        <div class="pirate-grid" aria-label="Griglia di palline"></div>
        <div class="pirate-actions"><button class="pirate-reset" type="button">↻ Ricomincia</button><button class="pirate-done" type="button">Torna alla chat</button></div>
        <small>Seleziona due palline dello stesso colore una accanto all'altra.</small>
      </div>`;
    document.body.appendChild(root);
    root.querySelector(".pirate-close").addEventListener("click", close);
    root.querySelector(".pirate-done").addEventListener("click", close);
    root.querySelector(".pirate-reset").addEventListener("click", reset);
    root.addEventListener("click", event => { if (event.target === root) close(); });
    reset();
    root.querySelector(".pirate-close").focus();
  }
  window.SchalkePirateEgg = { open, matches: text => String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase() === SECRET };
})();
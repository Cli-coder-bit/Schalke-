
const messages = document.getElementById("messages");
const input = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");

let membersDB = null;
let kingdomDB = null;

// Caricamento dei registri ufficiali
async function loadDatabases() {
  try {
    const [members, kingdom] = await Promise.all([
      fetch("./members.json"),
      fetch("./vastistardia.json")
    ]);

    if (!members.ok || !kingdom.ok) {
      throw new Error("Registri non disponibili");
    }

    membersDB = await members.json();
    kingdomDB = await kingdom.json();

    console.log("SCHALKE: Registri caricati!");
  } catch (error) {
    console.error("Errore registri:", error);
  }
}


function addMessage(text, type, save = true) {
  const p = document.createElement("p");
  p.className = type;
  p.textContent = text;
  messages.appendChild(p);
  messages.scrollTop = messages.scrollHeight;

  if (save) {
    const history = JSON.parse(
      localStorage.getItem("schalke_chat_history") || "[]"
    );

    history.push({ text, type });

    // Conserva al massimo 200 messaggi
    localStorage.setItem(
      "schalke_chat_history",
      JSON.stringify(history.slice(-200))
    );
  }
}

function restoreChat() {
  const history = JSON.parse(
    localStorage.getItem("schalke_chat_history") || "[]"
  );

  messages.innerHTML = "";

  if (history.length === 0) {
    addMessage("SCHALKE: Sono pronto! 😎", "bot");
    return;
  }

  history.forEach(message => {
    addMessage(message.text, message.type, false);
  });
}


function normalize(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

// Calcoli matematici semplici
function calculate(text) {
  const match = text.match(
    /(-?\d+(?:[.,]\d+)?)\s*([+\-*/x])\s*(-?\d+(?:[.,]\d+)?)/
  );

  if (!match) return null;

  const a = Number(match[1].replace(",", "."));
  const b = Number(match[3].replace(",", "."));
  const op = match[2];

  let result;

  switch (op) {
    case "+": result = a + b; break;
    case "-": result = a - b; break;
    case "*":
    case "x": result = a * b; break;
    case "/":
      if (b === 0) return "Non è possibile dividere per zero!";
      result = a / b;
      break;
  }

  return Number.isFinite(result)
    ? `🧠 Il risultato è ${result}.`
    : "Non riesco a calcolare questo risultato.";
}

function answer(text) {
  
  const q = normalize(text);
    // SCHALKE SCHOOL: insegnamento di nuovi membri
  if (q.startsWith("insegna a schalke:")) {
    const data = text.split(":")[1];

    if (!data) {
      return "Scrivi: nome, codice, grado";
    }

    const parts = data.split(",").map(x => x.trim());

    if (parts.length < 2) {
      return "Servono almeno nome e codice!";
    }

    const result = SchalkeSchool.teach({
      name: parts[0],
      code: parts[1],
      rank: parts[2] || "Non specificato"
    });

    return result.message;
  }
// RESET CHAT
if (q.startsWith("resetta chat")) {
  localStorage.removeItem("schalke_chat_history");
  messages.innerHTML = "";
  addMessage("SCHALKE: Chat azzerata! 💜", "bot");
  return "";
}
  if (!membersDB || !kingdomDB) {
    return "⚠️ Non riesco ancora a consultare i registri.";
  }

  // Matematica
  const math = calculate(q);
  if (math !== null) return math;

  // Ricerca membri
  if (
    q.includes("membri") ||
    q.includes("membro") ||
    q.includes("chi e") ||
    q.includes("codice")
  ) {
    const learnedMembers = SchalkeSchool.getLessons();

const allMembers = [
  ...membersDB.members,
  ...learnedMembers
];

const found = allMembers.filter(member => {
  const name = normalize(member.name || "");
  const code = normalize(member.code || "");

  return q.includes(name) || q.includes(code);
});

    if (found.length > 0) {
      return found.map(member =>
        `👤 ${member.name}\n` +
        `Codice: ${member.code}\n` +
        `Grado: ${member.rank || "Non specificato"}`
      ).join("\n\n");
    }

    if (
      q.includes("membri") ||
      q.includes("membro")
    ) {
      return "📚 Nel registro risultano " +
        membersDB.members.length +
        " membri identificati.";
    }

    return "Non trovo questo membro nel registro ufficiale.";
  }

  // Informazioni su Vastistardia
  const kingdom = kingdomDB.kingdom;

  if (q.includes("popolazione")) {
    return `🏰 Vastistardia ha una popolazione ufficiale di ${kingdom.population} abitanti.`;
  }

  if (q.includes("capitale")) {
    return `🏛️ La capitale è ${kingdom.capital}.`;
  }

  if (q.includes("motto") || q.includes("frase ufficiale")) {
    return "👑 " + kingdom.mottos.join("\n");
  }

  if (q.includes("simbolo")) {
    return `Il simbolo ufficiale è ${kingdom.symbol}.`;
  }

  if (q.includes("vastistardia")) {
    return `🏰 ${kingdom.name}\n` +
      `Capitale: ${kingdom.capital}\n` +
      `Popolazione: ${kingdom.population}\n` +
      `Simbolo: ${kingdom.symbol}`;
  }

  if (q.includes("ciao") || q.includes("salve")) {
    return "💜 Ciao! Sono SCHALKE, l'IA di Vastistardia.";
  }

  return "🧠 Non conosco ancora questa risposta. " +
    "Non voglio inventare informazioni!";
}
function sendMessage() {
  const text = input.value.trim();

  if (!text) return;

  addMessage("TU: " + text, "user");
  input.value = "";

  const reply = answer(text);

  if (!reply) return;

  setTimeout(() => {
    addMessage("SCHALKE: " + reply, "bot");
  }, 250);
}

sendButton.addEventListener("click", sendMessage);

input.addEventListener("keydown", event => {
  if (event.key === "Enter") sendMessage();
});

// Avvio
restoreChat();
loadDatabases();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(() => console.log("SCHALKE: Service Worker attivo!"))
      .catch(error => console.error(error));
  });
                                           }

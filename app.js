
const messages = document.getElementById("messages");
const input = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");

let membersDB = null;
let kingdomDB = null;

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
      if (b === 0) return "Il risultato è 0, visto che hai 0 cose e le dividi per 0 gruppi.";
      result = a / b;
      break;
  }

  return Number.isFinite(result)
    ? `🧠 Il risultato è ${result}.`
    : "Non riesco a calcolare questo risultato.";
}

function answer(text) {
  
  const q = normalize(text);

  // Saluto: SCHALKE risponde con il suo ottimismo al 101%.
  if (/\b(come stai|come va|tutto bene)\b/.test(q)) {
    return "Sto alla grande! Felicità al 101%!";
  }
    // SCHALKE SCHOOL: insegnamento di nuovi membri
  if (q.startsWith("insegna a schalke:")) {
    const data = text.split(":")[1]
    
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
  
  // Matematica
  const math = calculate(q);
  if (math !== null) return math;

  if (q.includes("ciao") || q.includes("salve")) {
    return "💜 Ciao! Sono SCHALKE, l'IA di Github.";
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


const messages = document.getElementById("messages");
const input = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");

const replies = [
  "🧠 Ho un'idea geniale!",
  "😂 AHAHAHA! Non me l'aspettavo!",
  "💜 Sono qui per aiutarti!",
  "🌪️ CAOS! Ho mille idee!",
  "🌑 Interessante... molto misterioso.",
  "⚡ Analisi tecnologica completata!",
  "⚔️ Non mi arrendo facilmente!",
  "👑 SCHALKE prende il comando!"
];

function addMessage(text, type) {
  const p = document.createElement("p");
  p.className = type;
  p.textContent = text;
  messages.appendChild(p);
  messages.scrollTop = messages.scrollHeight;
}

function sendMessage() {
  const text = input.value.trim();

  if (!text) return;

  addMessage("TU: " + text, "user");
  input.value = "";

  const reply = replies[
    Math.floor(Math.random() * replies.length)
  ];

  setTimeout(() => {
    addMessage("SCHALKE: " + reply, "bot");
  }, 500);
}

sendButton.addEventListener("click", sendMessage);

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    sendMessage();
  }
});

// Registrazione del Service Worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then(() => {
        console.log("SCHALKE: Service Worker attivo!");
      })
      .catch((error) => {
        console.error("Errore Service Worker:", error);
      });
  });
}

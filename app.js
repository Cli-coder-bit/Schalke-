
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

  // SOS: la sicurezza ha la priorità sulle risposte ordinarie.
  if (/\bsos\b/.test(q)) {
    return "Stai bene? Se sei in pericolo, non restare in chat: chiama subito il 112.";
  }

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



// SCHALKE LIVE — conversazione vocale tramite API vocali del browser.
(function initSchalkeLive() {
  const liveButton = document.getElementById("liveButton");
  const stopButton = document.getElementById("liveStopButton");
  const interruptButton = document.getElementById("liveInterruptButton");
  const livePanel = document.querySelector(".live-panel");
  const liveStatus = document.getElementById("liveStatus");
  const voiceSelect = document.getElementById("liveVoiceSelect");
  const voiceInfo = document.getElementById("liveVoiceInfo");
  if (!liveButton || !stopButton || !liveStatus) return;

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let liveActive = false;
  let speaking = false;
  let recognitionRunning = false;

  let availableVoices = [];
  const VOICE_KEY = "schalke_live_voice_uri";

  function refreshVoices() {
    if (!("speechSynthesis" in window) || !voiceSelect) return;
    availableVoices = window.speechSynthesis.getVoices();
    const italian = availableVoices.filter(v => /^it(-|_)/i.test(v.lang || ""));
    const preferred = italian.find(v => /google/i.test(v.name + " " + v.voiceURI) && /(3|third|voce)/i.test(v.name + " " + v.voiceURI))
      || italian.find(v => /google/i.test(v.name + " " + v.voiceURI));
    const saved = localStorage.getItem(VOICE_KEY);
    voiceSelect.innerHTML = "";
    if (!availableVoices.length) {
      voiceSelect.add(new Option("Voci non ancora disponibili", ""));
      if (voiceInfo) voiceInfo.textContent = "Il browser non ha ancora restituito l'elenco delle voci.";
      return;
    }
    availableVoices.forEach((voice, index) => {
      const label = voice.name + " (" + voice.lang + ")" + (voice.default ? " — predefinita" : "");
      voiceSelect.add(new Option(label, voice.voiceURI || String(index)));
    });
    let selected = availableVoices.find(v => v.voiceURI === saved);
    if (!selected && preferred) selected = preferred;
    if (!selected) selected = availableVoices.find(v => /^it(-|_)/i.test(v.lang || "") && v.default) || italian[0] || availableVoices[0];
    voiceSelect.value = selected ? (selected.voiceURI || String(availableVoices.indexOf(selected))) : "";
    if (voiceInfo) {
      const hasGoogleItalian = italian.some(v => /google/i.test(v.name + " " + v.voiceURI));
      voiceInfo.textContent = hasGoogleItalian
        ? "Voce italiana Google rilevata. Seleziona quella desiderata dall’elenco."
        : "La voce Google TTS/Voce 3 non compare nell’elenco del browser. Verifica che Google sia il motore TTS Android e riapri SCHALKE.";
    }
  }

  if (voiceSelect) {
    voiceSelect.addEventListener("change", () => {
      const chosen = availableVoices.find(v => (v.voiceURI || String(availableVoices.indexOf(v))) === voiceSelect.value);
      if (chosen) localStorage.setItem(VOICE_KEY, chosen.voiceURI || "");
    });
  }
  if ("speechSynthesis" in window) {
    refreshVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", refreshVoices);
    setTimeout(refreshVoices, 500);
  }

  function getName() {
    return (localStorage.getItem("schalke_user_name") ||
      localStorage.getItem("schalke_profile_name") || "").trim();
  }

  function setStatus(message, mode) {
    liveStatus.textContent = message;
    if (livePanel) {
      livePanel.classList.toggle("is-listening", mode === "listening");
      livePanel.classList.toggle("is-speaking", mode === "speaking");
    }
    if (interruptButton) interruptButton.hidden = mode !== "speaking";
  }

  function startRecognition() {
    if (!liveActive || speaking || !recognition || recognitionRunning) return;
    try { recognition.start(); } catch (error) {}
  }

  function speak(text) {
    if (!liveActive || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "it-IT";
    utterance.rate = 1;
    utterance.pitch = 1.03;
    const savedVoice = voiceSelect && voiceSelect.value;
    const chosenVoice = availableVoices.find(v => (v.voiceURI || String(availableVoices.indexOf(v))) === savedVoice);
    if (chosenVoice) utterance.voice = chosenVoice;

    utterance.onstart = () => {
      speaking = true;
      setStatus("SCHALKE sta parlando…", "speaking");
    };
    utterance.onend = () => {
      speaking = false;
      if (liveActive) {
        setStatus("Ti ascolto…", "listening");
        setTimeout(startRecognition, 350);
      }
    };
    utterance.onerror = () => {
      speaking = false;
      if (liveActive) {
        setStatus("Ti ascolto…", "listening");
        setTimeout(startRecognition, 350);
      }
    };
    window.speechSynthesis.speak(utterance);
  }

  function voiceLineFor(text, reply) {
    const q = normalize(text);
    const name = getName();
    if (q.startsWith("buongiorno")) {
      return name ? "Buongiorno " + name + "! Sono Sholkheh!" : "Buongiorno! Sono Sholkheh!";
    }
    const result = reply.match(/Il risultato è\s*(-?\d+(?:[.,]\d+)?)/i);
    if (result) return "Il risultato è " + result[1] + "!";
    if (/\b(a presto|arrivederci|buona notte)\b/.test(q) && q.length < 45) {
      return name ? "Allora a presto " + name + "!" : "Allora a presto!";
    }
    return reply.replace(/SCHALKE/gi, "Sholkheh");
  }

  function handleFinalTranscript(transcript) {
    const text = transcript.trim();
    if (!text || !liveActive) return;
    addMessage("TU: " + text, "user");
    const reply = answer(text);
    if (!reply) {
      speaking = false;
      setTimeout(startRecognition, 250);
      return;
    }
    addMessage("SCHALKE: " + reply, "bot");
    speak(voiceLineFor(text, reply));
  }

  function stopLive() {
    liveActive = false;
    speaking = false;
    if (recognition) {
      try { recognition.stop(); } catch (error) {}
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    recognitionRunning = false;
    liveButton.hidden = false;
    stopButton.hidden = true;
    if (interruptButton) interruptButton.hidden = true;
    setStatus("Live terminato", "");
  }

  liveButton.addEventListener("click", () => {
    if (liveActive) return;
    if (!Recognition || !("speechSynthesis" in window)) {
      setStatus("Questo browser non supporta tutte le funzioni vocali. Prova Chrome.", "");
      return;
    }
    recognition = new Recognition();
    recognition.lang = "it-IT";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onstart = () => {
      recognitionRunning = true;
      if (!speaking) setStatus("Ti ascolto…", "listening");
    };
    recognition.onresult = event => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) transcript += event.results[i][0].transcript + " ";
      }
      if (transcript.trim()) {
        speaking = true;
        try { recognition.stop(); } catch (error) {}
        handleFinalTranscript(transcript);
      }
    };
    recognition.onerror = event => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setStatus("Microfono non autorizzato: abilita il permesso nelle impostazioni del browser.", "");
        stopLive();
      } else if (event.error !== "no-speech" && liveActive) {
        setStatus("Problema con il microfono: " + event.error, "");
      }
    };
    recognition.onend = () => {
      recognitionRunning = false;
      if (liveActive && !speaking) setTimeout(startRecognition, 350);
    };

    liveActive = true;
    liveButton.hidden = true;
    stopButton.hidden = false;
    setStatus("SCHALKE si sta preparando…", "speaking");
    speak("Ciao! Sono Sholkheh, pronto a parlare con te!");
  });

  stopButton.addEventListener("click", stopLive);
  if (interruptButton) {
    interruptButton.addEventListener("click", () => {
      if (!liveActive) return;
      window.speechSynthesis.cancel();
      speaking = false;
      setStatus("Ti ascolto…", "listening");
      setTimeout(startRecognition, 250);
    });
  }
})();

// Avvio
restoreChat();
if (typeof loadDatabases === "function") loadDatabases();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(() => console.log("SCHALKE: Service Worker attivo!"))
      .catch(error => console.error(error));
  });
                                           }

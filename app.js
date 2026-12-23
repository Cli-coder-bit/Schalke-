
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

// SCHALKE MATEMATICA MEDIA — parser sicuro, senza eval().
function calculate(text) {
  const raw = String(text).toLowerCase().replace(/,/g, ".").trim();
  if (!raw) return null;
  const percentOf = raw.match(/^(-?\d+(?:\.\d+)?)\s*%\s*(?:di|del|della)\s*(-?\d+(?:\.\d+)?)$/);
  if (percentOf) {
    const result = Number(percentOf[1]) / 100 * Number(percentOf[2]);
    return "🧠 " + percentOf[1] + "% di " + percentOf[2] + " = " + formatMath(result) + ".";
  }
  const plusMinus = raw.match(/^(-?\d+(?:\.\d+)?)\s*\+\-\s*(\d+(?:\.\d+)?)$/);
  if (plusMinus) {
    const a = Number(plusMinus[1]), b = Number(plusMinus[2]);
    return "🧠 " + formatMath(a) + " ± " + formatMath(b) + " = " + formatMath(a + b) + " oppure " + formatMath(a - b) + ".";
  }
  const isEquation = raw.includes("=") && raw.includes("x");
  const comparison = isEquation ? null : raw.match(/^(.+?)\s*(><|~~|>=|<=|>|<|==|=)\s*(.+)$/);
  if (comparison) {
    const left = evaluateMath(comparison[1]), right = evaluateMath(comparison[3]);
    if (left === null || right === null || left.a !== 0 || right.a !== 0) return "Non riesco a confrontare questi due valori: controlla l'espressione.";
    const a = left.b, b = right.b, op = comparison[2];
    if (op === "~~") {
      return Math.abs(a - b) <= 0.9
        ? "✅ Vero! " + formatMath(a) + " è simile a " + formatMath(b) + "."
        : "❌ Falso: " + formatMath(a) + " non è simile a " + formatMath(b) + " (differenza oltre 0,9).";
    }
    if (op === "==" || op === "=") {
      return Math.abs(a - b) < 1e-10
        ? "✅ Sì! " + formatMath(a) + " è identico a " + formatMath(b) + "."
        : "❌ No: " + formatMath(a) + " non è identico a " + formatMath(b) + ".";
    }
    if (op === "><") {
      const relation = a > b ? "maggiore di" : a < b ? "minore di" : "uguale a";
      return "🧠 " + formatMath(a) + " è " + relation + " " + formatMath(b) + ".";
    }
    const ok = op === ">" ? a > b : op === "<" ? a < b : op === ">=" ? a >= b : a <= b;
    return (ok ? "✅ Vero" : "❌ Falso") + ": " + formatMath(a) + " " + op + " " + formatMath(b) + ".";
  }
  if (isEquation) {
    const sides = raw.split("=");
    if (sides.length !== 2) return "Per ora posso risolvere un'equazione alla volta.";
    const left = evaluateMath(sides[0]), right = evaluateMath(sides[1]);
    if (!left || !right) return "Non riesco a leggere questa equazione. Controlla i simboli.";
    const coefficient = left.a - right.a, constant = right.b - left.b;
    if (Math.abs(coefficient) < 1e-10) {
      return Math.abs(constant) < 1e-10
        ? "🧠 L'equazione è indeterminata: è vera per ogni valore di x."
        : "🧠 L'equazione è impossibile: non esiste un valore di x che la soddisfi.";
    }
    return "🧠 Risolviamo: " + raw + "\n" + formatMath(coefficient) + "x = " + formatMath(constant) + "\nx = " + formatMath(constant / coefficient) + ".";
  }
  const result = evaluateMath(raw);
  if (!result || Math.abs(result.a) > 1e-10) return null;
  return "🧠 Il risultato è " + formatMath(result.b) + ".";
}

function formatMath(value) {
  if (Math.abs(value) < 1e-10) value = 0;
  return Number(value.toFixed(10)).toString();
}

function evaluateMath(expression) {
  let input = String(expression).replace(/\s+/g, "").replace(/,/g, ".");
  if (!input) return null;
  input = input.replace(/[\[\]{}]/g, ch => ch === "[" || ch === "{" ? "(" : ")");
  input = input.replace(/×/g, "*").replace(/÷/g, "/").replace(/:/g, "/");
  input = input.replace(/(\d)x(\d)/g, "$1*$2").replace(/(\d)x(?![a-z])/g, "$1*x");
  const tokens = input.match(/log\d*|ln|\d+(?:\.\d+)?|x|e|[()+\-*/^%!$]/g);
  if (!tokens || tokens.join("") !== input) return null;
  let index = 0;
  const constant = n => ({ a: 0, b: n });
  const add = (u, v) => ({ a: u.a + v.a, b: u.b + v.b });
  const subtract = (u, v) => ({ a: u.a - v.a, b: u.b - v.b });
  const multiply = (u, v) => {
    if (u.a && v.a) throw new Error("non lineare");
    return { a: u.a * v.b + v.a * u.b, b: u.b * v.b };
  };
  const divide = (u, v) => {
    if (Math.abs(v.a) > 1e-10 || Math.abs(v.b) < 1e-10) throw new Error("divisione");
    return { a: u.a / v.b, b: u.b / v.b };
  };
  function primary() {
    const token = tokens[index++];
    if (token === "+") return primary();
    if (token === "-") {
      const value = primary();
      return { a: -value.a, b: -value.b };
    }
    if (token === "(") {
      const value = sum();
      if (tokens[index++] !== ")") throw new Error("parentesi");
      return value;
    }
    if (token === "x") return { a: 1, b: 0 };
    if (token === "e") return constant(Math.E);
    if (token === "log" || token === "ln" || (token && /^log\d+$/.test(token))) {
      if (tokens[index++] !== "(") throw new Error("parentesi logaritmo");
      const argument = sum();
      if (tokens[index++] !== ")" || argument.a !== 0 || argument.b <= 0) throw new Error("argomento logaritmo");
      const base = token === "ln" ? Math.E : token === "log" ? 10 : Number(token.slice(3));
      if (!Number.isFinite(base) || base <= 0 || base === 1) throw new Error("base logaritmo");
      return constant(Math.log(argument.b) / Math.log(base));
    }
    if (token && /^\d/.test(token)) return constant(Number(token));
    throw new Error("termine");
  }
  function power() {
    let value = primary();
    if (tokens[index] === "^") {
      index++;
      const exponent = primary();
      if (value.a || exponent.a || !Number.isInteger(exponent.b) || exponent.b < 0 || exponent.b > 12) throw new Error("potenza");
      value = constant(Math.pow(value.b, exponent.b));
    }
    while (tokens[index] === "%" || tokens[index] === "!" || tokens[index] === "$") {
      const op = tokens[index++];
      if (op === "%") {
        value = { a: value.a / 100, b: value.b / 100 };
      } else {
        if (value.a !== 0 || !Number.isInteger(value.b) || value.b < 0) throw new Error("operatore");
        if (op === "!") {
          if (value.b > 170) throw new Error("fattoriale troppo grande");
          let result = 1;
          for (let n = 2; n <= value.b; n++) result *= n;
          value = constant(result);
        } else {
          if (value.b > 10) throw new Error("superfattoriale troppo grande");
          let result = 1, factorial = 1;
          for (let n = 1; n <= value.b; n++) {
            factorial *= n;
            result *= factorial;
          }
          value = constant(result);
        }
      }
    }
    return value;
  }
  function product() {
    let value = power();
    while (tokens[index] === "*" || tokens[index] === "/") {
      const op = tokens[index++], next = power();
      value = op === "*" ? multiply(value, next) : divide(value, next);
    }
    return value;
  }
  function sum() {
    let value = product();
    while (tokens[index] === "+" || tokens[index] === "-") {
      const op = tokens[index++], next = product();
      value = op === "+" ? add(value, next) : subtract(value, next);
    }
    return value;
  }
  try {
    const value = sum();
    return index === tokens.length && Number.isFinite(value.a) && Number.isFinite(value.b) ? value : null;
  } catch (error) { return null; }
}

// SCHALKE CAMBI VALUTA — riconosce simboli e codici e usa tassi aggiornati.
const CURRENCY_SYMBOLS = {
  "€": "EUR", "$": "USD", "£": "GBP", "¥": "JPY",
  "₹": "INR", "₩": "KRW", "CHF": "CHF"
};

function currencyCode(value) {
  if (!value) return null;
  const key = value.trim().toUpperCase();
  return CURRENCY_SYMBOLS[value.trim()] || ( /^[A-Z]{3}$/.test(key) ? key : null );
}

function parseCurrencyRequest(text) {
  const match = String(text).trim().match(
    /^(?:(€|\$|£|¥|₹|₩|CHF|[A-Za-z]{3})\s*)?(\d+(?:[.,]\d+)?)\s*(€|\$|£|¥|₹|₩|CHF|[A-Za-z]{3})?\s+(?:in|to|->)\s*(€|\$|£|¥|₹|₩|CHF|[A-Za-z]{3})$/i
  );
  if (!match) return null;
  const from = currencyCode(match[3] || match[1]);
  const to = currencyCode(match[4]);
  const amount = Number(match[2].replace(",", "."));
  if (!from || !to || !Number.isFinite(amount) || amount < 0 || from === to) return null;
  return { amount, from, to };
}

async function convertCurrencyRequest(text) {
  const request = parseCurrencyRequest(text);
  if (!request) return null;
  const { amount, from, to } = request;
  try {
    const response = await fetch(
      "https://api.frankfurter.dev/v1/latest?from=" + encodeURIComponent(from) + "&to=" + encodeURIComponent(to)
    );
    if (!response.ok) throw new Error("Tasso non disponibile");
    const data = await response.json();
    const rate = data.rates && data.rates[to];
    if (!Number.isFinite(rate)) throw new Error("Valuta non supportata");
    const result = amount * rate;
    const formatted = new Intl.NumberFormat("it-IT", {
      style: "currency", currency: to, maximumFractionDigits: 2
    }).format(result);
    const inputFormatted = new Intl.NumberFormat("it-IT", {
      maximumFractionDigits: 2
    }).format(amount);
    return "💱 " + inputFormatted + " " + from + " = " + formatted +
      " (tasso " + data.date + ": 1 " + from + " = " +
      new Intl.NumberFormat("it-IT", { maximumFractionDigits: 6 }).format(rate) +
      " " + to + ").";
  } catch (error) {
    return "Non riesco a recuperare il tasso di cambio in questo momento. Riprova tra poco.";
  }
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
if (/^(?:resetta|azzera|cancella) chat\b/.test(q)) {
  localStorage.removeItem("schalke_chat_history");
  messages.innerHTML = "";
  addMessage("SCHALKE: Chat azzerata! 💜", "bot");
  return "";
}
  
  // Matematica: usa il testo originale per mantenere simboli e spazi.
  const math = calculate(text);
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

  if (window.SchalkePirateEgg && window.SchalkePirateEgg.matches(text)) {
    setTimeout(() => window.SchalkePirateEgg.open(), 120);
    return;
  }

  const currencyRequest = parseCurrencyRequest(text);
  if (currencyRequest) {
    addMessage("SCHALKE: Sto controllando il tasso di cambio…", "bot", false);
    convertCurrencyRequest(text).then(reply => {
      const pending = messages.querySelector("p.bot:last-child");
      if (pending && pending.textContent.includes("Sto controllando")) pending.remove();
      addMessage("SCHALKE: " + reply, "bot");
    });
    return;
  }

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
  if (!liveButton || !stopButton || !liveStatus) return;

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let liveActive = false;
  let speaking = false;
  let recognitionRunning = false;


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
    const currencyRequest = parseCurrencyRequest(text);
    if (currencyRequest) {
      convertCurrencyRequest(text).then(reply => {
        if (!liveActive) return;
        addMessage("SCHALKE: " + reply, "bot");
        speak(voiceLineFor(text, reply));
      });
      return;
    }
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

const API_URL = "http://localhost:8080/darija-backend/api/translate";

const loginView = document.getElementById("loginView");
const translatorView = document.getElementById("translatorView");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const loginBtn = document.getElementById("loginBtn");
const loginError = document.getElementById("loginError");
const logoutBtn = document.getElementById("logoutBtn");
const userBadge = document.getElementById("userBadge");

const sourceText = document.getElementById("sourceText");
const translateBtn = document.getElementById("translateBtn");
const voiceBtn = document.getElementById("voiceBtn");
const speakBtn = document.getElementById("speakBtn");
const copyBtn = document.getElementById("copyBtn");
const darijaOutput = document.getElementById("darijaOutput");
const appError = document.getElementById("appError");

let authHeader = null;
let lastAutoFilledText = "";

function showLoginView() {
  authHeader = null;
  translatorView.classList.add("hidden");
  loginView.classList.remove("hidden");
  loginError.classList.add("hidden");
  passwordInput.value = "";
}

function showTranslatorView(username) {
  loginView.classList.add("hidden");
  translatorView.classList.remove("hidden");
  appError.classList.add("hidden");
  userBadge.textContent = username || "admin";
}

// Initialize authentication state on open
chrome.storage.local.get(["authHeader", "username", "selectedText"], (data) => {
  if (data.authHeader) {
    authHeader = data.authHeader;
    showTranslatorView(data.username);
    if (data.selectedText) {
      sourceText.value = data.selectedText;
      chrome.storage.local.remove("selectedText");
    }
  } else {
    showLoginView();
  }
});

// Listen to right-click context menu selection from background.js
chrome.storage.onChanged.addListener((changes) => {
  if (changes.selectedText && changes.selectedText.newValue && authHeader) {
    sourceText.value = changes.selectedText.newValue;
    chrome.storage.local.remove("selectedText");
    translateText(sourceText.value);
  }
});

// Verify credentials against Jakarta EE backend
loginBtn.addEventListener("click", async () => {
  const user = usernameInput.value.trim();
  const pass = passwordInput.value;

  if (!user || !pass) {
    loginError.textContent = "Please enter both username and password.";
    loginError.classList.remove("hidden");
    return;
  }

  loginBtn.disabled = true;
  loginBtn.textContent = "Authenticating...";
  loginError.classList.add("hidden");

  const candidateHeader = "Basic " + btoa(`${user}:${pass}`);

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Authorization": candidateHeader,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ text: "Hello" })
    });

    if (res.status === 401) {
      loginError.textContent = "401 Unauthorized: Invalid username or password.";
      loginError.classList.remove("hidden");
      return;
    }

    if (!res.ok) {
      throw new Error(`Server error (${res.status})`);
    }

    authHeader = candidateHeader;
    await chrome.storage.local.set({ authHeader, username: user });
    showTranslatorView(user);
  } catch (err) {
    loginError.textContent = "Connection error: " + err.message;
    loginError.classList.remove("hidden");
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = "Sign In";
  }
});

// Logout
logoutBtn.addEventListener("click", async () => {
  await chrome.storage.local.remove(["authHeader", "username"]);
  sourceText.value = "";
  darijaOutput.innerHTML = '<span class="output-placeholder">Translation output will appear here...</span>';
  showLoginView();
});

// Translate action
async function translateText(text) {
  const cleanText = text.trim();
  if (!cleanText || !authHeader) return;

  translateBtn.disabled = true;
  translateBtn.textContent = "Translating...";
  appError.classList.add("hidden");

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Authorization": authHeader,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ text: cleanText })
    });

    if (res.status === 401) {
      await chrome.storage.local.remove(["authHeader", "username"]);
      showLoginView();
      loginError.textContent = "401 Unauthorized: Session expired. Please sign in again.";
      loginError.classList.remove("hidden");
      return;
    }

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Translation failed");
    }

    darijaOutput.textContent = data.darijaText || "";
  } catch (err) {
    appError.textContent = "Error: " + err.message;
    appError.classList.remove("hidden");
  } finally {
    translateBtn.disabled = false;
    translateBtn.textContent = "Translate to Darija";
  }
}

translateBtn.addEventListener("click", () => translateText(sourceText.value));

// Auto-fill selected text from active webpage (only after login)
setInterval(async () => {
  if (!authHeader || translatorView.classList.contains("hidden")) return;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id || !tab.url || !/^https?:\/\//i.test(tab.url)) return;

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => window.getSelection().toString().trim()
    });

    const selected = results?.[0]?.result || "";
    if (!selected) {
      lastAutoFilledText = "";
      return;
    }

    if (selected !== lastAutoFilledText) {
      lastAutoFilledText = selected;
      sourceText.value = selected;
    }
  } catch (e) {
    // Ignore restricted browser internal pages
  }
}, 500);

// Voice Input (Speech-to-Text)
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = false;

  voiceBtn.addEventListener("click", () => {
    voiceBtn.textContent = "🎙️ Listening...";
    recognition.start();
  });

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    sourceText.value = transcript;
    translateText(transcript);
  };

  recognition.onend = () => {
    voiceBtn.textContent = "🎙️ Speak";
  };

  recognition.onerror = () => {
    voiceBtn.textContent = "🎙️ Speak";
  };
}

// Read Aloud (Text-to-Speech)
speakBtn.addEventListener("click", () => {
  const text = darijaOutput.textContent.trim();
  if (!text || darijaOutput.querySelector(".output-placeholder")) return;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ar-MA";
  window.speechSynthesis.speak(utterance);
});

// Copy Output
copyBtn.addEventListener("click", () => {
  const text = darijaOutput.textContent.trim();
  if (!text || darijaOutput.querySelector(".output-placeholder")) return;

  navigator.clipboard.writeText(text);
  copyBtn.textContent = "✅ Copied";
  setTimeout(() => {
    copyBtn.textContent = "📋 Copy";
  }, 1500);
});
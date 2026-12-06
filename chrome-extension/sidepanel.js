const API_URL = "http://localhost:8080/darija-backend/api/translate";

const loginSection = document.getElementById("loginSection");
const translatorSection = document.getElementById("translatorSection");
const logoutBtn = document.getElementById("logoutBtn");
const errorBox = document.getElementById("errorBox");

const usernameInput = document.getElementById("usernameInput");
const passwordInput = document.getElementById("passwordInput");
const loginBtn = document.getElementById("loginBtn");

const textInput = document.getElementById("textInput");
const statusNote = document.getElementById("statusNote");
const voiceBtn = document.getElementById("voiceBtn");
const translateBtn = document.getElementById("translateBtn");
const resultBox = document.getElementById("resultBox");
const darijaOutput = document.getElementById("darijaOutput");
const readAloudBtn = document.getElementById("readAloudBtn");

let currentAuth = null;
let recognition = null;
let isRecording = false;

function encodeBasicAuth(username, password) {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `Basic ${btoa(binary)}`;
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function clearError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

function setStatus(message) {
  if (!message) {
    statusNote.textContent = "";
    statusNote.classList.add("hidden");
    return;
  }
  statusNote.textContent = message;
  statusNote.classList.remove("hidden");
}

function setAuthenticatedUI(username, password) {
  currentAuth = { username, password };
  loginSection.classList.add("hidden");
  translatorSection.classList.remove("hidden");
  logoutBtn.classList.remove("hidden");
  logoutBtn.textContent = `Logout (${username})`;
  clearError();
}

function setUnauthenticatedUI() {
  currentAuth = null;
  translatorSection.classList.add("hidden");
  logoutBtn.classList.add("hidden");
  resultBox.classList.add("hidden");
  loginSection.classList.remove("hidden");
}

async function handleLogin() {
  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();

  if (!username || !password) {
    showError("Please enter both username and password.");
    return;
  }

  loginBtn.disabled = true;
  clearError();

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=UTF-8",
        "Authorization": encodeBasicAuth(username, password)
      },
      body: JSON.stringify({ text: "" })
    });

    if (response.status === 401) {
      showError("401 Unauthorized: Invalid username or password.");
      return;
    }

    if (response.status === 400 || response.ok) {
      await chrome.storage.local.set({ authUser: username, authPass: password });
      setAuthenticatedUI(username, password);
      if (textInput.value.trim()) {
        translateText(false);
      }
    } else {
      showError(`Server error (HTTP ${response.status}).`);
    }
  } catch (err) {
    showError("Connection error: Make sure WildFly is running on localhost:8080.");
  } finally {
    loginBtn.disabled = false;
  }
}

async function handleLogout() {
  await chrome.storage.local.remove(["authUser", "authPass"]);
  usernameInput.value = "";
  passwordInput.value = "";
  darijaOutput.textContent = "";
  clearError();
  setStatus("");
  setUnauthenticatedUI();
}

function handleVoiceToVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    showError("Speech recognition is not supported in this browser.");
    return;
  }

  if (isRecording && recognition) {
    recognition.stop();
    return;
  }

  clearError();
  textInput.value = "";
  let capturedSpeech = false;

  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onstart = () => {
    isRecording = true;
    voiceBtn.textContent = "Stop";
    voiceBtn.classList.add("recording");
    setStatus("Listening... Speak now.");
  };

  recognition.onresult = (event) => {
    let transcript = "";
    for (let i = 0; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    textInput.value = transcript.trim();
    if (textInput.value) {
      capturedSpeech = true;
    }
  };

  recognition.onerror = (event) => {
    isRecording = false;
    voiceBtn.textContent = "Voice-to-Voice";
    voiceBtn.classList.remove("recording");
    setStatus("");

    if (event.error === "not-allowed") {
      chrome.tabs.create({ url: chrome.runtime.getURL("sidepanel.html") });
    } else if (event.error === "network") {
      showError("Network error: Use Google Chrome or Edge (Brave blocks Web Speech API).");
    } else if (event.error !== "aborted") {
      showError(`Speech error: ${event.error}`);
    }
  };

  recognition.onend = () => {
    isRecording = false;
    voiceBtn.textContent = "Voice-to-Voice";
    voiceBtn.classList.remove("recording");
    setStatus("");

    if (capturedSpeech && textInput.value.trim()) {
      translateText(true);
    }
  };

  recognition.start();
}

async function translateText(autoSpeak = false) {
  if (!currentAuth) {
    setUnauthenticatedUI();
    return;
  }

  const text = textInput.value.trim();
  if (!text) {
    showError("Please enter, select, or speak text to translate.");
    return;
  }

  translateBtn.disabled = true;
  clearError();

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=UTF-8",
        "Authorization": encodeBasicAuth(currentAuth.username, currentAuth.password)
      },
      body: JSON.stringify({ text: text })
    });

    if (response.status === 401) {
      await handleLogout();
      showError("401 Unauthorized: Invalid username or password.");
      return;
    }

    const data = await response.json();
    if (response.ok && data.darijaText) {
      darijaOutput.textContent = data.darijaText;
      resultBox.classList.remove("hidden");
      if (autoSpeak) {
        handleReadAloud();
      }
    } else {
      showError(data.error || `Server error (HTTP ${response.status}).`);
    }
  } catch (err) {
    showError("Connection error: Make sure WildFly is running on localhost:8080.");
  } finally {
    translateBtn.disabled = false;
  }
}

function handleReadAloud() {
  const text = darijaOutput.textContent.trim();
  if (!text) return;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const arabicVoice = voices.find((v) => v.lang.startsWith("ar"));

  if (arabicVoice) {
    utterance.voice = arabicVoice;
    utterance.lang = arabicVoice.lang;
  } else {
    utterance.lang = "ar-SA";
  }

  window.speechSynthesis.speak(utterance);
}

loginBtn.addEventListener("click", handleLogin);
logoutBtn.addEventListener("click", handleLogout);
voiceBtn.addEventListener("click", handleVoiceToVoice);
translateBtn.addEventListener("click", () => translateText(false));
readAloudBtn.addEventListener("click", handleReadAloud);

window.speechSynthesis.getVoices();

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.pendingTimestamp) {
    chrome.storage.local.get(["pendingText"], (data) => {
      if (data.pendingText) {
        textInput.value = data.pendingText;
        chrome.storage.local.remove("pendingText");
        if (currentAuth) {
          translateText(false);
        }
      }
    });
  }
});

document.addEventListener("DOMContentLoaded", () => {
  chrome.storage.local.get(["authUser", "authPass", "pendingText"], (data) => {
    if (data.pendingText) {
      textInput.value = data.pendingText;
      chrome.storage.local.remove("pendingText");
    }

    if (data.authUser && data.authPass) {
      setAuthenticatedUI(data.authUser, data.authPass);
      if (textInput.value.trim()) {
        translateText(false);
      }
    } else {
      setUnauthenticatedUI();
    }
  });
});
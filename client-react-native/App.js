import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from "react-native";

// Replace with your PC's local Wi-Fi IPv4 address (run 'ipconfig' in Windows terminal)
const API_URL = "http://192.168.1.108:8080/darija-backend/api/translate";

function encodeBase64(str) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
  const utf8Str = unescape(encodeURIComponent(str));
  let output = "";
  for (let i = 0; i < utf8Str.length; i += 3) {
    const b1 = utf8Str.charCodeAt(i);
    const b2 = i + 1 < utf8Str.length ? utf8Str.charCodeAt(i + 1) : 0;
    const b3 = i + 2 < utf8Str.length ? utf8Str.charCodeAt(i + 2) : 0;
    const enc1 = b1 >> 2;
    const enc2 = ((b1 & 3) << 4) | (b2 >> 4);
    const enc3 = ((b2 & 15) << 2) | (b3 >> 6);
    const enc4 = b3 & 63;
    output +=
      chars.charAt(enc1) +
      chars.charAt(enc2) +
      (i + 1 < utf8Str.length ? chars.charAt(enc3) : "=") +
      (i + 2 < utf8Str.length ? chars.charAt(enc4) : "=");
  }
  return output;
}

async function fetchWithTimeout(url, options, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export default function App() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [text, setText] = useState("");
  const [darijaText, setDarijaText] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError("Please enter both username and password.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const token = encodeBase64(`${username.trim()}:${password.trim()}`);
      const response = await fetchWithTimeout(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
          Authorization: `Basic ${token}`,
        },
        body: JSON.stringify({ text: "" }),
      });

      if (response.status === 401) {
        setError("401 Unauthorized: Invalid username or password.");
        return;
      }

      if (response.status === 400 || response.ok) {
        setIsLoggedIn(true);
      } else {
        setError(`Server error (HTTP ${response.status})`);
      }
    } catch (err) {
      if (err.name === "AbortError") {
        setError("Request timed out: Check Windows Firewall (port 8080) and PC IP.");
      } else {
        setError("Connection error: Make sure WildFly is running on 0.0.0.0:8080.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUsername("");
    setPassword("");
    setText("");
    setDarijaText("");
    setError("");
  };

  const handleTranslate = async () => {
    if (!text.trim()) {
      setError("Please enter text to translate.");
      return;
    }

    setLoading(true);
    setError("");
    setDarijaText("");

    try {
      const token = encodeBase64(`${username.trim()}:${password.trim()}`);
      const response = await fetchWithTimeout(
        API_URL,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json; charset=UTF-8",
            Authorization: `Basic ${token}`,
          },
          body: JSON.stringify({
            text: text.trim(),
          }),
        },
        20000
      );

      if (response.status === 401) {
        setIsLoggedIn(false);
        setError("401 Unauthorized: Session credentials invalid.");
        return;
      }

      const data = await response.json();
      if (response.ok && data.darijaText) {
        setDarijaText(data.darijaText);
      } else {
        setError(data.error || `Server error (HTTP ${response.status})`);
      }
    } catch (err) {
      if (err.name === "AbortError") {
        setError("Translation timed out: Check your network or Gemini API connection.");
      } else {
        setError("Connection error: Check that WildFly is running and your PC IP is correct.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>To-Darija Translator</Text>
          {isLoggedIn && (
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Text style={styles.logoutText}>Logout ({username})</Text>
            </TouchableOpacity>
          )}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {!isLoggedIn ? (
          <View style={styles.card}>
            <Text style={styles.label}>Username:</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              placeholder="Enter username"
              autoCapitalize="none"
            />

            <Text style={styles.label}>Password:</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password"
              secureTextEntry
            />

            <TouchableOpacity
              style={styles.button}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Login</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.label}>Text:</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={text}
              onChangeText={setText}
              placeholder="Write text to translate..."
              multiline
              numberOfLines={4}
            />

            <TouchableOpacity
              style={styles.button}
              onPress={handleTranslate}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Translate to Darija</Text>
              )}
            </TouchableOpacity>

            {darijaText ? (
              <View style={styles.resultBox}>
                <Text style={styles.resultLabel}>Darija Translation:</Text>
                <Text style={styles.darija}>{darijaText}</Text>
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  container: { padding: 20, paddingTop: 60 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: { fontSize: 20, fontWeight: "bold", color: "#111" },
  logoutBtn: {
    backgroundColor: "#eee",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  logoutText: { fontSize: 13, color: "#333" },
  card: { gap: 10 },
  label: { fontSize: 14, fontWeight: "600", color: "#333", marginTop: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
    padding: 10,
    fontSize: 15,
  },
  textArea: { height: 100, textAlignVertical: "top" },
  button: {
    backgroundColor: "#1a73e8",
    padding: 12,
    borderRadius: 6,
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: { color: "#fff", fontWeight: "bold", fontSize: 15 },
  error: { color: "#b00020", marginBottom: 10, fontSize: 14 },
  resultBox: {
    marginTop: 18,
    padding: 14,
    backgroundColor: "#f4f6f8",
    borderRadius: 6,
  },
  resultLabel: { fontSize: 13, fontWeight: "600", color: "#555", marginBottom: 6 },
  darija: {
    fontSize: 20,
    color: "#111",
    writingDirection: "rtl",
    textAlign: "right",
  },
});
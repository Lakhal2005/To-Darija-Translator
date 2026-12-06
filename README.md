# To-Darija Translator — Heterogeneous Interoperable System

A distributed, multi-client translation system built around a central **Jakarta EE (JAX-RS)** RESTful backend deployed on **WildFly**. The platform translates text from any detected language into natural **Moroccan Arabic (Darija)** using the **Google Gemini REST API**, demonstrating cross-platform interoperability across four heterogeneous clients: a **Chrome Extension (Manifest V3)**, a **PHP Web Application**, a **Python CLI Client**, and a **React Native Mobile App**.

---

## 🏗️ System Architecture & Deliverables

### Repository Structure

```text
To-Darija-Translator/
├── backend-jakartaee/          # Central Jakarta EE 10 / JAX-RS REST API (WildFly)
│   └── src/main/java/com/darijatranslator/
│       ├── config/             # JaxRsApplication (/api) & CorsFilter
│       ├── security/           # BasicAuthFilter & CustomIdentityStore
│       ├── resource/           # TranslatorResource (POST /api/translate)
│       ├── service/            # GeminiService (Google Gemini API integration)
│       └── dto/                # TranslateRequest & TranslateResponse DTOs
├── chrome-extension/           # Manifest V3 Extension (Side Panel, Context Menu, TTS & Voice)
├── client-php/                 # PHP Web Client using cURL & PHP Sessions
├── client-python/              # Python CLI Client using requests
├── client-react-native/        # Cross-platform Mobile App using React Native (Expo Go)
├── docs/                       # UML Diagrams (Class, Deployment, Sequence, Use Case)
├── .gitignore
└── README.md
```

### Technical Architecture (UML)

* **Deployment Diagram:** Illustrates the distributed nodes — Windows Workstation (Chrome Extension, PHP Server, Python Runtime) and Mobile Device (Expo Go) communicating over `HTTP/JSON` with HTTP Basic Auth to the central WildFly server (`0.0.0.0:8080`), which communicates over `HTTPS/JSON` with Google Cloud's Gemini API.
* **Class Diagram:** Details the 5-package modular backend design (`config`, `security`, `resource`, `service`, `dto`) using Jakarta CDI (`@Inject`) and JAX-RS filters.
* **Sequence & Use Case Diagrams:** Model authentication enforcement (`401 Unauthorized` vs `200 OK`) and user interactions (typed text, webpage selection, voice input, and Read Aloud output).

| Class Diagram | Deployment Diagram |
| :---: | :---: |
| ![Class Diagram](docs/classDiagram.drawio.png) | ![Deployment Diagram](docs/deployment-diagram.drawio.png) |

| Sequence Diagram | Use Case Diagram |
| :---: | :---: |
| ![Sequence Diagram](docs/sequence-diagram.drawio.png) | ![Use Case Diagram](docs/Use-case-diagram.drawio.png) |

---

## 🔐 Security & REST API Specification

* **Authentication:** HTTP Basic Authentication enforced globally by `BasicAuthFilter` and `CustomIdentityStore` (Jakarta Security).
  * **Username:** `admin`
  * **Password:** `darija2026`
  * Returns a clean JSON `401 Unauthorized` response without triggering native browser sign-in popups.
* **Endpoint:** `POST http://localhost:8080/darija-backend/api/translate`
* **Headers:**
  * `Authorization: Basic YWRtaW46ZGFyaWphMjAyNg==`
  * `Content-Type: application/json; charset=UTF-8`

**Request Body:**
```json
{
  "text": "Hello, how are you doing today?"
}
```

**Response Body (`200 OK`):**
```json
{
  "originalText": "Hello, how are you doing today?",
  "darijaText": "أهلاً، كيف داير اليوم؟"
}
```

### Quick API Verification (`cURL`)

* **Unauthorized Request (`401`):**
  ```bash
  curl -i -X POST http://localhost:8080/darija-backend/api/translate \
    -u admin:wrongpass \
    -H "Content-Type: application/json" \
    -d '{"text": "Hello, how are you?"}'
  ```

* **Authorized Request (`200`):**
  ```bash
  curl -i -X POST http://localhost:8080/darija-backend/api/translate \
    -u admin:darija2026 \
    -H "Content-Type: application/json" \
    -d '{"text": "Hello, how are you?"}'
  ```

---

## 🚀 Installation & Setup Guide

### 1. Central Backend (`backend-jakartaee`)

* **Prerequisites:** JDK 17+, Apache Maven, WildFly 27+ (Jakarta EE 10), and a Google AI Studio API Key.
* **Configuration:**
  1. Set the environment variable `GEMINI_API_KEY` in your WildFly run configuration (or OS environment).
  2. Start WildFly bound to all network interfaces (`0.0.0.0:8080`) so both local and mobile LAN clients can connect:
     ```bash
     standalone.bat -b 0.0.0.0
     ```
  3. Build and deploy `darija-backend.war`:
     ```bash
     cd backend-jakartaee
     mvn clean package
     ```
     Deploy `target/darija-backend.war` to WildFly (`http://localhost:8080/darija-backend`).

---

### 2. Chrome Extension (`chrome-extension`)

* **Features:** Side Panel UI, right-click Context Menu translation on selected webpage text, Voice-to-Voice input, and Read Aloud (Text-to-Speech).
* **Setup:**
  1. Open `chrome://extensions/` (or `brave://extensions/`).
  2. Enable **Developer mode** (top right).
  3. Click **Load unpacked** and select the `chrome-extension/` folder.
  4. Click the extension icon to open the **Side Panel**, log in with `admin` / `darija2026`, and translate typed text, selected webpage text, or voice input.

---

### 3. PHP Web Client (`client-php`)

* **Prerequisites:** PHP 8.0+ with the `curl` extension enabled.
* **Setup:**
  ```bash
  cd client-php
  php -S 127.0.0.1:8000
  ```
  Open **`http://127.0.0.1:8000`** in your browser and log in with `admin` / `darija2026`.

---

### 4. Python CLI Client (`client-python`)

* **Prerequisites:** Python 3.8+ and the `requests` library.
* **Setup:**
  ```bash
  cd client-python
  pip install requests
  python app.py
  ```
  Enter `admin` and `darija2026` when prompted, then type any sentence to translate.

---

### 5. React Native Mobile App (`client-react-native`)

* **Prerequisites:** Node.js, Expo Go installed on iOS/Android, and both PC and phone connected to the same Wi-Fi network.
* **Setup:**
  1. Find your PC's local IPv4 address (`ipconfig` on Windows / `ifconfig` on Linux/macOS).
  2. Update `API_URL` in `client-react-native/App.js` to `http://<YOUR_PC_IP>:8080/darija-backend/api/translate`.
  3. Start Expo:
     ```bash
     cd client-react-native
     npm install
     npx expo start
     ```
  4. Scan the QR code using **Expo Go** and log in with `admin` / `darija2026`.
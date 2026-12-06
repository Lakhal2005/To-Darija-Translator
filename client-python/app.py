import sys
import requests

sys.stdout.reconfigure(encoding="utf-8")

API_URL = "http://localhost:8080/darija-backend/api/translate"


def ask_credentials() -> tuple[str, str]:
    print("\n--- Authentication Required ---")
    username = input("Username: ").strip()
    password = input("Password: ").strip()
    return username, password


def translate_text(text: str, auth: tuple[str, str], source_lang: str = "auto") -> str:
    payload = {"text": text, "sourceLang": source_lang}
    response = requests.post(API_URL, json=payload, auth=auth, timeout=30)

    if response.status_code == 200:
        return response.json().get("darijaText", "")
    if response.status_code == 401:
        raise PermissionError("401 Unauthorized: Username or Password are not correct.")
    raise RuntimeError(f"HTTP {response.status_code}: {response.text}")


if __name__ == "__main__":
    print("=== To-Darija Translator (Python Client) ===")
    auth = ask_credentials()

    while True:
        user_text = input("\nEnter text to translate (or 'exit'): ").strip()
        if user_text.lower() == "exit":
            break
        if not user_text:
            continue
        try:
            darija = translate_text(user_text, auth)
            print(f"Darija: {darija}")
        except PermissionError as auth_err:
            print(f"Error: {auth_err}")
            auth = ask_credentials()
        except Exception as err:
            print(f"Error: {err}")
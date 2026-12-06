<?php
session_start();

$apiUrl = "http://localhost:8080/darija-backend/api/translate";
$darija = "";
$error = "";
$inputText = "";

if (isset($_GET["logout"])) {
    session_unset();
    session_destroy();
    header("Location: index.php");
    exit;
}

function callTranslateApi(string $url, string $username, string $password, string $text): array {
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_USERPWD, $username . ":" . $password);
    curl_setopt($ch, CURLOPT_HTTPHEADER, ["Content-Type: application/json; charset=UTF-8"]);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode(["text" => $text], JSON_UNESCAPED_UNICODE));
    curl_setopt($ch, CURLOPT_TIMEOUT, 20);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    return [
        "code" => $httpCode,
        "body" => $response,
        "error" => $curlErr
    ];
}

if ($_SERVER["REQUEST_METHOD"] === "POST" && ($_POST["action"] ?? "") === "login") {
    $user = trim($_POST["username"] ?? "");
    $pass = trim($_POST["password"] ?? "");

    if ($user === "" || $pass === "") {
        $error = "Please enter both username and password.";
    } else {
        $res = callTranslateApi($apiUrl, $user, $pass, "");
        if ($res["error"] !== "") {
            $error = "Connection error: Make sure WildFly is running on localhost:8080.";
        } elseif ($res["code"] === 401) {
            $error = "401 Unauthorized: Invalid username or password.";
        } elseif ($res["code"] === 400 || $res["code"] === 200) {
            $_SESSION["auth_user"] = $user;
            $_SESSION["auth_pass"] = $pass;
        } else {
            $error = "Server error (HTTP " . $res["code"] . ").";
        }
    }
}

$isLoggedIn = isset($_SESSION["auth_user"], $_SESSION["auth_pass"]);

if ($isLoggedIn && $_SERVER["REQUEST_METHOD"] === "POST" && ($_POST["action"] ?? "") === "translate") {
    $inputText = trim($_POST["text"] ?? "");

    if ($inputText === "") {
        $error = "Please enter text to translate.";
    } else {
        $res = callTranslateApi($apiUrl, $_SESSION["auth_user"], $_SESSION["auth_pass"], $inputText);
        if ($res["error"] !== "") {
            $error = "Connection error: Make sure WildFly is running on localhost:8080.";
        } elseif ($res["code"] === 401) {
            session_unset();
            $isLoggedIn = false;
            $error = "401 Unauthorized: Invalid username or password.";
        } else {
            $data = json_decode($res["body"], true);
            if ($res["code"] === 200 && isset($data["darijaText"])) {
                $darija = $data["darijaText"];
            } else {
                $error = $data["error"] ?? ("Server error (HTTP " . $res["code"] . ").");
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>To-Darija Translator (PHP)</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 560px;
            margin: 40px auto;
            padding: 0 16px;
            color: #111;
            background: #fff;
        }
        .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding-bottom: 12px;
            border-bottom: 1px solid #e5e7eb;
            margin-bottom: 16px;
        }
        h2 {
            font-size: 20px;
            margin: 0;
        }
        .logout-btn {
            padding: 6px 12px;
            font-size: 13px;
            background: #f3f4f6;
            color: #333;
            border: 1px solid #d1d5db;
            border-radius: 6px;
            text-decoration: none;
        }
        label {
            display: block;
            font-size: 13px;
            font-weight: bold;
            margin-top: 12px;
            margin-bottom: 6px;
            color: #374151;
        }
        input, textarea, button {
            width: 100%;
            padding: 10px;
            box-sizing: border-box;
            border: 1px solid #d1d5db;
            border-radius: 6px;
            font-size: 14px;
        }
        button.primary {
            margin-top: 14px;
            background: #1a73e8;
            color: #fff;
            border: none;
            font-weight: bold;
            cursor: pointer;
        }
        .error {
            color: #b91c1c;
            background: #fef2f2;
            border: 1px solid #fecaca;
            padding: 10px;
            border-radius: 6px;
            font-size: 13px;
            margin-bottom: 12px;
        }
        .result-box {
            margin-top: 20px;
            padding: 14px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
        }
        .darija {
            font-size: 20px;
            direction: rtl;
            text-align: right;
            margin: 10px 0 0 0;
            line-height: 1.6;
        }
    </style>
</head>
<body>
    <div class="header">
        <h2>To-Darija Translator (PHP)</h2>
        <?php if ($isLoggedIn): ?>
            <a class="logout-btn" href="?logout=1">Logout (<?= htmlspecialchars($_SESSION["auth_user"]) ?>)</a>
        <?php endif; ?>
    </div>

    <?php if ($error !== ""): ?>
        <div class="error"><?= htmlspecialchars($error) ?></div>
    <?php endif; ?>

    <?php if (!$isLoggedIn): ?>
        <form method="POST">
            <input type="hidden" name="action" value="login">

            <label for="username">Username:</label>
            <input id="username" type="text" name="username" placeholder="Enter username" required>

            <label for="password">Password:</label>
            <input id="password" type="password" name="password" placeholder="Enter password" required>

            <button class="primary" type="submit">Login</button>
        </form>
    <?php else: ?>
        <form method="POST">
            <input type="hidden" name="action" value="translate">

            <label for="text">Text:</label>
            <textarea id="text" name="text" rows="4" placeholder="Write text to translate..." required><?= htmlspecialchars($inputText) ?></textarea>

            <button class="primary" type="submit">Translate to Darija</button>
        </form>

        <?php if ($darija !== ""): ?>
            <div class="result-box">
                <strong>Darija Translation:</strong>
                <p class="darija"><?= htmlspecialchars($darija) ?></p>
            </div>
        <?php endif; ?>
    <?php endif; ?>
</body>
</html>
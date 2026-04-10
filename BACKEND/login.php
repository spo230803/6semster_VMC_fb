<?php
declare(strict_types=1);

// =========================
// CORS
// =========================
$allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173'
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: $origin");
    header("Access-Control-Allow-Credentials: true");
}

header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Max-Age: 86400");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// =========================
// SESSIONE
// =========================
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'domain' => '',
    'secure' => true,
    'httponly' => true,
    'samesite' => 'None'
]);

session_start();

// =========================
// DB
// =========================
$dbFile = __DIR__ . '/db_wmc_FB.sqlite';

try {
    $pdo = new PDO('sqlite:' . $dbFile);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo->exec("PRAGMA foreign_keys = ON");
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Errore di connessione al database",
        "error" => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

function sendJson(int $statusCode, array $data): void
{
    http_response_code($statusCode);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

function getJsonBody(): array
{
    $input = file_get_contents("php://input");
    if (!$input) {
        return [];
    }

    $data = json_decode($input, true);
    return is_array($data) ? $data : [];
}

$method = $_SERVER['REQUEST_METHOD'];

// =========================
// GET -> stato login
// =========================
if ($method === 'GET') {
    if (isset($_SESSION['user'])) {
        sendJson(200, [
            "success" => true,
            "logged" => true,
            "user" => $_SESSION['user']
        ]);
    }

    sendJson(200, [
        "success" => true,
        "logged" => false
    ]);
}

// =========================
// POST -> login con email
// =========================
if ($method === 'POST') {
    $body = getJsonBody();

    $email = isset($body['email']) ? trim((string)$body['email']) : '';
    $password = isset($body['password']) ? (string)$body['password'] : '';

    if ($email === '') {
        sendJson(400, [
            "success" => false,
            "message" => "E-mail obbligatoria"
        ]);
    }

    if ($password === '') {
        sendJson(400, [
            "success" => false,
            "message" => "Password obbligatoria"
        ]);
    }

    try {
        $sql = "
            SELECT id, username, email, img, password
            FROM users
            WHERE email = :email
            LIMIT 1
        ";

        $stmt = $pdo->prepare($sql);
        $stmt->bindValue(':email', $email, PDO::PARAM_STR);
        $stmt->execute();

        $user = $stmt->fetch();

        if (!$user) {
            sendJson(401, [
                "success" => false,
                "message" => "Credenziali non valide"
            ]);
        }

        // temporaneo: confronto semplice
        if ($password !== $user['password']) {
            sendJson(401, [
                "success" => false,
                "message" => "Credenziali non valide"
            ]);
        }

        session_regenerate_id(true);

        $_SESSION['user'] = [
            "id" => (int)$user['id'],
            "username" => $user['username'],
            "email" => $user['email'],
            "img" => $user['img']
        ];

        sendJson(200, [
            "success" => true,
            "message" => "Login effettuato con successo",
            "user" => $_SESSION['user']
        ]);

    } catch (PDOException $e) {
        sendJson(500, [
            "success" => false,
            "message" => "Errore durante il login",
            "error" => $e->getMessage()
        ]);
    }
}

sendJson(405, [
    "success" => false,
    "message" => "Metodo non supportato"
]);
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

header("Access-Control-Allow-Methods: GET, OPTIONS");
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

// =========================
// Solo GET
// =========================
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJson(405, [
        "success" => false,
        "message" => "Metodo non supportato"
    ]);
}

// =========================
// Verifica login
// =========================
if (!isset($_SESSION['user'])) {
    sendJson(401, [
        "success" => false,
        "message" => "Utente non autenticato"
    ]);
}

try {
    $sql = "
        SELECT id, username, email, img
        FROM users
        ORDER BY username ASC
    ";

    $stmt = $pdo->query($sql);
    $users = $stmt->fetchAll();

    sendJson(200, [
        "success" => true,
        "users" => $users
    ]);

} catch (PDOException $e) {
    sendJson(500, [
        "success" => false,
        "message" => "Errore durante il caricamento utenti",
        "error" => $e->getMessage()
    ]);
}
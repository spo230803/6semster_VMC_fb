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

header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Max-Age: 86400");
header("Content-Type: application/json; charset=UTF-8");

// Gestione preflight CORS
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// =========================
// CONFIG DB
// =========================
$dbFile = __DIR__ . '/db_wmc_FB.sqlite';

// =========================
// CONNESSIONE DB
// =========================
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

// =========================
// FUNZIONI
// =========================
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

// =========================
// REQUEST
// =========================
$method = $_SERVER['REQUEST_METHOD'];
$type   = isset($_GET['type']) ? trim((string)$_GET['type']) : 'posts';

// =====================================================
// COMMENTS API
// type=comments
// =====================================================
if ($type === 'comments') {

    // =========================
    // GET COMMENTS
    // ?type=comments
    // ?type=comments&fk_post=1
    // ?type=comments&fk_user=1
    // =========================
    if ($method === 'GET') {
        $fkPost = isset($_GET['fk_post']) ? (int)$_GET['fk_post'] : null;
        $fkUser = isset($_GET['fk_user']) ? (int)$_GET['fk_user'] : null;
        if($fkUser == "undefined"){
            sendJson(400, [
                    "success" => false,
                    "message" => "fk_post non valido (undefined)"
                ]);
        }

        try {
            if ($fkPost !== null && $fkPost <= 0) {
                sendJson(400, [
                    "success" => false,
                    "message" => "fk_post non valido"
                ]);
            }

            if ($fkUser !== null && $fkUser <= 0) {
                sendJson(400, [
                    "success" => false,
                    "message" => "fk_user non valido"
                ]);
            }

            $sql = "
                SELECT
                    c.id,
                    c.fk_user,
                    u.username,
                    u.img,
                    c.fk_post,
                    u.id as idUser,
                    c.text,
                    c.created_at
                FROM commeti c
                INNER JOIN users u ON u.id = c.fk_user
            ";

            $conditions = [];
            $params = [];

            if ($fkPost !== null) {
                $conditions[] = "c.fk_post = :fk_post";
                $params[':fk_post'] = [$fkPost, PDO::PARAM_INT];
            }

            if ($fkUser !== null) {
                $conditions[] = "c.fk_user = :fk_user";
                $params[':fk_user'] = [$fkUser, PDO::PARAM_INT];
            }

            if (!empty($conditions)) {
                $sql .= " WHERE " . implode(" AND ", $conditions);
            }

            $sql .= " ORDER BY datetime(c.created_at) ASC, c.id ASC";

            $stmt = $pdo->prepare($sql);

            foreach ($params as $key => [$value, $typeParam]) {
                $stmt->bindValue($key, $value, $typeParam);
            }

            $stmt->execute();
            $comments = $stmt->fetchAll();

            sendJson(200, [
                "success" => true,
                "filter" => [
                    "fk_post" => $fkPost,
                    "fk_user" => $fkUser
                ],
                "data" => $comments
            ]);
        } catch (PDOException $e) {
            sendJson(500, [
                "success" => false,
                "message" => "Errore durante il recupero dei commenti",
                "error" => $e->getMessage()
            ]);
        }
    }

    // =========================
    // POST COMMENT
    // Body JSON:
    // {
    //   "fk_user": 1,
    //   "fk_post": 1,
    //   "text": "Bel post!"
    // }
    // =========================
    if ($method === 'POST') {
        $body = getJsonBody();

        $fkUser = isset($body['fk_user']) ? (int)$body['fk_user'] : 0;
        $fkPost = isset($body['fk_post']) ? (int)$body['fk_post'] : 0;
        $text   = isset($body['text']) ? trim((string)$body['text']) : '';

        if ($fkUser <= 0) {
            sendJson(400, [
                "success" => false,
                "message" => "fk_user obbligatorio e valido"
            ]);
        }

        if ($fkPost <= 0) {
            sendJson(400, [
                "success" => false,
                "message" => "fk_post obbligatorio e valido"
            ]);
        }

        if ($text === '') {
            sendJson(400, [
                "success" => false,
                "message" => "text obbligatorio"
            ]);
        }

        try {
            // Verifica utente
            $checkUser = $pdo->prepare("SELECT id FROM users WHERE id = :id");
            $checkUser->bindValue(':id', $fkUser, PDO::PARAM_INT);
            $checkUser->execute();

            if (!$checkUser->fetch()) {
                sendJson(404, [
                    "success" => false,
                    "message" => "Utente non trovato"
                ]);
            }

            // Verifica post
            $checkPost = $pdo->prepare("SELECT id FROM post WHERE id = :id");
            $checkPost->bindValue(':id', $fkPost, PDO::PARAM_INT);
            $checkPost->execute();

            if (!$checkPost->fetch()) {
                sendJson(404, [
                    "success" => false,
                    "message" => "Post non trovato"
                ]);
            }

            // Inserimento commento
            $sql = "
                INSERT INTO commeti (fk_user, fk_post, text)
                VALUES (:fk_user, :fk_post, :text)
            ";

            $stmt = $pdo->prepare($sql);
            $stmt->bindValue(':fk_user', $fkUser, PDO::PARAM_INT);
            $stmt->bindValue(':fk_post', $fkPost, PDO::PARAM_INT);
            $stmt->bindValue(':text', $text, PDO::PARAM_STR);
            $stmt->execute();

            $newId = (int)$pdo->lastInsertId();

            $sqlSelect = "
                SELECT
                    c.id,
                    c.fk_user,
                    u.username,
                    u.img,
                    u.id as idUser,
                    c.fk_post,
                    c.text,
                    c.created_at
                FROM commeti c
                INNER JOIN users u ON u.id = c.fk_user
                WHERE c.id = :id
            ";

            $stmtSelect = $pdo->prepare($sqlSelect);
            $stmtSelect->bindValue(':id', $newId, PDO::PARAM_INT);
            $stmtSelect->execute();

            $newComment = $stmtSelect->fetch();

            sendJson(201, [
                "success" => true,
                "message" => "Commento creato con successo",
                "data" => $newComment
            ]);
        } catch (PDOException $e) {
            sendJson(500, [
                "success" => false,
                "message" => "Errore durante l'inserimento del commento",
                "error" => $e->getMessage()
            ]);
        }
    }

    sendJson(405, [
        "success" => false,
        "message" => "Metodo non supportato per i commenti"
    ]);
}

// =====================================================
// POSTS API
// default oppure ?type=posts
// =====================================================

// =========================
// GET POSTS    
// - tutti i post
// - post per utente (?fk_user=1)
// =========================
if ($method === 'GET') {
    $fkUser = isset($_GET['fk_user']) ? (int)$_GET['fk_user'] : null;

    try {
        if ($fkUser !== null) {
            if ($fkUser <= 0) {
                sendJson(400, [
                    "success" => false,
                    "message" => "fk_user non valido"
                ]);
            }

            $sql = "
                SELECT
                    p.id,
                    p.fk_user,
                    u.username,
                    u.img,
                    p.text,
                    p.created_at
                FROM post p
                INNER JOIN users u ON u.id = p.fk_user
                WHERE p.fk_user = :fk_user
                ORDER BY datetime(p.created_at) DESC, p.id DESC
            ";

            $stmt = $pdo->prepare($sql);
            $stmt->bindValue(':fk_user', $fkUser, PDO::PARAM_INT);
            $stmt->execute();
            $posts = $stmt->fetchAll();

            sendJson(200, [
                "success" => true,
                "filter" => ["fk_user" => $fkUser],
                "data" => $posts
            ]);
        }

        $sql = "
            SELECT
                p.id,
                p.fk_user,
                u.username,
                u.img,
                p.text,
                p.created_at
            FROM post p
            INNER JOIN users u ON u.id = p.fk_user
            ORDER BY datetime(p.created_at) DESC, p.id DESC
        ";

        $stmt = $pdo->query($sql);
        $posts = $stmt->fetchAll();

        sendJson(200, [
            "success" => true,
            "data" => $posts
        ]);
    } catch (PDOException $e) {
        sendJson(500, [
            "success" => false,
            "message" => "Errore durante il recupero dei post",
            "error" => $e->getMessage()
        ]);
    }
}

// =========================
// POST
// Body JSON:
// {
//   "fk_user": 1,
//   "text": "Ciao mondo"
// }
// =========================
if ($method === 'POST') {
    $body = getJsonBody();

    $fkUser = isset($body['fk_user']) ? (int)$body['fk_user'] : 0;
    $text   = isset($body['text']) ? trim((string)$body['text']) : '';

    if ($fkUser <= 0) {
        sendJson(400, [
            "success" => false,
            "message" => "fk_user obbligatorio e valido"
        ]);
    }

    if ($text === '') {
        sendJson(400, [
            "success" => false,
            "message" => "text obbligatorio"
        ]);
    }

    try {
        $checkUser = $pdo->prepare("SELECT id FROM users WHERE id = :id");
        $checkUser->bindValue(':id', $fkUser, PDO::PARAM_INT);
        $checkUser->execute();

        if (!$checkUser->fetch()) {
            sendJson(404, [
                "success" => false,
                "message" => "Utente non trovato"
            ]);
        }

        $sql = "
            INSERT INTO post (fk_user, text)
            VALUES (:fk_user, :text)
        ";

        $stmt = $pdo->prepare($sql);
        $stmt->bindValue(':fk_user', $fkUser, PDO::PARAM_INT);
        $stmt->bindValue(':text', $text, PDO::PARAM_STR);
        $stmt->execute();

        $newId = (int)$pdo->lastInsertId();

        $sqlSelect = "
            SELECT
                p.id,
                p.fk_user,
                u.username,
                u.img,
                p.text,
                p.created_at
            FROM post p
            INNER JOIN users u ON u.id = p.fk_user
            WHERE p.id = :id
        ";

        $stmtSelect = $pdo->prepare($sqlSelect);
        $stmtSelect->bindValue(':id', $newId, PDO::PARAM_INT);
        $stmtSelect->execute();

        $newPost = $stmtSelect->fetch();

        sendJson(201, [
            "success" => true,
            "message" => "Post creato con successo",
            "data" => $newPost
        ]);
    } catch (PDOException $e) {
        sendJson(500, [
            "success" => false,
            "message" => "Errore durante l'inserimento del post",
            "error" => $e->getMessage()
        ]);
    }
}

// =========================
// METODO NON SUPPORTATO
// =========================
sendJson(405, [
    "success" => false,
    "message" => "Metodo non supportato"
]);
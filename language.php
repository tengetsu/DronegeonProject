<?php
// ゲーム内言語の保存。ja/enのみ許可し、CSRFトークンで保護する。
require __DIR__ . '/session.php';
rustrata_require_login();
header('Cache-Control: no-store');
header('Content-Type: application/json; charset=utf-8');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Allow: POST');
    echo json_encode(['ok' => false]);
    exit;
}
$language = $_POST['language'] ?? '';
$token = $_POST['token'] ?? '';
if (!is_string($language) || !in_array($language, ['ja', 'en'], true)
    || !is_string($token) || !isset($_SESSION['rustrata_language_token'])
    || !hash_equals($_SESSION['rustrata_language_token'], $token)) {
    http_response_code(400);
    echo json_encode(['ok' => false]);
    exit;
}
$_SESSION['rustrata_portal_lang'] = $language;
echo json_encode(['ok' => true, 'language' => $language]);

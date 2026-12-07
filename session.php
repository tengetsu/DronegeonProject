<?php
// RusTrataの認証と表示言語のセッション管理。セッション名・キーは関連PHPで統一する。
// All authentication happens server-side; do not expose credentials to JavaScript.
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
// セッションCookie名。変更すると既存のログイン状態・言語設定は引き継がれない。
session_name('RUSTRATASESSID');
session_set_cookie_params([
    'lifetime' => 0, 'path' => '/', 'httponly' => true,
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'samesite' => 'Lax'
]);
if (session_status() !== PHP_SESSION_ACTIVE) session_start();
function rustrata_logged_in(): bool {
    return !empty($_SESSION['rustrata_authenticated']);
}
function rustrata_require_login(): void {
    if (!rustrata_logged_in()) {
        header('Location: index.php');
        exit;
    }
}

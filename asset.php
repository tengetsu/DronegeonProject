<?php
// 認証後の配信許可リスト。音源・ゲームCSS/JSを差し替える場合はここで実ファイル名とMIME型を合わせる。
require __DIR__ . '/session.php';
if (!rustrata_logged_in()) {
    http_response_code(403);
    exit('Forbidden');
}
// 複数の音源を並行配信できるよう、認証後にセッションロックを解放。
session_write_close();
header('X-RusTrata-Version: 63');
$files = [
    'hg_cs3' => ['BGM/01.mp3', 'audio/mpeg'],
    'hg_d3' => ['BGM/02.mp3', 'audio/mpeg'],
    'hg_gs3' => ['BGM/03.mp3', 'audio/mpeg'],
    'hg_c4' => ['BGM/04.mp3', 'audio/mpeg'],
    'hg_f4' => ['BGM/05.mp3', 'audio/mpeg'],
    'style.css' => ['style.css', 'text/css; charset=utf-8'],
    'game.js' => ['game.js', 'text/javascript; charset=utf-8'],
    'walk' => ['SE/Walk.mp3', 'audio/mpeg'],
    'wall' => ['SE/The Wall Moves.mp3', 'audio/mpeg'],
];
$key = (string)($_GET['file'] ?? '');
// 認証後の診断用。ファイルの絶対パスは返さない。
header('Cache-Control: private, no-store');
if (!array_key_exists($key, $files)) {
    header('X-RusTrata-Asset: unknown-key');
    http_response_code(404);
    exit;
}
[$relative, $mime] = $files[$key];
// 配信用の番号を優先。移行中は同じ音の旧ファイル名だけを許可する。
$previousNames = [
    'BGM/01.mp3' => ['BGM/Hurdy Gurdy C#3.mp3', 'BGM/HurdyGurdy_Cs3.mp3'],
    'BGM/02.mp3' => ['BGM/Hurdy Gurdy D3.mp3', 'BGM/HurdyGurdy_D3.mp3'],
    'BGM/03.mp3' => ['BGM/Hurdy Gurdy G#3.mp3', 'BGM/HurdyGurdy_Gs3.mp3'],
    'BGM/04.mp3' => ['BGM/Hurdy Gurdy C4.mp3', 'BGM/HurdyGurdy_C4.mp3'],
    'BGM/05.mp3' => ['BGM/Hurdy Gurdy F4.mp3', 'BGM/HurdyGurdy_F4.mp3'],
];
$path = __DIR__ . '/' . $relative;
if (isset($previousNames[$relative])) {
    foreach (array_merge([$relative], $previousNames[$relative]) as $candidate) {
        $candidatePath = __DIR__ . '/' . $candidate;
        if (is_file($candidatePath) && is_readable($candidatePath) && filesize($candidatePath) >= 1024) {
            $path = $candidatePath;
            break;
        }
    }
    header('X-RusTrata-BGM: ' . basename($relative) . ($path === __DIR__ . '/' . $relative ? '' : ' (legacy)'));
    if (is_file($path) && is_readable($path) && filesize($path) < 1024) {
        header('X-RusTrata-Asset: invalid-file');
        http_response_code(422);
        exit;
    }
}
if (!is_file($path)) {
    header('X-RusTrata-Asset: missing-file');
    http_response_code(404);
    exit('Audio or asset file not found: ' . htmlspecialchars($relative));
}
if (!is_readable($path)) {
    header('X-RusTrata-Asset: unreadable');
    http_response_code(403);
    exit;
}
header('Content-Type: ' . $mime);
header('X-Content-Type-Options: nosniff');
$size = filesize($path);
$start = 0;
$end = $size - 1;
// HTTP byte ranges allow browsers to seek within large audio files.
if (isset($_SERVER['HTTP_RANGE'])) {
    if (!preg_match('/^bytes=(\d*)-(\d*)$/', $_SERVER['HTTP_RANGE'], $m)) {
        http_response_code(416); header('Content-Range: bytes */' . $size); exit;
    }
    if ($m[1] === '' && $m[2] !== '') {
        $start = max(0, $size - (int)$m[2]);
    } else {
        $start = (int)$m[1];
        if ($m[2] !== '') $end = min($end, (int)$m[2]);
    }
    if ($start > $end || $start >= $size) {
        http_response_code(416); header('Content-Range: bytes */' . $size); exit;
    }
    http_response_code(206);
    header("Content-Range: bytes $start-$end/$size");
}
header('Accept-Ranges: bytes');
header('Content-Length: ' . ($end - $start + 1));
$fh = fopen($path, 'rb');
fseek($fh, $start);
$left = $end - $start + 1;
while ($left > 0 && !feof($fh)) {
    $data = fread($fh, min(65536, $left));
    if ($data === false || $data === '') break;
    echo $data;
    $left -= strlen($data);
}
fclose($fh);

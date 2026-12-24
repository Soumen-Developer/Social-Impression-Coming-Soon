<?php
/**
 * Encrypted demo video endpoint (AES-128 HLS + expiring signed tokens)
 *
 *   GET video.php?a=token                      -> {"t": "...", "e": 1234567890}
 *                                                 (only from socialimpression.co / localhost pages)
 *   GET video.php?a=pl&t=..&e=..               -> master playlist (variants rewritten to tokenized URLs)
 *   GET video.php?a=pl&v=720p&t=..&e=..        -> variant playlist (key URI tokenized, segment paths absolute)
 *   GET video.php?a=key&t=..&e=..              -> 16-byte AES-128 key
 *
 * Secrets live ONLY in the server .env (never in git):
 *   VIDEO_KEY_HEX       32 hex chars, from video-build/secrets.env
 *   VIDEO_TOKEN_SECRET  random hex, from video-build/secrets.env
 * Optional:
 *   VIDEO_DIR           folder holding master.m3u8 (default: ./demo/v1, or ../video-build/demo/v1 in local dev)
 *   VIDEO_BASE_URL      public URL prefix of that folder (default: /demo/v1/)
 */

const TOKEN_TTL = 1800; // 30 min: longer than the 12-min video so quality switches keep working
const VARIANTS = ['1080p', '720p', '480p'];
const ALLOWED_HOSTS = ['socialimpression.co', 'www.socialimpression.co', 'localhost', '127.0.0.1'];

header('Cache-Control: no-store, private');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');

function deny(int $code = 403): void
{
    http_response_code($code);
    exit;
}

function loadEnv(string $path): void
{
    if (!is_readable($path)) {
        return;
    }
    foreach (file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#' || strpos($line, '=') === false) {
            continue;
        }
        [$key, $value] = array_map('trim', explode('=', $line, 2));
        if (strlen($value) >= 2 && ($value[0] === '"' || $value[0] === "'") && substr($value, -1) === $value[0]) {
            $value = substr($value, 1, -1);
        }
        if (getenv($key) === false) {
            putenv("$key=$value");
        }
    }
}

function b64url(string $raw): string
{
    return rtrim(strtr(base64_encode($raw), '+/', '-_'), '=');
}

function sign(int $exp, string $secret): string
{
    return b64url(hash_hmac('sha256', "v1|$exp", $secret, true));
}

function tokenQuery(string $t, int $e): string
{
    return 't=' . rawurlencode($t) . '&e=' . $e;
}

if (!in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET', 'HEAD'], true)) {
    deny(405);
}

loadEnv(__DIR__ . '/.env');
loadEnv(__DIR__ . '/../.env');

$secret = (string) getenv('VIDEO_TOKEN_SECRET');
$keyHex = (string) getenv('VIDEO_KEY_HEX');
if (strlen($secret) < 32 || !preg_match('/^[0-9a-fA-F]{32}$/', $keyHex)) {
    deny(503); // not configured on this server
}

$videoDir = getenv('VIDEO_DIR') ?: '';
if ($videoDir === '') {
    $videoDir = is_file(__DIR__ . '/demo/v1/master.m3u8') ? __DIR__ . '/demo/v1' : __DIR__ . '/../video-build/demo/v1';
} elseif ($videoDir[0] !== '/') {
    $videoDir = __DIR__ . '/' . $videoDir;
}
$baseUrl = rtrim(getenv('VIDEO_BASE_URL') ?: '/demo/v1/', '/') . '/';

$action = $_GET['a'] ?? '';

// ---------------------------------------------------------------------------
// 1) Mint a token — only for requests coming from our own pages
// ---------------------------------------------------------------------------
if ($action === 'token') {
    $source = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
    $host = strtolower((string) parse_url($source, PHP_URL_HOST));
    if ($host === '' || !in_array($host, ALLOWED_HOSTS, true)) {
        deny();
    }
    $exp = time() + TOKEN_TTL;
    header('Content-Type: application/json');
    echo json_encode(['t' => sign($exp, $secret), 'e' => $exp]);
    exit;
}

// ---------------------------------------------------------------------------
// Everything else needs a valid, unexpired token
// ---------------------------------------------------------------------------
$t = (string) ($_GET['t'] ?? '');
$e = (string) ($_GET['e'] ?? '');
if (!ctype_digit($e) || (int) $e < time() || (int) $e > time() + TOKEN_TTL + 60) {
    deny();
}
$e = (int) $e;
if (!hash_equals(sign($e, $secret), $t)) {
    deny();
}
$q = tokenQuery($t, $e);

// ---------------------------------------------------------------------------
// 2) Playlists
// ---------------------------------------------------------------------------
if ($action === 'pl') {
    $variant = $_GET['v'] ?? '';
    header('Content-Type: application/vnd.apple.mpegurl');

    if ($variant === '') {
        $master = @file_get_contents("$videoDir/master.m3u8");
        if ($master === false) {
            deny(404);
        }
        $out = [];
        foreach (preg_split('/\r?\n/', $master) as $line) {
            if ($line !== '' && $line[0] !== '#' && preg_match('#(1080p|720p|480p)/#', $line, $m)) {
                $line = "video.php?a=pl&v={$m[1]}&$q";
            }
            $out[] = $line;
        }
        echo implode("\n", $out);
        exit;
    }

    if (!in_array($variant, VARIANTS, true)) {
        deny(400);
    }
    $playlist = @file_get_contents("$videoDir/$variant/index.m3u8");
    if ($playlist === false) {
        deny(404);
    }
    $out = [];
    foreach (preg_split('/\r?\n/', $playlist) as $line) {
        if (strpos($line, '#EXT-X-KEY') === 0) {
            $line = str_replace('URI="KEY_URI"', 'URI="video.php?a=key&' . $q . '"', $line);
        } elseif ($line !== '' && $line[0] !== '#') {
            $line = $baseUrl . $variant . '/' . basename($line);
        }
        $out[] = $line;
    }
    echo implode("\n", $out);
    exit;
}

// ---------------------------------------------------------------------------
// 3) Decryption key
// ---------------------------------------------------------------------------
if ($action === 'key') {
    header('Content-Type: application/octet-stream');
    header('Content-Length: 16');
    echo hex2bin($keyHex);
    exit;
}

deny(400);

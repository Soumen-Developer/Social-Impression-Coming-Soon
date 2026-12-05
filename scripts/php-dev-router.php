<?php
/**
 * Local dev only. Mirrors Hostinger: serves the encrypted video segments from
 * video-build/demo (the git-ignored encoder output) at /demo/*, and everything
 * else from public/.
 *
 *   php -S localhost:8001 -t public scripts/php-dev-router.php
 */
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if (strpos($path, '/demo/') === 0) {
    // Same rule as .htaccess: playlists/keys are never served directly.
    if (preg_match('/\.(m3u8|key|hex)$/', $path)) {
        http_response_code(403);
        return true;
    }
    $root = realpath(__DIR__ . '/../video-build/demo');
    $file = realpath(__DIR__ . '/../video-build' . $path);
    if ($root === false || $file === false || strpos($file, $root) !== 0 || !is_file($file)) {
        http_response_code(404);
        return true;
    }
    $types = ['ts' => 'video/mp2t', 'jpg' => 'image/jpeg'];
    header('Content-Type: ' . ($types[pathinfo($file, PATHINFO_EXTENSION)] ?? 'application/octet-stream'));
    header('Content-Length: ' . filesize($file));
    readfile($file);
    return true;
}

return false; // let the built-in server handle public/

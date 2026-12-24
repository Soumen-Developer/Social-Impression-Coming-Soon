<?php
/**
 * Haqdara backend: Haqnama links, signatures, leads and confirmation emails.
 *
 *   GET  haqdara.php                                   -> {ok, release, presave, listen, follow}
 *   GET  haqdara.php?l=<id>                            -> {ok, deed, sig, note}   (note only from release day)
 *   POST {do:"seal", deed, note, k, name, email, phone} -> {ok, id}
 *   POST {do:"sign", id, sig}                          -> {ok} | {error:"signed"}
 *   POST {email, name}                                 -> {ok}                    (email list)
 *
 * deed, note and sig are encrypted in the browser. The key (k) is part of the private link. It is used here
 * once, to put that link in the sender's email, and is never written to the database, the sheet or the log.
 *
 * Data lives in SQLite, one level above the web root, so it is not reachable by URL and deploys never delete it.
 *
 * Server .env (SMTP_* and GOOGLE_SHEET_URL are shared with submit_contact.php). All of these are optional:
 *   HAQDARA_RELEASE    e.g. 2027-01-29T00:00:00+05:30. Letters open from this moment
 *   HAQDARA_PRESAVE, HAQDARA_LISTEN, HAQDARA_FOLLOW    https links
 *   HAQDARA_DATA_DIR   absolute folder for the database (default: ../haqdara-data)
 *   HAQDARA_PAGE_URL   page address used in emails (default: https://socialimpression.co/haqdara)
 */

use PHPMailer\PHPMailer\PHPMailer;

const ALLOWED_HOSTS = ['socialimpression.co', 'www.socialimpression.co', 'localhost', '127.0.0.1'];
const DEFAULT_FOLLOW = 'https://open.spotify.com/artist/0LkRQvoXzFq9vtfY2kPjXH';
const MAX_BODY = 70000;
const POSTS_PER_VISITOR = 120;     // per 10 minutes. High, because Indian mobile networks share IP addresses
const MAILS_PER_ADDRESS = 5;       // per day, so nobody can flood a stranger's inbox
const MAILS_PER_DAY = 400;         // Gmail stops sending at 500

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');

function reply(array $data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_SLASHES);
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

function env(string $key, string $default = ''): string
{
    $value = getenv($key);
    return $value === false || $value === '' ? $default : $value;
}

function dataDir(): string
{
    return rtrim(env('HAQDARA_DATA_DIR', dirname(__DIR__) . '/haqdara-data'), '/');
}

// Never pass names, addresses, links or keys to this
function note(string $message): void
{
    @file_put_contents(dataDir() . '/log.txt', date('[Y-m-d H:i:s] ') . $message . "\n", FILE_APPEND | LOCK_EX);
}

function db(): PDO
{
    static $db = null;
    if ($db) {
        return $db;
    }
    $dir = dataDir();
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) {
        throw new RuntimeException('data folder could not be created');
    }
    $db = new PDO("sqlite:$dir/haqdara.sqlite", null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $db->exec('PRAGMA busy_timeout = 8000');
    $db->exec('CREATE TABLE IF NOT EXISTS haqnamas (
        id TEXT PRIMARY KEY, deed TEXT NOT NULL, note TEXT NOT NULL, sig TEXT NOT NULL DEFAULT \'\',
        sealed_at INTEGER NOT NULL, signed_at INTEGER)');
    $db->exec('CREATE TABLE IF NOT EXISTS leads (
        id INTEGER PRIMARY KEY, source TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
        created_at INTEGER NOT NULL, in_sheet INTEGER NOT NULL DEFAULT 0, tried_at INTEGER NOT NULL DEFAULT 0,
        mailed INTEGER NOT NULL DEFAULT 0)');
    $db->exec('CREATE TABLE IF NOT EXISTS hits (who TEXT NOT NULL, at INTEGER NOT NULL)');
    $db->exec('CREATE INDEX IF NOT EXISTS hits_who ON hits (who, at)');
    return $db;
}

function run(string $sql, array $values = []): PDOStatement
{
    $q = db()->prepare($sql);
    $q->execute($values);
    return $q;
}

// Counts this use of $who. False once there were $max uses within $seconds
function allowed(string $who, int $max, int $seconds): bool
{
    $who = hash('sha256', $who);
    if ((int) run('SELECT COUNT(*) FROM hits WHERE who = ? AND at > ?', [$who, time() - $seconds])->fetchColumn() >= $max) {
        return false;
    }
    run('INSERT INTO hits (who, at) VALUES (?, ?)', [$who, time()]);
    return true;
}

function httpsLink(string $key, string $default = ''): string
{
    $url = env($key, $default);
    return preg_match('/^https:\/\/[^\s"<>]+$/', $url) ? $url : '';
}

function releaseTime(): int
{
    $at = strtotime(env('HAQDARA_RELEASE', '2027-01-29T00:00:00+05:30'));
    return $at === false ? 0 : $at;
}

function locked($value, int $max): bool
{
    return is_string($value) && strlen($value) > 20 && strlen($value) <= $max && preg_match('/^[A-Za-z0-9+\/]+=*$/D', $value) === 1;
}

function isHex32($value): bool
{
    return is_string($value) && preg_match('/^[0-9a-f]{32}$/D', $value) === 1;
}

function text($value, int $max): string
{
    if (!is_string($value) || !mb_check_encoding($value, 'UTF-8')) {
        return '';
    }
    return mb_substr(trim((string) preg_replace('/[\p{C}\s]+/u', ' ', $value)), 0, $max);
}

// Lets the browser go. Everything after this runs in the background
function release(array $data): void
{
    ignore_user_abort(true);
    @set_time_limit(180);
    $body = json_encode($data, JSON_UNESCAPED_SLASHES);
    header('X-LiteSpeed-Ignore-Abort: On');
    header('Content-Length: ' . strlen($body));
    header('Connection: close');
    echo $body;
    while (ob_get_level() > 0) {
        ob_end_flush();
    }
    flush();
    if (function_exists('litespeed_finish_request')) {
        litespeed_finish_request();
    } elseif (function_exists('fastcgi_finish_request')) {
        fastcgi_finish_request();
    }
}

// ---------------------------------------------------------------------------
// Google Sheet
// ---------------------------------------------------------------------------
function sheetSafe(string $value): string
{
    return preg_match('/^[=+\-@\']/', $value) ? "'" . $value : $value; // text from strangers must never run as a formula
}

function sendToSheet(array $lead): void
{
    $url = env('GOOGLE_SHEET_URL');
    // Claim the row first, so two visitors at once never add it twice
    $claim = run('UPDATE leads SET tried_at = ? WHERE id = ? AND in_sheet = 0 AND tried_at < ?', [time(), $lead['id'], time() - 120]);
    if ($url === '' || $claim->rowCount() === 0) {
        return;
    }
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode([
            'name' => sheetSafe($lead['name']),
            'email' => sheetSafe($lead['email']),
            'phone' => sheetSafe($lead['phone']),
            'source' => $lead['source'],
            'geoRaw' => ['signedUpAt' => date('c', (int) $lead['created_at'])],
        ]),
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 30,
    ]);
    $answer = json_decode((string) curl_exec($ch), true);
    if (is_array($answer) && ($answer['status'] ?? '') === 'success') {
        run('UPDATE leads SET in_sheet = 1 WHERE id = ?', [$lead['id']]);
        note("sheet ok, lead {$lead['id']}");
        return;
    }
    $why = curl_error($ch) ?: (is_array($answer) ? text((string) ($answer['message'] ?? 'error'), 120) : 'the sheet script did not answer with JSON');
    note("sheet FAILED, lead {$lead['id']}, will retry: $why");
}

// ---------------------------------------------------------------------------
// Email
// ---------------------------------------------------------------------------
// Same look as the page: night sky, paper letter, brush headings, wax seal.
// Tables and inline styles, because Gmail and Outlook ignore most other CSS
function mailBody(array $m): string
{
    $safe = fn(string $s): string => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
    $brush = "font-family:'Caveat Brush','Segoe Print','Bradley Hand',Georgia,serif;font-weight:400";
    $sans = 'font-family:Mukta,Arial,Helvetica,sans-serif';
    $lines = implode('', array_map(fn($l) => "<p style=\"margin:0 0 16px;$sans;font-size:17px;line-height:1.6;color:#172230\">{$safe($l)}</p>", $m['lines']));
    $button = fn(array $b, string $bg, string $ink): string => "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:0 0 12px\"><tr>
          <td align=\"center\" bgcolor=\"$bg\" style=\"background:$bg;border-radius:8px\"><a href=\"{$safe($b[1])}\" target=\"_blank\" style=\"display:block;padding:16px 20px;$sans;font-size:17px;font-weight:bold;line-height:1.2;color:$ink;text-decoration:none\">{$safe($b[0])}</a></td></tr></table>";
    $buttons = $button($m['button'], '#172230', '#ffeccd') . (isset($m['second']) ? $button($m['second'], '#a8321f', '#ffeccd') : '');
    $link = isset($m['link']) ? "<p style=\"margin:4px 0 0;$sans;font-size:14px;line-height:1.5;color:#4a2720\">Or copy this link:<br><a href=\"{$safe($m['link'])}\" style=\"color:#8c2f1e;word-break:break-all\">{$safe($m['link'])}</a></p>" : '';

    return <<<HTML
<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>{$safe($m['subject'])}</title>
<style>@import url('https://fonts.googleapis.com/css2?family=Caveat+Brush&family=Mukta:wght@400;700&display=swap');</style></head>
<body style="margin:0;padding:0;background:#141e2a">
<div style="display:none;max-height:0;overflow:hidden;color:#141e2a">{$safe($m['preview'])}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#141e2a" style="background:#141e2a"><tr><td align="center" style="padding:24px 12px 32px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
    <tr><td style="line-height:0"><a href="{$safe($m['page'])}" target="_blank"><img src="cid:haqdara" width="600" alt="Haqdara by Yogiraj Pore" style="display:block;width:100%;height:auto;border:0;border-radius:14px 14px 0 0;$brush;font-size:32px;line-height:1.4;color:#ffd58c"></a></td></tr>
    <tr><td height="6" bgcolor="#d9685a" style="background:#d9685a;height:6px;line-height:6px;font-size:0">&nbsp;</td></tr>
    <tr><td bgcolor="#f3cc92" style="background:#f3cc92;padding:36px 30px 32px">
      <h1 style="margin:0 0 18px;$brush;font-size:38px;line-height:1.1;color:#a8321f">{$safe($m['title'])}</h1>
      $lines
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:26px 0"><tr>
        <td width="68" valign="middle"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="54" height="54" align="center" valign="middle" bgcolor="#c4432f" style="width:54px;height:54px;background:#c4432f;border:4px solid #9c2d1e;border-radius:50%;$brush;font-size:30px;line-height:1;color:#ffd9b0">H</td></tr></table></td>
        <td valign="middle" style="padding-left:14px"><p style="margin:0;$sans;font-size:14px;line-height:1.4;color:#4a2720">{$safe($m['date'][0])}</p><p style="margin:0;$brush;font-size:28px;line-height:1.2;color:#172230">{$safe($m['date'][1])}</p></td>
      </tr></table>
      $buttons
      $link
      <p style="margin:28px 0 0;$brush;font-size:26px;line-height:1.25;color:#172230">Love,<br>Yogiraj Pore</p>
    </td></tr>
    <tr><td align="center" bgcolor="#43202c" style="background:#43202c;border-radius:0 0 14px 14px;padding:24px 30px">
      <p style="margin:0 0 10px;$sans;font-size:15px;line-height:1.5"><a href="{$safe($m['follow'])}" target="_blank" style="color:#ffd58c;font-weight:bold">Follow Yogiraj Pore on Spotify</a></p>
      <p style="margin:0 0 6px;$sans;font-size:13px;line-height:1.5;color:#ffeccd">{$safe($m['small'])}</p>
      <p style="margin:0;$sans;font-size:13px;line-height:1.5"><a href="https://socialimpression.co/" target="_blank" style="color:#ffeccd">Social Impression</a></p>
    </td></tr>
  </table>
</td></tr></table>
</body></html>
HTML;
}

function mailFor(array $lead, string $k, string $id): array
{
    // Letters only, so nobody can use the name to send somebody a link or an advert
    $first = trim(mb_substr((string) preg_replace('/[^\p{L}\p{M} ]/u', '', $lead['name']), 0, 24)) ?: 'Hey you';
    $page = env('HAQDARA_PAGE_URL', 'https://socialimpression.co/haqdara');
    $at = releaseTime();
    $day = (new DateTime("@$at"))->setTimezone(new DateTimeZone('Asia/Kolkata'))->format('j F Y');
    $out = $at && time() >= $at;
    $soon = $at ? $day : 'Very soon';
    $m = ['page' => $page, 'follow' => httpsLink('HAQDARA_FOLLOW', DEFAULT_FOLLOW)];

    if ($k !== '') {
        $url = "$page#l-$id-$k";
        return $m + [
            'subject' => 'Your Haqnama is sealed',
            'preview' => 'Here is your private link. Send it to them.',
            'title' => 'Your Haqnama is sealed',
            'lines' => [
                "$first, your Haqnama is signed, sealed and ready to send.",
                'Send the link to the person it is for. They can open it and sign it today.',
                'Keep this email safe. Anyone who has the link can open your Haqnama, and I cannot recover it for you.',
            ],
            'date' => ['Your secret letter', $out ? 'Ready to open' : ($at ? "Opens on $day" : 'Opens with the song')],
            'button' => ['Open your Haqnama', $url],
            'second' => ['Send it on WhatsApp', 'https://wa.me/?text=' . rawurlencode("I have dedicated Haqdara to you. Open your Haqnama: $url")],
            'link' => $url,
            'small' => 'You got this email because your address was used to seal a Haqnama. If that was not you, you can ignore it.',
        ];
    }
    return $m + [
        'subject' => 'You are on the Haqdara list',
        'preview' => $out ? 'Haqdara is out now.' : 'You will be among the first to hear it.',
        'title' => 'You are on the list',
        'lines' => $out
            ? ["$first, thank you for being here.", 'Haqdara is out now. I hope it finds the person you are thinking of.']
            : [
                "$first, thank you for being here.",
                'I wrote a song called Haqdara, and you will be among the first to hear it. I will write to you the day it comes out.',
                'Until then, sign a Haqnama for someone and hide a secret letter behind it.',
            ],
        'date' => ['Haqdara', $out ? 'Out now' : $soon],
        'button' => $out ? ['Hear Haqdara', httpsLink('HAQDARA_LISTEN') ?: $page] : ['Sign a Haqnama', "$page#haq"],
        'small' => 'You got this email because your address was added to the Haqdara list. To be removed, reply to this email.',
    ];
}

function sendMail(array $lead, string $k = '', string $id = ''): void
{
    if (!allowed('mail:' . $lead['email'], MAILS_PER_ADDRESS, 86400) || !allowed('mail:all', MAILS_PER_DAY, 86400)) {
        note("mail skipped, daily limit, lead {$lead['id']}");
        return;
    }
    $m = mailFor($lead, $k, $id);
    $from = env('SMTP_USER', 'connect@socialimpression.co'); // the same mailbox as the waitlist form

    require_once __DIR__ . '/PHPMailer/src/Exception.php';
    require_once __DIR__ . '/PHPMailer/src/PHPMailer.php';
    require_once __DIR__ . '/PHPMailer/src/SMTP.php';
    for ($try = 1; $try <= 2; $try++) {
        try {
            $mail = new PHPMailer(true);
            $mail->isSMTP();
            $mail->Host = env('SMTP_HOST', 'smtp.gmail.com');
            $mail->Port = (int) env('SMTP_PORT', '587');
            if (in_array($mail->Host, ['localhost', '127.0.0.1'], true)) {
                $mail->SMTPAutoTLS = false; // a local test mail server
            } else {
                $mail->SMTPAuth = true;
                $mail->Username = $from;
                $mail->Password = env('SMTP_PASSWORD');
                $mail->SMTPSecure = $mail->Port === 465 ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
            }
            $mail->Timeout = 20;
            $mail->CharSet = PHPMailer::CHARSET_UTF8;
            $mail->Encoding = PHPMailer::ENCODING_QUOTED_PRINTABLE;
            $mail->setFrom($from, 'Haqdara by Yogiraj Pore');
            $mail->addAddress($lead['email']);
            $mail->Subject = $m['subject'];
            $mail->isHTML(true);
            $mail->addEmbeddedImage(__DIR__ . '/haqdara-og.jpg', 'haqdara', 'haqdara.jpg');
            $mail->Body = mailBody($m);
            $mail->AltBody = $m['title'] . "\n\n" . implode("\n\n", $m['lines']) . "\n\n{$m['date'][0]}: {$m['date'][1]}\n\n"
                . "{$m['button'][0]}: {$m['button'][1]}\n\nLove,\nYogiraj Pore\n\n{$m['small']}";
            $mail->send();
            run('UPDATE leads SET mailed = 1 WHERE id = ?', [$lead['id']]);
            note("mail ok, lead {$lead['id']}");
            return;
        } catch (Throwable $e) {
            // PHPMailer can quote the address in its message, so mask it
            note("mail FAILED, lead {$lead['id']}, try $try: " . preg_replace('/\S+@\S+/', '<address>', text($e->getMessage(), 160)));
            if ($try === 1) {
                sleep(2);
            }
        }
    }
}

function saveLead(string $source, string $name, string $email, string $phone): array
{
    $lead = ['source' => $source, 'name' => $name, 'email' => $email, 'phone' => $phone, 'created_at' => time()];
    run('INSERT INTO leads (source, name, email, phone, created_at) VALUES (?, ?, ?, ?, ?)', array_values($lead));
    return ['id' => (int) db()->lastInsertId()] + $lead;
}

// Background work after a form: this lead, then a few older ones the sheet refused earlier
function deliver(?array $lead, string $k = '', string $id = ''): void
{
    try {
        if ($lead) {
            sendToSheet($lead);
            sendMail($lead, $k, $id);
        }
        foreach (run('SELECT * FROM leads WHERE in_sheet = 0 AND tried_at < ? ORDER BY tried_at LIMIT 3', [time() - 120])->fetchAll() as $old) {
            sendToSheet($old);
        }
        run('DELETE FROM hits WHERE at < ?', [time() - 86400]);
    } catch (Throwable $e) {
        note('background work stopped: ' . get_class($e));
    }
}

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------
loadEnv(__DIR__ . '/.env');
loadEnv(__DIR__ . '/../.env');

try {
    db();
} catch (Throwable $e) {
    error_log('haqdara.php storage: ' . $e->getMessage());
    reply(['error' => 'setup'], 503);
}

try {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        $at = releaseTime();
        if (!isset($_GET['l'])) {
            reply([
                'ok' => true,
                'release' => $at * 1000,
                'presave' => httpsLink('HAQDARA_PRESAVE'),
                'listen' => httpsLink('HAQDARA_LISTEN'),
                'follow' => httpsLink('HAQDARA_FOLLOW', DEFAULT_FOLLOW),
            ]);
        }
        $row = isHex32($_GET['l']) ? run('SELECT deed, sig, note FROM haqnamas WHERE id = ?', [$_GET['l']])->fetch() : false;
        if (!$row) {
            reply(['error' => 'none']);
        }
        // The letter leaves this server only once the song is out
        reply(['ok' => true, 'deed' => $row['deed'], 'sig' => $row['sig'], 'note' => $at && time() >= $at ? $row['note'] : '']);
    }

    if ($method !== 'POST') {
        reply(['error' => 'method'], 405);
    }
    $host = strtolower((string) parse_url($_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? ''), PHP_URL_HOST));
    if (!in_array($host, ALLOWED_HOSTS, true)) {
        reply(['error' => 'origin'], 403);
    }
    $raw = (string) file_get_contents('php://input', false, null, 0, MAX_BODY + 1);
    $b = strlen($raw) <= MAX_BODY ? json_decode($raw, true) : null;
    if (!is_array($b)) {
        reply(['error' => 'bad'], 400);
    }
    if (!allowed('visitor:' . ($_SERVER['REMOTE_ADDR'] ?? ''), POSTS_PER_VISITOR, 600)) {
        reply(['error' => 'busy'], 429);
    }
    $do = $b['do'] ?? '';

    if ($do === 'sign') {
        if (!isHex32($b['id'] ?? null) || !locked($b['sig'] ?? null, 45000)) {
            reply(['error' => 'bad'], 400);
        }
        $done = run('UPDATE haqnamas SET sig = ?, signed_at = ? WHERE id = ? AND sig = \'\'', [$b['sig'], time(), $b['id']]);
        if ($done->rowCount() === 0) {
            reply(['error' => run('SELECT 1 FROM haqnamas WHERE id = ?', [$b['id']])->fetchColumn() ? 'signed' : 'none']);
        }
        reply(['ok' => true]);
    }

    if (!empty($b['website'])) {
        reply(['ok' => true]); // a bot filled the hidden box
    }
    $name = text($b['name'] ?? '', 40);
    $email = strtolower(text($b['email'] ?? '', 255));
    $phone = text($b['phone'] ?? '', 20);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        reply(['error' => 'email']);
    }

    if ($do === 'seal') {
        if (!locked($b['deed'] ?? null, 45000) || !locked($b['note'] ?? null, 12000) || !isHex32($b['k'] ?? null) || $name === '') {
            reply(['error' => 'bad'], 400);
        }
        if ($phone !== '' && !preg_match('/^\+?[0-9\s\-().]{10,20}$/D', $phone)) {
            reply(['error' => 'phone']);
        }
        $id = bin2hex(random_bytes(16));
        db()->beginTransaction();
        run('INSERT INTO haqnamas (id, deed, note, sealed_at) VALUES (?, ?, ?, ?)', [$id, $b['deed'], $b['note'], time()]);
        $lead = saveLead('Haqdara - Haqnama', $name, $email, $phone);
        db()->commit();
        release(['ok' => true, 'id' => $id]);
        deliver($lead, $b['k'], $id);
        exit;
    }

    if ($do !== '') {
        reply(['error' => 'bad'], 400);
    }
    // Already on the list: nothing is added, and the email goes out again only if it never arrived
    $known = run('SELECT * FROM leads WHERE source = ? AND email = ?', ['Haqdara - Email list', $email])->fetch();
    $lead = !$known ? saveLead('Haqdara - Email list', $name, $email, '') : ($known['mailed'] || $known['created_at'] > time() - 600 ? null : $known);
    release(['ok' => true]);
    deliver($lead);
} catch (Throwable $e) {
    note('request failed: ' . get_class($e) . ' at line ' . $e->getLine());
    if (!headers_sent()) {
        reply(['error' => 'server'], 500);
    }
}

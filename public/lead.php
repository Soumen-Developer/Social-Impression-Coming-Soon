<?php
/**
 * Leads: saves them in Supabase and tells the team by email.
 *
 * Included by haqdara.php and submit_contact.php. Called directly, it records a "Book a Discovery Call" click:
 *   POST {name, email, phone, country, city, region, ip} -> {ok}
 *
 * Server .env:
 *   SUPABASE_URL, SUPABASE_KEY   project address and publishable key. The key can only add leads (supabase/leads.sql)
 *   SMTP_*                       the mailbox emails are sent from
 *   LEAD_ALERT_TO                optional, who hears about new leads (default: SMTP_USER)
 */

use PHPMailer\PHPMailer\PHPMailer;

const LEAD_FIELDS = ['source' => 80, 'name' => 120, 'email' => 255, 'phone' => 40, 'country' => 80, 'city' => 80,
    'region' => 80, 'ip' => 60, 'referrer' => 500, 'user_agent' => 500];

// Reads SUPABASE_* from .env, for pages that do not load it themselves
function supabaseEnv(): void
{
    foreach ([__DIR__ . '/.env', __DIR__ . '/../.env'] as $file) {
        foreach (is_readable($file) ? file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) : [] as $line) {
            if (preg_match('/^\s*(SUPABASE_[A-Z]+)\s*=\s*["\']?(.*?)["\']?\s*$/', $line, $m) && getenv($m[1]) === false) {
                putenv("$m[1]=$m[2]");
            }
        }
    }
}

// Returns '' when the lead is stored, otherwise the reason. $ref makes a repeated send harmless
function supabaseSave(array $lead, string $ref): string
{
    $url = rtrim((string) getenv('SUPABASE_URL'), '/');
    $key = (string) getenv('SUPABASE_KEY');
    if ($url === '' || $key === '') {
        return 'SUPABASE_URL or SUPABASE_KEY is not set';
    }
    $row = ['ref' => $ref];
    foreach (LEAD_FIELDS as $field => $max) {
        $row[$field] = mb_substr(mb_scrub(is_scalar($lead[$field] ?? '') ? (string) ($lead[$field] ?? '') : '', 'UTF-8'), 0, $max);
    }
    if (isset($lead['created_at'])) {
        $row['created_at'] = gmdate('c', (int) $lead['created_at']);
    }
    $details = json_encode((object) (is_array($lead['details'] ?? null) ? $lead['details'] : []), JSON_INVALID_UTF8_SUBSTITUTE);
    $row['details'] = is_string($details) && strlen($details) <= 7000 ? json_decode($details) : new stdClass();

    $ch = curl_init("$url/rest/v1/leads");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => preg_replace('/(?<!\\\\)((?:\\\\\\\\)*)\\\\u0000/', '$1', (string) json_encode($row)), // Postgres refuses this character
        CURLOPT_HTTPHEADER => ["apikey: $key", 'Content-Type: application/json', 'Prefer: return=minimal'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 20,
    ]);
    $body = json_decode((string) curl_exec($ch), true);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    if ($status === 201 || ($status === 409 && ($body['code'] ?? '') === '23505')) { // 23505: already stored
        return '';
    }
    return curl_error($ch) ?: "HTTP $status " . mb_substr((string) ($body['message'] ?? ''), 0, 120);
}

function leadMailer(string $senderName): PHPMailer
{
    require_once __DIR__ . '/PHPMailer/src/Exception.php';
    require_once __DIR__ . '/PHPMailer/src/PHPMailer.php';
    require_once __DIR__ . '/PHPMailer/src/SMTP.php';
    $from = getenv('SMTP_USER') ?: 'connect@socialimpression.co';
    $mail = new PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = getenv('SMTP_HOST') ?: 'smtp.gmail.com';
    $mail->Port = (int) (getenv('SMTP_PORT') ?: 587);
    if (in_array($mail->Host, ['localhost', '127.0.0.1'], true)) {
        $mail->SMTPAutoTLS = false; // a local test mail server
    } else {
        $mail->SMTPAuth = true;
        $mail->Username = $from;
        $mail->Password = (string) getenv('SMTP_PASSWORD');
        $mail->SMTPSecure = $mail->Port === 465 ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
    }
    $mail->Timeout = 20;
    $mail->CharSet = PHPMailer::CHARSET_UTF8;
    $mail->Encoding = PHPMailer::ENCODING_QUOTED_PRINTABLE;
    $mail->setFrom($from, $senderName);
    $mail->MessageID = '<' . bin2hex(random_bytes(16)) . strrchr($from, '@') . '>'; // same domain as the sender
    $mail->XMailer = ' '; // leaves the header out: script names count against us in spam filters
    return $mail;
}

// "New lead" email to the team. Throws when it cannot be sent
function leadAlert(array $lead): void
{
    $mail = leadMailer('Social Impression website');
    $mail->addAddress(getenv('LEAD_ALERT_TO') ?: $mail->From);
    if (filter_var($lead['email'] ?? '', FILTER_VALIDATE_EMAIL)) {
        $mail->addReplyTo($lead['email']);
    }
    $mail->Subject = "New lead: {$lead['source']}";
    $lines = [];
    foreach (['Name' => 'name', 'Email' => 'email', 'Phone' => 'phone', 'City' => 'city', 'Region' => 'region', 'Country' => 'country', 'Source' => 'source'] as $label => $field) {
        if (($lead[$field] ?? '') !== '') {
            $lines[] = "$label: {$lead[$field]}";
        }
    }
    $mail->Body = implode("\n", $lines) . "\n\nAll leads are in Supabase: Table Editor, leads.";
    $mail->send();
}

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') !== __FILE__) {
    return; // included: only the functions above are wanted
}

// ---------------------------------------------------------------------------
// Direct call: a waitlist member clicked "Book a Discovery Call"
// ---------------------------------------------------------------------------
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Robots-Tag: noindex, nofollow');

function answer(array $data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    answer(['error' => 'method'], 405);
}
$host = strtolower((string) parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST));
if (!in_array($host, ['socialimpression.co', 'www.socialimpression.co', 'localhost', '127.0.0.1'], true)) {
    answer(['error' => 'origin'], 403);
}
$b = json_decode((string) file_get_contents('php://input', false, null, 0, 5000), true);
if (!is_array($b) || !filter_var($b['email'] ?? '', FILTER_VALIDATE_EMAIL)) {
    answer(['error' => 'bad'], 400);
}
supabaseEnv();
$why = supabaseSave([
    'source' => 'Sidebar - Discovery Call',
    'user_agent' => $_SERVER['HTTP_USER_AGENT'] ?? '',
    'referrer' => $_SERVER['HTTP_REFERER'] ?? '',
] + array_intersect_key($b, array_flip(['name', 'email', 'phone', 'country', 'city', 'region', 'ip'])), 'call-' . hash('sha256', strtolower($b['email']) . gmdate('Y-m-d'))); // one row per person per day
if ($why !== '') {
    error_log("lead.php: $why");
    answer(['error' => 'server'], 502);
}
answer(['ok' => true]);

<?php
/**
 * Downloads every lead as an Excel file:  GET leads-export.php?key=<secret download key>
 *
 * The key is checked inside Supabase (supabase/leads-export.sql) and is not stored on this server.
 */

require_once __DIR__ . '/lead.php'; // supabaseEnv

const COLUMNS = ['id' => ['ID', 7], 'created_at' => ['Signed up (India time)', 22], 'source' => ['Source', 25], 'name' => ['Name', 24],
    'email' => ['Email', 34], 'phone' => ['Phone', 20], 'country' => ['Country', 14], 'city' => ['City', 16], 'region' => ['Region', 16],
    'ip' => ['IP address', 18], 'referrer' => ['Came from', 32], 'user_agent' => ['Browser', 40], 'details' => ['More details', 50]];

ini_set('display_errors', '0');
header('Cache-Control: no-store, private');
header('X-LiteSpeed-Cache-Control: no-cache');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Referrer-Policy: no-referrer');

function stop(int $code, string $message): void
{
    http_response_code($code);
    header('Content-Type: text/plain; charset=utf-8');
    echo $message;
    exit;
}

function cell(string $ref, $value, string $style = ''): string
{
    if (is_int($value) || is_float($value)) {
        return "<c r=\"$ref\"$style><v>$value</v></c>";
    }
    // Text cells: Excel never runs them as formulas and keeps phone numbers as typed
    $text = preg_replace('/[^\x{9}\x{A}\x{D}\x{20}-\x{D7FF}\x{E000}-\x{FFFD}\x{10000}-\x{10FFFF}]/u', '', mb_substr((string) $value, 0, 32000));
    return "<c r=\"$ref\" t=\"inlineStr\"$style><is><t xml:space=\"preserve\">" . htmlspecialchars((string) $text, ENT_XML1 | ENT_QUOTES, 'UTF-8') . '</t></is></c>';
}

function workbook(array $leads): string
{
    $rows = '<row r="1">';
    $widths = '';
    foreach (array_values(COLUMNS) as $i => [$title, $width]) {
        $rows .= cell(chr(65 + $i) . '1', $title, ' s="1"');
        $widths .= '<col min="' . ($i + 1) . '" max="' . ($i + 1) . "\" width=\"$width\" customWidth=\"1\"/>";
    }
    $rows .= '</row>';
    foreach ($leads as $n => $lead) {
        $r = $n + 2;
        $rows .= "<row r=\"$r\">";
        foreach (array_keys(COLUMNS) as $i => $field) {
            $value = $lead[$field] ?? '';
            $style = '';
            if ($field === 'created_at') {
                $value = (strtotime($value) + 19800) / 86400 + 25569; // Excel day number, in India time (UTC+5:30)
                $style = ' s="2"';
            } elseif (is_array($value)) {
                $value = $value ? json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : '';
            }
            $rows .= cell(chr(65 + $i) . $r, $value, $style);
        }
        $rows .= '</row>';
    }
    $last = chr(64 + count(COLUMNS)) . (count($leads) + 1);
    $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    $main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    $office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    $package = 'http://schemas.openxmlformats.org/package/2006';
    $type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
    $parts = [
        '[Content_Types].xml' => "$xml<Types xmlns=\"$package/content-types\"><Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/><Default Extension=\"xml\" ContentType=\"application/xml\"/><Override PartName=\"/xl/workbook.xml\" ContentType=\"$type.sheet.main+xml\"/><Override PartName=\"/xl/worksheets/sheet1.xml\" ContentType=\"$type.worksheet+xml\"/><Override PartName=\"/xl/styles.xml\" ContentType=\"$type.styles+xml\"/></Types>",
        '_rels/.rels' => "$xml<Relationships xmlns=\"$package/relationships\"><Relationship Id=\"rId1\" Type=\"$office/officeDocument\" Target=\"xl/workbook.xml\"/></Relationships>",
        'xl/workbook.xml' => "$xml<workbook xmlns=\"$main\" xmlns:r=\"$office\"><sheets><sheet name=\"Leads\" sheetId=\"1\" r:id=\"rId1\"/></sheets></workbook>",
        'xl/_rels/workbook.xml.rels' => "$xml<Relationships xmlns=\"$package/relationships\"><Relationship Id=\"rId1\" Type=\"$office/worksheet\" Target=\"worksheets/sheet1.xml\"/><Relationship Id=\"rId2\" Type=\"$office/styles\" Target=\"styles.xml\"/></Relationships>",
        'xl/styles.xml' => "$xml<styleSheet xmlns=\"$main\"><numFmts count=\"1\"><numFmt numFmtId=\"164\" formatCode=\"dd mmm yyyy hh:mm\"/></numFmts><fonts count=\"2\"><font><sz val=\"11\"/><name val=\"Calibri\"/></font><font><b/><sz val=\"11\"/><name val=\"Calibri\"/></font></fonts><fills count=\"2\"><fill><patternFill patternType=\"none\"/></fill><fill><patternFill patternType=\"gray125\"/></fill></fills><borders count=\"1\"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count=\"1\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs><cellXfs count=\"3\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\"/><xf numFmtId=\"0\" fontId=\"1\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyFont=\"1\"/><xf numFmtId=\"164\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\"/></cellXfs></styleSheet>",
        'xl/worksheets/sheet1.xml' => "$xml<worksheet xmlns=\"$main\"><sheetViews><sheetView workbookViewId=\"0\"><pane ySplit=\"1\" topLeftCell=\"A2\" activePane=\"bottomLeft\" state=\"frozen\"/></sheetView></sheetViews><cols>$widths</cols><sheetData>$rows</sheetData><autoFilter ref=\"A1:$last\"/></worksheet>",
    ];
    $file = tempnam(sys_get_temp_dir(), 'leads');
    try {
        $zip = new ZipArchive();
        if ($file === false || $zip->open($file, ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('could not create the file');
        }
        foreach ($parts as $name => $content) {
            $zip->addFromString($name, $content);
        }
        $zip->close();
        return (string) file_get_contents($file);
    } finally {
        @unlink((string) $file); // never leave leads behind on the server
    }
}

if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', ['GET', 'HEAD'], true)) {
    stop(405, 'Open this link in a browser.');
}
$key = $_GET['key'] ?? '';
if (!is_string($key) || !preg_match('/^[0-9a-f]{64}$/D', $key)) {
    stop(403, 'This download link is not valid.');
}
supabaseEnv();
$ch = curl_init(rtrim((string) getenv('SUPABASE_URL'), '/') . '/rest/v1/rpc/export_leads');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode(['key' => $key]),
    CURLOPT_HTTPHEADER => ['apikey: ' . getenv('SUPABASE_KEY'), 'Content-Type: application/json'],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_TIMEOUT => 60,
]);
$leads = json_decode((string) curl_exec($ch), true);
$status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
if (($leads['code'] ?? '') === '42501') {
    stop(403, 'This download link is not valid.');
}
if ($status !== 200 || !is_array($leads)) {
    error_log("leads-export.php: HTTP $status " . ($leads['code'] ?? curl_error($ch)));
    stop(502, 'The leads could not be loaded right now. Please try again in a few minutes.');
}
try {
    $file = workbook($leads);
} catch (Throwable $e) {
    error_log('leads-export.php: ' . $e->getMessage());
    stop(500, 'The Excel file could not be made. Please try again.');
}
header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
header('Content-Disposition: attachment; filename="social-impression-leads-' . gmdate('Y-m-d', time() + 19800) . '.xlsx"');
header('Content-Length: ' . strlen($file));
echo $file;

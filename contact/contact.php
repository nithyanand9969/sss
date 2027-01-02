<?php
declare(strict_types=1);
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(int $status, array $data): never
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(405, ['saved'=>false]);
}
if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
    respond(415, ['saved'=>false]);
}
$raw = file_get_contents('php://input', false, null, 0, 32769);
if (strlen($raw) > 32768) respond(413, ['saved'=>false]);

try {
    require dirname(__DIR__) . '/samudra-contact/backend.php';
    $data = json_decode($raw, true, 8, JSON_THROW_ON_ERROR);
    $fields = validateEnquiry(is_array($data) ? $data : []);
    $env = config();
    $db = database($env);
    $source = hash_hmac('sha256', $_SERVER['REMOTE_ADDR'], $env['DB_PASSWORD']);
    $id = saveEnquiry($db, $fields, $source);
    $mailed = sendEnquiryEmails($db, $env, $id);
    respond(201, ['saved'=>true, 'mailed'=>$mailed]);
} catch (JsonException $e) {
    respond(400, ['saved'=>false]);
} catch (InvalidArgumentException $e) {
    respond(422, ['saved'=>false, 'message'=>$e->getMessage()]);
} catch (OverflowException $e) {
    respond(429, ['saved'=>false, 'message'=>$e->getMessage()]);
} catch (Throwable $e) {
    error_log('Contact backend failure: ' . get_class($e));
    if (isset($id)) respond(201, ['saved'=>true, 'mailed'=>false]);
    respond(503, ['saved'=>false]);
}

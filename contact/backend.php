<?php
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

require_once __DIR__ . '/vendor/autoload.php';

function config(): array
{
    $env = parse_ini_file(__DIR__ . '/.env', false, INI_SCANNER_RAW);
    $missing = [];
    foreach (['DB_HOST','DB_PORT','DB_NAME','DB_USER','DB_PASSWORD','SMTP_HOST',
              'SMTP_PORT','SMTP_USERNAME','SMTP_PASSWORD','MAIL_TO'] as $key) {
        if (($env[$key] ?? '') === '') {
            $missing[] = $key;
        }
    }
    if ($missing) {
        throw new RuntimeException('Missing settings in samudra-contact/.env: ' . implode(', ', $missing));
    }
    return $env;
}

function database(array $env): PDO
{
    $dsn = "mysql:host={$env['DB_HOST']};port={$env['DB_PORT']};dbname={$env['DB_NAME']};charset=utf8mb4";
    $db = new PDO($dsn, $env['DB_USER'], $env['DB_PASSWORD'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_TIMEOUT => 5,
    ]);
    $db->exec("SET time_zone = '+00:00'");
    return $db;
}

function validateEnquiry(array $data): array
{
    $fields = [];
    foreach (['Name'=>100,'Company'=>150,'Email'=>254,'Phone'=>40,
              'Vessel'=>150,'Category'=>80,'Requirements'=>4000] as $name=>$limit) {
        $raw = $data[$name] ?? '';
        if (!is_string($raw) || mb_strlen($raw, 'UTF-8') > $limit ||
            str_contains($raw, chr(0)) || ($name !== 'Requirements' && strpbrk($raw, "\r\n") !== false)) {
            throw new InvalidArgumentException("Check the $name field.");
        }
        $fields[strtolower($name)] = trim($raw);
    }
    if ($fields['name'] === '' || $fields['requirements'] === '' ||
        !filter_var($fields['email'], FILTER_VALIDATE_EMAIL)) {
        throw new InvalidArgumentException('Enter your name, valid email and requirements.');
    }
    if (!in_array($fields['category'], ['LSA Equipment','FFA Equipment','Other Marine Safety Equipment',
        'Marine Services','Gas Detector Calibration','Calibration & Instrumentation'], true)) {
        throw new InvalidArgumentException('Select an enquiry category.');
    }
    return $fields;
}

function saveEnquiry(PDO $db, array $fields, string $source): int
{
    $recent = $db->prepare('SELECT COUNT(*) FROM contact_enquiries WHERE source_hash = :source
                            AND created_at >= :cutoff');
    $recent->execute(['source'=>$source, 'cutoff'=>gmdate('Y-m-d H:i:s', time()-600)]);
    if ((int)$recent->fetchColumn() >= 5) {
        throw new OverflowException('Please wait ten minutes before sending another enquiry.');
    }
    $insert = $db->prepare('INSERT INTO contact_enquiries
        (name,company,email,phone,vessel,category,requirements,source_hash)
        VALUES (:name,:company,:email,:phone,:vessel,:category,:requirements,:source_hash)');
    $insert->execute($fields + ['source_hash'=>$source]);
    return (int)$db->lastInsertId();
}

function acknowledgement(PHPMailer $mail, array $row): void
{
    $reference = sprintf('SSS-%06d', $row['id']);
    $name = htmlspecialchars($row['name'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $category = htmlspecialchars($row['category'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $site = 'https://samudrasafetysolutions.com';
    $mail->addAddress($row['email']);
    $mail->Subject = "Thank you for contacting Samudra Safety Solutions | $reference";
    $mail->addCustomHeader('Auto-Submitted', 'auto-replied');
    $mail->isHTML(true);
    $mail->Body = <<<HTML
    <!doctype html>
    <html lang="en"><body style="margin:0;background:#edf4f7;font:16px/1.6 Arial,sans-serif;color:#092b45">
    <div style="max-width:560px;margin:24px auto;background:#fff;border-top:5px solid #ed9228">
      <div style="padding:24px 28px 0">
        <img src="$site/images/logo.jpeg" width="80" alt="Samudra Safety Solutions">
        <h1 style="font-size:25px;line-height:1.25">We received your enquiry</h1>
        <p>Dear $name,</p>
        <p>Thank you for contacting Samudra Safety Solutions. Our team will review your requirements and get back to you shortly.</p>
        <div style="padding:16px;background:#edf6fa;border-left:3px solid #087ca7">
          Enquiry reference <strong>$reference</strong><br>Category <strong>$category</strong>
        </div>
        <p>To add more details, reply to this email and keep the reference in the subject line.</p>
        <p>Best regards,<br><strong>Samudra Safety Solutions</strong></p>
      </div>
      <div style="padding:18px 28px;background:#092b45;font-size:14px">
        <a style="color:white" href="tel:+918530911502">+91 85309 11502</a><br>
        <a style="color:#93def2" href="$site">samudrasafetysolutions.com</a>
      </div>
    </div></body></html>
    HTML;
    $mail->AltBody = "Dear {$row['name']},\n\nThank you for contacting Samudra Safety Solutions. "
        . "We received your enquiry and will get back to you shortly.\n\n"
        . "Enquiry reference $reference\nCategory {$row['category']}\n\n"
        . "Best regards,\nSamudra Safety Solutions\n+91 85309 11502\n$site";
}

function sendEnquiryEmails(PDO $db, array $env, int $id, ?callable $deliver = null): bool
{
    $query = $db->prepare('SELECT * FROM contact_enquiries WHERE id = ?');
    $query->execute([$id]);
    $row = $query->fetch(PDO::FETCH_ASSOC);
    if (!$row) {
        throw new RuntimeException('Unknown enquiry');
    }
    $body = "Samudra Safety Solutions - Enquiry #$id\n\n";
    foreach (['name','company','email','phone','vessel','category','requirements'] as $key) {
        $body .= ucfirst($key) . ': ' . $row[$key] . "\n";
    }
    $ok = true;
    $deliveries = [
        ['address'=>$env['MAIL_TO'], 'column'=>'mailed_to_at', 'customer'=>false],
        ['address'=>$row['email'], 'column'=>'acknowledged_at', 'customer'=>true],
    ];
    foreach ($deliveries as $delivery) {
        $column = $delivery['column'];
        if ($row[$column] !== null) continue;
        try {
            $mail = new PHPMailer(true);
            $mail->isSMTP();
            $mail->Host = $env['SMTP_HOST'];
            $mail->Port = (int)$env['SMTP_PORT'];
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
            $mail->SMTPAuth = true;
            $mail->Username = $env['SMTP_USERNAME'];
            $mail->Password = $env['SMTP_PASSWORD'];
            $mail->Timeout = 8;
            $mail->CharSet = 'UTF-8';
            $mail->setFrom($env['SMTP_USERNAME'], 'Samudra Safety Solutions');
            if ($delivery['customer']) {
                acknowledgement($mail, $row);
            } else {
                $mail->addReplyTo($row['email'], $row['name']);
                $mail->addAddress($delivery['address']);
                $mail->Subject = sprintf('Marine enquiry SSS-%06d - %s', $id, $row['category']);
                $mail->Body = $body;
            }
            if ($deliver) {
                $deliver($mail);
            } else {
                $mail->send();
            }
            $db->prepare("UPDATE contact_enquiries SET $column = UTC_TIMESTAMP() WHERE id = ?")->execute([$id]);
        } catch (Throwable $e) {
            if ($deliver === null) {
                error_log("Contact delivery failed for #$id ({$delivery['column']})");
            }
            $ok = false;
        }
    }
    return $ok;
}

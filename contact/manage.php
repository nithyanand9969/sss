<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
require __DIR__ . '/backend.php';
try {
    $env = config();
} catch (RuntimeException $error) {
    fwrite(STDERR, $error->getMessage() . PHP_EOL);
    exit(1);
}
$db = database($env);
if (($argv[1] ?? '') === 'setup') {
    $db->exec(file_get_contents(__DIR__ . '/schema.sql'));
    if (!$db->query("SHOW COLUMNS FROM contact_enquiries LIKE 'acknowledged_at'")->fetch()) {
        $db->exec('ALTER TABLE contact_enquiries ADD COLUMN acknowledged_at DATETIME NULL');
    }
    echo "Contact table ready.\n";
} elseif (($argv[1] ?? '') === 'retry' && ctype_digit($argv[2] ?? '')) {
    exit(sendEnquiryEmails($db, $env, (int)$argv[2]) ? 0 : 1);
} else {
    exit("Usage: php manage.php setup | retry ID\n");
}

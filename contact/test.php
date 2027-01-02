<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
require __DIR__ . '/backend.php';
$input = ['Name'=>'Test','Email'=>'test@example.org','Category'=>'Marine Services','Requirements'=>'Inspection'];
foreach ([['Name'=>' '],['Email'=>'bad'],['Category'=>'unknown'],['Phone'=>[]],
          ['Name'=>"Bad\nHeader"],['Requirements'=>str_repeat('a',4001)]] as $bad) {
    try {
        validateEnquiry($bad + $input);
        throw new RuntimeException('Invalid input accepted');
    } catch (InvalidArgumentException $e) {}
}
$db = new PDO('sqlite::memory:');
$db->exec('CREATE TABLE contact_enquiries (id INTEGER PRIMARY KEY, name, company, email, phone,
    vessel, category, requirements, source_hash, created_at DEFAULT CURRENT_TIMESTAMP, mailed_to_at, acknowledged_at)');
$db->sqliteCreateFunction('UTC_TIMESTAMP', fn()=>gmdate('Y-m-d H:i:s'));
$id = saveEnquiry($db, validateEnquiry(['Name'=>'Test <Customer>'] + $input), 'test');
$env = ['MAIL_TO'=>'a@example.org','SMTP_HOST'=>'example.org',
    'SMTP_PORT'=>465,'SMTP_USERNAME'=>'service@example.org','SMTP_PASSWORD'=>'fake'];
$attempts = [];
$receipt = null;
$fake = function($mail) use (&$attempts, &$receipt) {
    $attempts[] = $mail->getToAddresses()[0][0];
    if (end($attempts) === 'test@example.org') $receipt = $mail;
    if (count($attempts) === 1) throw new RuntimeException('Simulated outage');
};
if (sendEnquiryEmails($db,$env,$id,$fake) || !sendEnquiryEmails($db,$env,$id,$fake)
    || $attempts !== ['a@example.org','test@example.org','a@example.org']) {
    throw new RuntimeException('Delivery tracking failed');
}
if (!$receipt || !$receipt->preSend() || count($receipt->getAllRecipientAddresses()) !== 1
    || !str_contains($receipt->Body, 'Test &lt;Customer&gt;')
    || !str_contains($receipt->Body, 'images/logo.jpeg')
    || !str_contains($receipt->AltBody, 'SSS-000001')
    || !str_contains($receipt->Body, 'Marine Services')
    || str_contains($receipt->Body, 'Inspection')) {
    throw new RuntimeException('Customer acknowledgement failed');
}
for ($n=0;$n<4;$n++) saveEnquiry($db,validateEnquiry($input),'test');
try {
    saveEnquiry($db,validateEnquiry($input),'test');
    throw new RuntimeException('Limit not enforced');
} catch (OverflowException $e) {}
echo "Validation, persistence, delivery tracking, retry and rate limit passed.\n";

<?php

class EmailHelper {
    private $pdo;
    private $settings = [];

    public function __construct($pdo) {
        $this->pdo = $pdo;
        $this->loadSettings();
    }

    private function loadSettings() {
        // Optionally get store name from db, or fallback to default
        $stmt = $this->pdo->query("SELECT setting_key, setting_value FROM site_settings WHERE setting_key = 'store_name'");
        while ($row = $stmt->fetch(\PDO::FETCH_ASSOC)) {
            $this->settings[$row['setting_key']] = $row['setting_value'];
        }
    }

    public function send($toEmail, $toName, $subject, $body, $isHtml = true) {
        $fromEmail = 'noreply@underpure.com';
        $fromName = $this->settings['store_name'] ?? 'UnderPure Store';

        $headers = "MIME-Version: 1.0" . "\r\n";
        if ($isHtml) {
            $headers .= "Content-type:text/html;charset=UTF-8" . "\r\n";
        } else {
            $headers .= "Content-type:text/plain;charset=UTF-8" . "\r\n";
        }
        $headers .= "From: " . $fromName . " <" . $fromEmail . ">" . "\r\n";

        $isLocalhost = in_array($_SERVER['HTTP_HOST'] ?? '', ['localhost', '127.0.0.1']) || (isset($_SERVER['SERVER_NAME']) && in_array($_SERVER['SERVER_NAME'], ['localhost', '127.0.0.1']));
        $mailSent = @mail($toEmail, $subject, $body, $headers);

        if ($mailSent || $isLocalhost) {
            return true;
        } else {
            error_log("EmailHelper Error: PHP mail() failed to send email to " . $toEmail);
            return false;
        }
    }
}

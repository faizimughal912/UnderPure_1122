<?php
require_once __DIR__ . '/env.php';
Env::load(__DIR__ . '/../.env');

class Database {
    private $host;
    private $db_name;
    private $username;
    private $password;
    private $port_primary;
    private $port_fallback;
    
    public $conn;

    public function __construct() {
        $this->host = $_ENV['DB_HOST'] ?? "127.0.0.1";
        $this->db_name = $_ENV['DB_NAME'] ?? "underpure_new";
        $this->username = $_ENV['DB_USER'] ?? "root";
        $this->password = $_ENV['DB_PASS'] ?? "";
        $this->port_primary = $_ENV['DB_PORT_PRIMARY'] ?? "24556";
        $this->port_fallback = $_ENV['DB_PORT_FALLBACK'] ?? "3306";
    }

    public function getConnection() {
        $this->conn = null;
        try {
            // 1. Try connecting with primary port and main credentials
            $this->conn = new PDO("mysql:host=" . $this->host . ";port=" . $this->port_primary . ";dbname=" . $this->db_name, $this->username, $this->password);
            $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            $this->conn->exec("set names utf8");
            return $this->conn;
        } catch(PDOException $exception) {
            try {
                // 2. Try connecting with primary port and local credentials
                $localUser = $_ENV['DB_USER_LOCAL'] ?? "root";
                $localPass = $_ENV['DB_PASS_LOCAL'] ?? "";
                $localDb = $_ENV['DB_NAME_LOCAL'] ?? $this->db_name;
                $this->conn = new PDO("mysql:host=" . $this->host . ";port=" . $this->port_primary . ";dbname=" . $localDb, $localUser, $localPass);
                $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
                $this->conn->exec("set names utf8");
                return $this->conn;
            } catch(PDOException $primaryLocalException) {
                try {
                    // 3. Try connecting with fallback port and local credentials
                    $localDb = $_ENV['DB_NAME_LOCAL'] ?? $this->db_name;
                    $this->conn = new PDO("mysql:host=" . $this->host . ";port=" . $this->port_fallback . ";dbname=" . $localDb, $localUser, $localPass);
                    $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
                    $this->conn->exec("set names utf8");
                    return $this->conn;
                } catch(PDOException $fallbackException) {
                    echo json_encode(["error" => "Database Connection Error: " . $fallbackException->getMessage()]);
                    exit;
                }
            }
        }
    }
}
?>

<?php
// Enable output compression (gzip) to drastically reduce API payload size
if (substr_count($_SERVER['HTTP_ACCEPT_ENCODING'] ?? '', 'gzip')) {
    ob_start("ob_gzhandler");
} else {
    ob_start();
}

// CORS Headers
$allowed_origins = [
    "http://localhost:5173", // Local testing
    "https://www.underpure.com", // Live domain
    "https://underpure.com" // Live domain without www
];

$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
if (
    in_array($origin, $allowed_origins) || 
    preg_match('/^https?:\/\/localhost(:\d+)?$/', $origin) || 
    preg_match('/^https?:\/\/127\.0\.0\.1(:\d+)?$/', $origin)
) {
    header("Access-Control-Allow-Origin: " . $origin);
} else {
    // Default fallback
    header("Access-Control-Allow-Origin: *");
}

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET,POST,PUT,DELETE,OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-HTTP-Method-Override, Cache-Control, Pragma, Expires");
header("Access-Control-Allow-Credentials: true");

// Enable caching for GET requests to improve performance (LiteSpeed/Cloudflare edge caching)
if ($_SERVER["REQUEST_METHOD"] === "GET" && !isset($_SERVER['HTTP_AUTHORIZATION'])) {
    // Cache public GET requests for 2 minutes (120 seconds)
    header("Cache-Control: public, max-age=120");
} else {
    header("Cache-Control: no-cache, no-store, must-revalidate");
}


// Handle Preflight OPTIONS Request
if ($_SERVER["REQUEST_METHOD"] == "OPTIONS") {
    http_response_code(200);
    exit();
}

// 1. Establish PDO Connection
require_once __DIR__ . "/config/db.php";

// Apni actual Database class se connection banayen
$database = new Database();
$pdo = $database->getConnection();

if (!$pdo) {
    http_response_code(500);
    echo json_encode(["error" => "Database connection failed"]);
    exit();
}

// --- AUTO REPAIR DB ---
try {
    // 1. users fix
    $cols = $pdo->query("DESCRIBE users")->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('google_id', $cols)) $pdo->exec("ALTER TABLE users ADD COLUMN google_id VARCHAR(255) DEFAULT NULL");
    if (!in_array('is_admin', $cols)) $pdo->exec("ALTER TABLE users ADD COLUMN is_admin BOOLEAN DEFAULT FALSE");
    if (!in_array('otp_code', $cols)) $pdo->exec("ALTER TABLE users ADD COLUMN otp_code VARCHAR(10) DEFAULT NULL");
    if (!in_array('is_vip', $cols)) $pdo->exec("ALTER TABLE users ADD COLUMN is_vip BOOLEAN DEFAULT FALSE");
    if (!in_array('phone', $cols)) $pdo->exec("ALTER TABLE users ADD COLUMN phone VARCHAR(255) DEFAULT NULL");
    if (!in_array('vip_privileges', $cols)) $pdo->exec("ALTER TABLE users ADD COLUMN vip_privileges TEXT DEFAULT NULL");

    // 2. products fix
    $pcols = $pdo->query("DESCRIBE products")->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('category_id', $pcols)) $pdo->exec("ALTER TABLE products ADD COLUMN category_id INT DEFAULT NULL");
    if (!in_array('category_ids', $pcols)) $pdo->exec("ALTER TABLE products ADD COLUMN category_ids TEXT DEFAULT NULL");
    if (!in_array('stock_count', $pcols)) $pdo->exec("ALTER TABLE products ADD COLUMN stock_count INT DEFAULT 0");
    if (!in_array('low_stock_threshold', $pcols)) $pdo->exec("ALTER TABLE products ADD COLUMN low_stock_threshold INT DEFAULT 5");
    if (!in_array('badge', $pcols)) {
        $pdo->exec("ALTER TABLE products ADD COLUMN badge TEXT DEFAULT NULL");
    } else {
        // Upgrade existing badge column to TEXT to support unlimited badges without truncation
        $pdo->exec("ALTER TABLE products MODIFY COLUMN badge TEXT DEFAULT NULL");
    }
    if (!in_array('sizes', $pcols)) $pdo->exec("ALTER TABLE products ADD COLUMN sizes LONGTEXT DEFAULT NULL");
    if (!in_array('colors', $pcols)) $pdo->exec("ALTER TABLE products ADD COLUMN colors LONGTEXT DEFAULT NULL");
    if (!in_array('inventory', $pcols)) $pdo->exec("ALTER TABLE products ADD COLUMN inventory LONGTEXT DEFAULT NULL");
    if (!in_array('featured', $pcols)) $pdo->exec("ALTER TABLE products ADD COLUMN featured BOOLEAN DEFAULT FALSE");
    if (!in_array('original_price', $pcols)) $pdo->exec("ALTER TABLE products ADD COLUMN original_price DECIMAL(10,2) DEFAULT NULL");

    // 2.1 categories fix
    $ccols = $pdo->query("DESCRIBE categories")->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('parent_id', $ccols)) $pdo->exec("ALTER TABLE categories ADD COLUMN parent_id INT DEFAULT NULL");
    if (!in_array('size_class_id', $ccols)) $pdo->exec("ALTER TABLE categories ADD COLUMN size_class_id INT DEFAULT NULL");
    if (!in_array('sub_label', $ccols)) $pdo->exec("ALTER TABLE categories ADD COLUMN sub_label VARCHAR(255) DEFAULT NULL");
    if (!in_array('image_url', $ccols)) $pdo->exec("ALTER TABLE categories ADD COLUMN image_url VARCHAR(255) DEFAULT NULL");
    if (!in_array('priority', $ccols)) $pdo->exec("ALTER TABLE categories ADD COLUMN priority INT DEFAULT 0");

    // 3. Create missing tables
    $pdo->exec("CREATE TABLE IF NOT EXISTS site_settings (id INT AUTO_INCREMENT PRIMARY KEY, setting_key VARCHAR(255) UNIQUE, setting_value LONGTEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)");
    
    // Ensure UNIQUE constraint on setting_key if it's missing
    try {
        $pdo->exec("ALTER TABLE site_settings ADD UNIQUE (setting_key)");
    } catch (Exception $e) {}

    // Check if we need to upgrade to LONGTEXT
    try {
        $s_cols = $pdo->query("SHOW COLUMNS FROM site_settings LIKE 'setting_value'")->fetch();
        if ($s_cols && strtolower($s_cols['Type']) !== 'longtext') {
            $pdo->exec("ALTER TABLE site_settings MODIFY COLUMN setting_value LONGTEXT");
        }
    } catch (Exception $e) {}

    $pdo->exec("CREATE TABLE IF NOT EXISTS product_images (id INT AUTO_INCREMENT PRIMARY KEY, product_id INT NOT NULL, image_url TEXT NOT NULL, color VARCHAR(50), is_primary BOOLEAN DEFAULT FALSE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)");
    $pdo->exec("CREATE TABLE IF NOT EXISTS size_classes (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) NOT NULL, sizes TEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)");
    
    // Badges Table and Prepopulation
    $pdo->exec("CREATE TABLE IF NOT EXISTS badges (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    try {
        $count = (int)$pdo->query("SELECT COUNT(*) FROM badges")->fetchColumn();
        if ($count === 0) {
            $defaultBadges = ["NEW", "SALE", "EXCLUSIVE", "BESTSELLER", "TRENDING", "LIMITED EDITION", "CLEARANCE", "ESSENTIAL", "HOT"];
            $stmtInsert = $pdo->prepare("INSERT IGNORE INTO badges (name) VALUES (?)");
            foreach ($defaultBadges as $badgeName) {
                $stmtInsert->execute([$badgeName]);
            }

            // Scan products for any existing badges and add them to the badges table
            $prodBadgesStmt = $pdo->query("SELECT DISTINCT badge FROM products WHERE badge IS NOT NULL AND badge != ''");
            $prodBadges = $prodBadgesStmt->fetchAll(PDO::FETCH_COLUMN);
            foreach ($prodBadges as $badgeStr) {
                $parts = explode(',', $badgeStr);
                foreach ($parts as $p) {
                    $pClean = strtoupper(trim($p));
                    if (!empty($pClean)) {
                        $stmtInsert->execute([$pClean]);
                    }
                }
            }
        }
    } catch (Exception $e) {
        error_log("Failed to prepopulate badges: " . $e->getMessage());
    }

    // Create reviews, notifications, and user_notifications tables
    $pdo->exec("CREATE TABLE IF NOT EXISTS reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        product_id INT NULL,
        rating INT NOT NULL,
        comment TEXT NULL,
        media_url VARCHAR(512) NULL,
        media_type ENUM('image', 'video') NULL,
        is_disabled TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $revCols = $pdo->query("DESCRIBE reviews")->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('is_disabled', $revCols)) $pdo->exec("ALTER TABLE reviews ADD COLUMN is_disabled TINYINT(1) DEFAULT 0 AFTER media_type");

    $pdo->exec("CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) NOT NULL DEFAULT 'general',
        link VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS user_notifications (
        user_id INT NOT NULL,
        notification_id INT NOT NULL,
        is_read BOOLEAN DEFAULT FALSE,
        read_at TIMESTAMP NULL,
        PRIMARY KEY (user_id, notification_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    
    // Orders table fix
    $pdo->exec("CREATE TABLE IF NOT EXISTS orders (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT DEFAULT NULL, shipping_name VARCHAR(255), shipping_email VARCHAR(255), shipping_phone VARCHAR(50), shipping_address TEXT, shipping_city VARCHAR(100), shipping_zip VARCHAR(20), total DECIMAL(10,2) NOT NULL DEFAULT 0.00, status VARCHAR(50) DEFAULT 'pending', tracking_number VARCHAR(100), courier_status TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)");
    $ocols = $pdo->query("DESCRIBE orders")->fetchAll(PDO::FETCH_COLUMN);
    
    // Ensure user_id is NULLable for guests
    $pdo->exec("ALTER TABLE orders MODIFY COLUMN user_id INT DEFAULT NULL");

    // Add missing columns
    if (!in_array('shipping_email', $ocols)) $pdo->exec("ALTER TABLE orders ADD COLUMN shipping_email VARCHAR(255) AFTER shipping_name");
    
    // Rename total_amount to total if total is missing and total_amount exists
    if (!in_array('total', $ocols) && in_array('total_amount', $ocols)) {
        $pdo->exec("ALTER TABLE orders CHANGE total_amount total DECIMAL(10,2) NOT NULL DEFAULT 0.00");
    } elseif (!in_array('total', $ocols)) {
        $pdo->exec("ALTER TABLE orders ADD COLUMN total DECIMAL(10,2) NOT NULL DEFAULT 0.00");
    }
    
    // Ensure all columns are present
    if (!in_array('tracking_number', $ocols)) $pdo->exec("ALTER TABLE orders ADD COLUMN tracking_number VARCHAR(100)");
    if (!in_array('courier_status', $ocols)) $pdo->exec("ALTER TABLE orders ADD COLUMN courier_status TEXT");
    if (!in_array('status', $ocols)) $pdo->exec("ALTER TABLE orders ADD COLUMN status VARCHAR(50) DEFAULT 'pending'");

    // Order Items table fix
    $pdo->exec("CREATE TABLE IF NOT EXISTS order_items (id INT AUTO_INCREMENT PRIMARY KEY, order_id INT NOT NULL, product_id INT DEFAULT NULL, product_name VARCHAR(255), color VARCHAR(50), size VARCHAR(50), quantity INT NOT NULL DEFAULT 1, price DECIMAL(10,2) NOT NULL DEFAULT 0.00, FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE)");
    $oicols = $pdo->query("DESCRIBE order_items")->fetchAll(PDO::FETCH_COLUMN);
    
    // Ensure product_id is NULLable
    $pdo->exec("ALTER TABLE order_items MODIFY COLUMN product_id INT DEFAULT NULL");
    
    if (!in_array('color', $oicols)) $pdo->exec("ALTER TABLE order_items ADD COLUMN color VARCHAR(50)");
    if (!in_array('size', $oicols)) $pdo->exec("ALTER TABLE order_items ADD COLUMN size VARCHAR(50)");

    // Promotions table category_id fix
    $cols_promo = $pdo->query("DESCRIBE promotions")->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('category_id', $cols_promo)) {
        $pdo->exec("ALTER TABLE promotions ADD COLUMN category_id INT DEFAULT NULL");
    }

    // Orders table promo_code & discount fix
    if (!in_array('promo_code', $ocols)) {
        $pdo->exec("ALTER TABLE orders ADD COLUMN promo_code VARCHAR(50) DEFAULT NULL");
    }
    if (!in_array('discount', $ocols)) {
        $pdo->exec("ALTER TABLE orders ADD COLUMN discount DECIMAL(10,2) DEFAULT 0.00");
    }
} catch (Exception $e) {
    error_log("Database Repair Error: " . $e->getMessage());
}
// --- END REPAIR ---

// 2. Includes
require_once __DIR__ . "/middleware/auth.php";
require_once __DIR__ . "/controllers/auth/AuthController.php";
require_once __DIR__ . "/controllers/products/ProductController.php";
require_once __DIR__ . "/controllers/admin/AnalyticsController.php";
require_once __DIR__ . "/controllers/wishlist/WishlistController.php";
require_once __DIR__ . "/controllers/admin/CustomerController.php";
require_once __DIR__ . "/controllers/settings/SettingsController.php";
require_once __DIR__ . "/controllers/admin/PromotionController.php";
require_once __DIR__ . "/controllers/categories/CategoryController.php";
require_once __DIR__ . "/controllers/orders/OrderController.php";
require_once __DIR__ . "/controllers/inventory/SizeClassController.php";
require_once __DIR__ . "/controllers/ImageUploadController.php";
require_once __DIR__ . "/controllers/badges/BadgeController.php";

// 3. Routing
$requestUri = parse_url($_SERVER["REQUEST_URI"], PHP_URL_PATH);

// Support HTTP Method Override for servers that restrict PUT/DELETE requests
$methodOverrideHeader = '';
if (isset($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'])) {
    $methodOverrideHeader = $_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'];
} elseif (function_exists('getallheaders')) {
    $headers = getallheaders();
    $methodOverrideHeader = isset($headers['X-HTTP-Method-Override']) ? $headers['X-HTTP-Method-Override'] : (isset($headers['x-http-method-override']) ? $headers['x-http-method-override'] : '');
}

if ($_SERVER["REQUEST_METHOD"] === "POST" && !empty($methodOverrideHeader)) {
    $_SERVER["REQUEST_METHOD"] = strtoupper($methodOverrideHeader);
} elseif ($_SERVER["REQUEST_METHOD"] === "POST" && isset($_REQUEST['_method'])) {
    $_SERVER["REQUEST_METHOD"] = strtoupper($_REQUEST['_method']);
}
$method = $_SERVER["REQUEST_METHOD"];

// Strip common prefixes (e.g., if hosted at /api)
$uri = str_replace("/api", "", $requestUri);
$basePath = dirname($_SERVER["SCRIPT_NAME"]);

if (strpos($uri, $basePath) === 0) {
    $uri = substr($uri, strlen($basePath));
}

$uri = ltrim($uri, "/");
if (strpos($uri, "index.php/") === 0) {
    $uri = substr($uri, 10);
} elseif ($uri === "index.php") {
    $uri = "";
}

$uri = "/" . ltrim($uri, "/"); // Ensure it starts with a slash

// Initialize Controllers
$authController = new AuthController($pdo);
$productController = new ProductController($pdo);
$analyticsController = new AnalyticsController($pdo);
$wishlistController = new WishlistController($pdo);
$customerController = new CustomerController($pdo);
$settingsController = new SettingsController($pdo);
$promotionController = new PromotionController($pdo);
$categoryController = new CategoryController($pdo);
$orderController = new OrderController($pdo);
$sizeClassController = new SizeClassController($pdo);
$badgeController = new BadgeController($pdo);

// Helper for dynamic route matching (e.g. /wishlist/1)
function routeMatch($pattern, $uri, &$matches) {
    return preg_match("#^" . $pattern . "$#", $uri, $matches);
}

// 4. Endpoints
switch (true) {
    // --- AUTH ROUTES ---
    case ($uri === "/auth/register" && $method === "POST"):
        $authController->register();
        break;
        
    case ($uri === "/auth/login" && $method === "POST"):
        $authController->login();
        break;

    case ($uri === "/auth/google" && $method === "POST"):
        $authController->googleLogin();
        break;
        
    case ($uri === "/auth/me" && $method === "GET"):
        authMiddleware();
        $authController->me();
        break;

    case ($uri === "/auth/forgot-password" && $method === "POST"):
        $authController->forgotPassword();
        break;

    case ($uri === "/auth/reset-password" && $method === "POST"):
        $authController->resetPassword();
        break;

    // --- UPLOAD ROUTES ---
    case ($uri === "/upload/image" && $method === "POST"):
        authMiddleware();
        echo ImageUploadController::upload($pdo);
        break;

    // --- PRODUCT ROUTES ---
    case ($uri === "/products" && $method === "GET"):
        $productController->index();
        break;
    case (routeMatch("/products/([a-zA-Z0-9-]+)", $uri, $matches) && $method === "GET"):
        $productController->show($matches[1]);
        break;
    case ($uri === "/products" && $method === "POST"):
        authMiddleware();
        $productController->create();
        break;
    case (routeMatch("/products/([0-9]+)", $uri, $matches) && $method === "PUT"):
        authMiddleware();
        $productController->update($matches[1]);
        break;
    case (routeMatch("/products/([0-9]+)", $uri, $matches) && $method === "DELETE"):
        authMiddleware();
        $productController->delete($matches[1]);
        break;

    // --- CATEGORY ROUTES ---
    case ($uri === "/categories" && $method === "GET"):
        $categoryController->index();
        break;
    case ($uri === "/categories" && $method === "POST"):
        authMiddleware();
        $categoryController->create();
        break;
    case (routeMatch("/categories/([0-9]+)", $uri, $matches) && $method === "PUT"):
        authMiddleware();
        $categoryController->update($matches[1]);
        break;
    case (routeMatch("/categories/([0-9]+)", $uri, $matches) && $method === "DELETE"):
        authMiddleware();
        $categoryController->delete($matches[1]);
        break;

    // --- WISHLIST ROUTES ---
    case ($uri === "/wishlist" && $method === "GET"):
        authMiddleware();
        $wishlistController->index();
        break;
    case (routeMatch("/wishlist/([0-9]+)", $uri, $matches) && $method === "POST"):
        authMiddleware();
        $wishlistController->add($matches[1]);
        break;
    case (routeMatch("/wishlist/([0-9]+)", $uri, $matches) && $method === "DELETE"):
        authMiddleware();
        $wishlistController->remove($matches[1]);
        break;

    // --- SETTINGS ROUTES ---
    case ($uri === "/settings" && $method === "GET"):
        $settingsController->index();
        break;
    case ($uri === "/settings" && $method === "PUT"):
        authMiddleware();
        $settingsController->update();
        break;

    // --- CHECKOUT/ORDERS ROUTES ---
    case ($uri === "/checkout" && $method === "POST"):
        $orderController->checkout();
        break;
    case ($uri === "/orders" && $method === "GET"):
        authMiddleware();
        $orderController->getUserOrders();
        break;
    case (routeMatch("/orders/([0-9]+)", $uri, $matches) && $method === "PUT"):
        authMiddleware();
        $orderController->updateOrderStatus($matches[1]);
        break;
    case (routeMatch("/orders/([0-9]+)/accept", $uri, $matches) && $method === "POST"):
        authMiddleware();
        $orderController->acceptOrder($matches[1]);
        break;
    case (routeMatch("/orders/([0-9]+)/cancel", $uri, $matches) && $method === "POST"):
        authMiddleware();
        $orderController->cancelOrder($matches[1]);
        break;
    case ($uri === "/orders/sync-postex" && $method === "POST"):
        authMiddleware();
        $orderController->syncPostExStatuses();
        break;
    case (routeMatch("/orders/([0-9]+)/track", $uri, $matches) && $method === "GET"):
        authMiddleware();
        $orderController->trackOrder($matches[1]);
        break;
    case ($uri === "/checkout/validate-promo" && $method === "POST"):
        $promotionController->validatePromo();
        break;

    // --- DEBUG ROUTE ---
    case ($uri === "/debug-db" && $method === "GET"):
        $tables = ['orders', 'order_items', 'products', 'site_settings', 'categories'];
        $debug = [];
        foreach ($tables as $t) {
            try {
                $stmt = $pdo->query("SELECT * FROM $t LIMIT 10");
                $debug[$t]['data'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
                $debug[$t]['schema'] = $pdo->query("DESCRIBE $t")->fetchAll(PDO::FETCH_ASSOC);
            } catch (Exception $e) {
                $debug[$t] = "Error: " . $e->getMessage();
            }
        }
        echo json_encode($debug);
        break;

    // --- ADMIN ROUTES ---
    case ($uri === "/admin/stats" && $method === "GET"):
        authMiddleware();
        $analyticsController->stats();
        break;
    case ($uri === "/admin/customers" && $method === "GET"):
        authMiddleware();
        $customerController->index();
        break;
    case ($uri === "/admin/customers/promote" && $method === "POST"):
        authMiddleware();
        $customerController->promote();
        break;
    case ($uri === "/admin/customers/update-vip" && $method === "POST"):
        authMiddleware();
        $customerController->updateVip();
        break;
    case ($uri === "/admin/promotions" && $method === "GET"):
        authMiddleware();
        $promotionController->index();
        break;
    case ($uri === "/admin/promotions" && $method === "POST"):
        authMiddleware();
        $promotionController->create();
        break;
    case (routeMatch("/admin/promotions/([0-9]+)", $uri, $matches) && $method === "PUT"):
        authMiddleware();
        $promotionController->update($matches[1]);
        break;
    case (routeMatch("/admin/promotions/([0-9]+)", $uri, $matches) && $method === "DELETE"):
        authMiddleware();
        $promotionController->delete($matches[1]);
        break;

    // --- SIZE CLASS ROUTES ---
    case ($uri === "/size-classes" && $method === "GET"):
        $sizeClassController->index();
        break;
    case ($uri === "/size-classes" && $method === "POST"):
        authMiddleware();
        $sizeClassController->create();
        break;
    case (routeMatch("/size-classes/([0-9]+)", $uri, $matches) && $method === "PUT"):
        authMiddleware();
        $sizeClassController->update($matches[1]);
        break;
    case (routeMatch("/size-classes/([0-9]+)", $uri, $matches) && $method === "DELETE"):
        authMiddleware();
        $sizeClassController->delete($matches[1]);
        break;

    // --- BADGE ROUTES ---
    case ($uri === "/badges" && $method === "GET"):
        $badgeController->index();
        break;
    case ($uri === "/admin/badges" && $method === "POST"):
        authMiddleware();
        $badgeController->create();
        break;
    case (routeMatch("/admin/badges/([0-9]+)", $uri, $matches) && $method === "PUT"):
        authMiddleware();
        $badgeController->update($matches[1]);
        break;
    case (routeMatch("/admin/badges/([0-9]+)", $uri, $matches) && $method === "DELETE"):
        authMiddleware();
        $badgeController->delete($matches[1]);
        break;

    // --- ADMIN REVIEWS ROUTES ---
    case ($uri === "/admin/reviews" && $method === "GET"):
        require_once __DIR__ . "/controllers/reviews/admin_reviews.php";
        break;
    case (routeMatch("/admin/reviews/([0-9]+)/toggle", $uri, $matches) && $method === "POST"):
        require_once __DIR__ . "/controllers/reviews/admin_reviews.php";
        break;
    case (routeMatch("/admin/reviews/([0-9]+)", $uri, $matches) && $method === "DELETE"):
        require_once __DIR__ . "/controllers/reviews/admin_reviews.php";
        break;

    // --- REVIEWS ROUTES ---
    case ($uri === "/reviews" && ($method === "GET" || $method === "POST" || $method === "DELETE")):
        require_once __DIR__ . "/controllers/reviews/reviews.php";
        break;
    case (routeMatch("/reviews/([0-9]+)", $uri, $matches) && ($method === "GET" || $method === "POST" || $method === "DELETE")):
        require_once __DIR__ . "/controllers/reviews/reviews.php";
        break;

    // --- IN-APP NOTIFICATIONS ROUTES ---
    case ($uri === "/notifications" && ($method === "GET" || $method === "POST")):
        require_once __DIR__ . "/controllers/notifications/notifications.php";
        break;

    // --- DEFAULT 404 ---
    default:
        http_response_code(404);
        echo json_encode(["error" => "API endpoint not found", "path" => $uri]);
        break;
}
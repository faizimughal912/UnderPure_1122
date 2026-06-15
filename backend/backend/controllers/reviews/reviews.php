<?php
// Product Reviews API - users product aur overall service par review aur rating de sakte hain
// GET = reviews fetch karna, POST = review add/update karna (supporting Cloudinary image/video)
require_once __DIR__ . '/../../config/db.php';

// Database connection
$db = new Database();
$conn = $db->getConnection();

$method = $_SERVER['REQUEST_METHOD'];

// Robust URL parsing to extract product ID dynamically from any sub-path depth
$requestUri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$pathParts = explode('/', $requestUri);
$reviewsIndex = array_search('reviews', $pathParts);
$productId = ($reviewsIndex !== false && isset($pathParts[$reviewsIndex + 1]) && is_numeric($pathParts[$reviewsIndex + 1])) 
    ? (int)$pathParts[$reviewsIndex + 1] 
    : null;

try {
    switch ($method) {

        // ===== GET - Reviews fetch karna (Public - koi bhi dekh sakta hai) =====
        case 'GET':
            $isOverall = isset($_GET['type']) && $_GET['type'] === 'overall';
            
            if ($isOverall) {
                // Fetch overall service reviews
                $query = "SELECT r.id, r.user_id, r.rating, r.comment, r.media_url, r.media_type, r.created_at, u.name as user_name
                          FROM reviews r
                          JOIN users u ON r.user_id = u.id
                          WHERE r.product_id IS NULL AND r.is_disabled = 0
                          ORDER BY r.created_at DESC";
                $stmt = $conn->prepare($query);
                $stmt->execute();
                $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
                
                echo json_encode([
                    "success" => true,
                    "reviews" => $reviews
                ]);
                exit;
            }

            if (!$productId) {
                // Fetch top global reviews (only overall service reviews with rating >= 4)
                $query = "SELECT r.id, r.user_id, r.rating, r.comment, r.media_url, r.media_type, r.created_at, u.name as user_name, p.name as product_name, p.slug as product_slug, 
                          (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id AND pi.is_primary = 1 LIMIT 1) as product_image
                          FROM reviews r
                          JOIN users u ON r.user_id = u.id
                          LEFT JOIN products p ON r.product_id = p.id
                          WHERE r.product_id IS NULL AND r.rating >= 4 AND r.comment IS NOT NULL AND r.comment != '' AND r.is_disabled = 0
                          ORDER BY r.created_at DESC LIMIT 8";
                $stmt = $conn->prepare($query);
                $stmt->execute();
                $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
                
                echo json_encode([
                    "success" => true,
                    "reviews" => $reviews
                ]);
                exit;
            }

            // Reviews fetch karna with user name
            $query = "SELECT r.id, r.user_id, r.rating, r.comment, r.media_url, r.media_type, r.created_at, u.name as user_name
                      FROM reviews r
                      JOIN users u ON r.user_id = u.id
                      WHERE r.product_id = :pid AND r.is_disabled = 0
                      ORDER BY (r.media_url IS NOT NULL) DESC, r.created_at DESC";
            $stmt = $conn->prepare($query);
            $stmt->bindParam(':pid', $productId, PDO::PARAM_INT);
            $stmt->execute();
            $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Average rating calculate karna
            $avgQuery = "SELECT COALESCE(AVG(rating), 0) as avg_rating, COUNT(*) as total_reviews 
                         FROM reviews WHERE product_id = :pid AND is_disabled = 0";
            $avgStmt = $conn->prepare($avgQuery);
            $avgStmt->bindParam(':pid', $productId, PDO::PARAM_INT);
            $avgStmt->execute();
            $stats = $avgStmt->fetch(PDO::FETCH_ASSOC);

            // Rating distribution (kitne 5 star, kitne 4 star, etc.)
            $distQuery = "SELECT rating, COUNT(*) as count FROM reviews WHERE product_id = :pid AND is_disabled = 0 GROUP BY rating ORDER BY rating DESC";
            $distStmt = $conn->prepare($distQuery);
            $distStmt->bindParam(':pid', $productId, PDO::PARAM_INT);
            $distStmt->execute();
            $distribution = $distStmt->fetchAll(PDO::FETCH_ASSOC);

            echo json_encode([
                "success" => true,
                "product_id" => $productId,
                "avg_rating" => round((float)$stats['avg_rating'], 1),
                "total_reviews" => (int)$stats['total_reviews'],
                "rating_distribution" => $distribution,
                "reviews" => $reviews
            ]);
            break;

        // ===== POST - Nayi review add karna or update karna (Login required) =====
        case 'POST':
            // Authentication check
            require_once __DIR__ . '/../../middleware/auth.php';
            authMiddleware();
            $userId = $_REQUEST['user']['id'];

            $data = json_decode(file_get_contents("php://input"), true);

            $rating = isset($data['rating']) ? (int)$data['rating'] : 0;
            $comment = isset($data['comment']) ? trim($data['comment']) : null;
            $reviewProductId = isset($data['product_id']) && $data['product_id'] !== 'overall' && (int)$data['product_id'] > 0 ? (int)$data['product_id'] : null;

            // Validation
            if (empty($rating)) {
                http_response_code(400);
                echo json_encode(["error" => "Rating is required."]);
                exit;
            }

            if ($rating < 1 || $rating > 5) {
                http_response_code(400);
                echo json_encode(["error" => "Rating must be between 1 and 5 stars."]);
                exit;
            }

            if ($reviewProductId) {
                // Check if product exists
                $checkProduct = "SELECT id FROM products WHERE id = :pid";
                $checkStmt = $conn->prepare($checkProduct);
                $checkStmt->bindParam(':pid', $reviewProductId, PDO::PARAM_INT);
                $checkStmt->execute();

                if ($checkStmt->rowCount() === 0) {
                    http_response_code(404);
                    echo json_encode(["error" => "Product not found."]);
                    exit;
                }
            }

            // Cloudinary Media Upload (supports Image and Video!)
            $mediaUrl = null;
            $mediaType = null;
            if (!empty($data['media']) && !empty($data['media_type'])) {
                set_time_limit(300); // 5 minutes execution limit for large uploads
                require_once __DIR__ . '/../../helpers/CloudinaryHelper.php';
                $resourceType = ($data['media_type'] === 'video') ? 'video' : 'image';
                $uploadedUrl = CloudinaryHelper::uploadMediaBase64($data['media'], 'reviews', $resourceType);
                if ($uploadedUrl) {
                    $mediaUrl = $uploadedUrl;
                    $mediaType = ($resourceType === 'video') ? 'video' : 'image';
                } else {
                    http_response_code(500);
                    echo json_encode(["error" => "Failed to upload media to Cloudinary. Please check your connection or file size/format."]);
                    exit;
                }
            }

            // Check if user already reviewed
            if ($reviewProductId) {
                $checkReview = "SELECT id FROM reviews WHERE user_id = :uid AND product_id = :pid";
                $checkRStmt = $conn->prepare($checkReview);
                $checkRStmt->bindParam(':uid', $userId, PDO::PARAM_INT);
                $checkRStmt->bindParam(':pid', $reviewProductId, PDO::PARAM_INT);
            } else {
                $checkReview = "SELECT id FROM reviews WHERE user_id = :uid AND product_id IS NULL";
                $checkRStmt = $conn->prepare($checkReview);
                $checkRStmt->bindParam(':uid', $userId, PDO::PARAM_INT);
            }
            $checkRStmt->execute();

            if ($checkRStmt->rowCount() > 0) {
                // Update review
                if ($reviewProductId) {
                    $updateQuery = "UPDATE reviews SET rating = :rating, comment = :comment, media_url = COALESCE(:media_url, media_url), media_type = COALESCE(:media_type, media_type) WHERE user_id = :uid AND product_id = :pid";
                    $updateStmt = $conn->prepare($updateQuery);
                    $updateStmt->bindParam(':pid', $reviewProductId, PDO::PARAM_INT);
                } else {
                    $updateQuery = "UPDATE reviews SET rating = :rating, comment = :comment, media_url = COALESCE(:media_url, media_url), media_type = COALESCE(:media_type, media_type) WHERE user_id = :uid AND product_id IS NULL";
                    $updateStmt = $conn->prepare($updateQuery);
                }
                $updateStmt->bindParam(':rating', $rating, PDO::PARAM_INT);
                $updateStmt->bindParam(':comment', $comment);
                $updateStmt->bindParam(':media_url', $mediaUrl);
                $updateStmt->bindParam(':media_type', $mediaType);
                $updateStmt->bindParam(':uid', $userId, PDO::PARAM_INT);
                $updateStmt->execute();

                echo json_encode([
                    "success" => true,
                    "message" => "Review has been updated successfully.",
                    "media_url" => $mediaUrl,
                    "media_type" => $mediaType
                ]);
            } else {
                // Insert new review
                $insertQuery = "INSERT INTO reviews (user_id, product_id, rating, comment, media_url, media_type) VALUES (:uid, :pid, :rating, :comment, :media_url, :media_type)";
                $insertStmt = $conn->prepare($insertQuery);
                $insertStmt->bindParam(':uid', $userId, PDO::PARAM_INT);
                $insertStmt->bindValue(':pid', $reviewProductId, $reviewProductId ? PDO::PARAM_INT : PDO::PARAM_NULL);
                $insertStmt->bindParam(':rating', $rating, PDO::PARAM_INT);
                $insertStmt->bindParam(':comment', $comment);
                $insertStmt->bindParam(':media_url', $mediaUrl);
                $insertStmt->bindParam(':media_type', $mediaType);
                $insertStmt->execute();

                http_response_code(201);
                echo json_encode([
                    "success" => true,
                    "message" => "Review has been posted successfully.",
                    "review" => [
                        "id" => (int)$conn->lastInsertId(),
                        "rating" => $rating,
                        "comment" => $comment,
                        "media_url" => $mediaUrl,
                        "media_type" => $mediaType
                    ]
                ]);
            }
            break;

        // ===== DELETE - User review delete karna (Login required) =====
        case 'DELETE':
            // Authentication check
            require_once __DIR__ . '/../../middleware/auth.php';
            authMiddleware();
            $userId = $_REQUEST['user']['id'];

            // Check if deleting overall or product review
            $isOverall = isset($_GET['type']) && $_GET['type'] === 'overall';

            if ($isOverall) {
                $deleteQuery = "DELETE FROM reviews WHERE user_id = :uid AND product_id IS NULL";
                $stmt = $conn->prepare($deleteQuery);
                $stmt->bindParam(':uid', $userId, PDO::PARAM_INT);
                $stmt->execute();
            } else {
                if (!$productId) {
                    http_response_code(400);
                    echo json_encode(["error" => "Product ID is required for deletion."]);
                    exit;
                }
                $deleteQuery = "DELETE FROM reviews WHERE user_id = :uid AND product_id = :pid";
                $stmt = $conn->prepare($deleteQuery);
                $stmt->bindParam(':uid', $userId, PDO::PARAM_INT);
                $stmt->bindParam(':pid', $productId, PDO::PARAM_INT);
                $stmt->execute();
            }

            echo json_encode([
                "success" => true,
                "message" => "Review has been deleted successfully."
            ]);
            break;

        default:
            http_response_code(405);
            echo json_encode(["error" => "Method not allowed."]);
            break;
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "Reviews error: " . $e->getMessage()]);
}

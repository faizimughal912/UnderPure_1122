<?php
require_once __DIR__ . '/EmailHelper.php';
require_once __DIR__ . '/WhatsAppHelper.php';

class NotificationHelper {
    private $email;
    private $whatsapp;
    private $pdo;

    public function __construct($pdo) {
        $this->pdo = $pdo;
        $this->email = new EmailHelper($pdo);
        $this->whatsapp = new WhatsAppHelper($pdo);
    }

    // Dynamic brand-matching HTML email wrapper
    private function getHtmlTemplate($title, $headerText, $bodyHtml) {
        return '
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>' . htmlspecialchars($title) . '</title>
            <style>
                body {
                    margin: 0; padding: 0; background-color: #0a0a0a; color: #f5f0ee;
                    font-family: "Montserrat", Arial, sans-serif; -webkit-font-smoothing: antialiased;
                }
                .wrapper {
                    width: 100%; max-width: 600px; margin: 0 auto; background-color: #0a0a0a;
                    border: 1px solid #d4a59a; margin-top: 30px; margin-bottom: 30px;
                    border-radius: 4px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.5);
                }
                .header {
                    background: linear-gradient(to bottom, #111111, #0a0a0a);
                    padding: 40px 20px; text-align: center; border-bottom: 1px solid rgba(212, 165, 154, 0.15);
                }
                .logo {
                    font-family: "Cormorant Garamond", Georgia, serif; font-size: 32px;
                    color: #f5f0ee; text-transform: uppercase; letter-spacing: 0.15em;
                    font-weight: 500; text-decoration: none; margin-bottom: 5px; display: inline-block;
                }
                .logo span {
                    color: #d4a59a; font-style: italic; font-weight: 300;
                }
                .header-text {
                    font-size: 11px; color: #d4a59a; text-transform: uppercase;
                    letter-spacing: 0.25em; font-weight: bold; margin-top: 5px;
                }
                .content {
                    padding: 40px 30px; font-size: 14px; line-height: 1.8; color: #9a8f8c;
                }
                .greeting {
                    font-family: "Cormorant Garamond", Georgia, serif; font-size: 24px;
                    color: #f5f0ee; margin-bottom: 20px; font-weight: normal;
                }
                .highlight {
                    color: #d4a59a; font-weight: bold;
                }
                .card {
                    background-color: #0d0d0d; border: 1px solid rgba(212, 165, 154, 0.1);
                    border-radius: 2px; padding: 20px; margin-top: 30px; margin-bottom: 30px;
                }
                .card-title {
                    font-size: 11px; text-transform: uppercase; color: #f5f0ee;
                    letter-spacing: 0.2em; font-weight: bold; margin-top: 0; margin-bottom: 15px;
                    border-bottom: 1px solid rgba(212, 165, 154, 0.1); padding-bottom: 10px;
                }
                .table {
                    width: 100%; border-collapse: collapse; margin-top: 10px;
                }
                .table th {
                    font-size: 10px; text-transform: uppercase; text-align: left;
                    color: #9a8f8c; padding-bottom: 10px; letter-spacing: 0.1em;
                    border-bottom: 1px solid rgba(212, 165, 154, 0.1);
                }
                .table td {
                    padding: 12px 0; border-bottom: 1px solid rgba(212, 165, 154, 0.05);
                    font-size: 13px; color: #9a8f8c; vertical-align: middle;
                }
                .product-name {
                    font-weight: bold; color: #f5f0ee; margin: 0;
                }
                .product-meta {
                    font-size: 10px; color: #9a8f8c; margin-top: 3px;
                }
                .price-cell {
                    text-align: right; font-weight: bold; color: #f5f0ee;
                }
                .total-row td {
                    border-bottom: none; padding-top: 15px; padding-bottom: 5px;
                    font-size: 13px; color: #9a8f8c;
                }
                .grand-total td {
                    border-top: 1px solid rgba(212, 165, 154, 0.15); border-bottom: none;
                    padding-top: 15px; font-size: 16px; font-weight: bold; color: #d4a59a;
                }
                .button-container {
                    text-align: center; margin-top: 35px; margin-bottom: 15px;
                }
                .button {
                    display: inline-block; background-color: #d4a59a; color: #0a0a0a !important;
                    text-decoration: none; padding: 15px 30px; font-size: 11px;
                    font-weight: bold; text-transform: uppercase; letter-spacing: 0.2em;
                    border-radius: 2px; transition: background-color 0.3s;
                }
                .button:hover {
                    background-color: #f2c6b4;
                }
                .footer {
                    background-color: #070707; padding: 30px 20px; text-align: center;
                    font-size: 11px; color: #9a8f8c; border-top: 1px solid rgba(212, 165, 154, 0.1);
                }
                .footer p {
                    margin: 5px 0;
                }
                .footer a {
                    color: #d4a59a; text-decoration: none;
                }
            </style>
        </head>
        <body>
            <div class="wrapper">
                <div class="header">
                    <a href="https://www.underpure.com" class="logo">UNDER<span>PURE</span></a>
                    <div class="header-text">' . htmlspecialchars($headerText) . '</div>
                </div>
                <div class="content">
                    ' . $bodyHtml . '
                </div>
                <div class="footer">
                    <p>This email was sent by <b>UnderPure Store</b></p>
                    <p>For any queries, contact us at <a href="mailto:support@underpure.com">support@underpure.com</a> or Call 03001234567</p>
                    <p>&copy; ' . date("Y") . ' UnderPure. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>';
    }

    public function sendOrderPlaced($order) {
        $orderId = $order['id'] ?? null;
        if (!$orderId) return;

        // Fetch full order data to make it extremely robust
        $stmt = $this->pdo->prepare("SELECT * FROM orders WHERE id = ?");
        $stmt->execute([$orderId]);
        $fullOrder = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$fullOrder) return;

        // Fetch order items
        $stmtItems = $this->pdo->prepare("SELECT * FROM order_items WHERE order_id = ?");
        $stmtItems->execute([$orderId]);
        $items = $stmtItems->fetchAll(PDO::FETCH_ASSOC);

        $name = $fullOrder['shipping_name'] ?: 'Customer';
        $email = $fullOrder['shipping_email'] ?: null;
        $total = $fullOrder['total'];

        $title = "Thank you for your order! - UnderPure Store";
        $headerText = "Order Confirmation";

        // Build summary table
        $itemsHtml = '';
        $subtotal = 0;
        foreach ($items as $item) {
            $itemTotal = $item['price'] * $item['quantity'];
            $subtotal += $itemTotal;

            $meta = '';
            if ($item['color'] || $item['size']) {
                $meta = '<div class="product-meta">' . htmlspecialchars(implode(' · ', array_filter([$item['color'], $item['size']]))) . '</div>';
            }

            $itemsHtml .= '
            <tr>
                <td>
                    <p class="product-name">' . htmlspecialchars($item['product_name']) . '</p>
                    ' . $meta . '
                </td>
                <td style="text-align: center;">× ' . $item['quantity'] . '</td>
                <td class="price-cell">Rs. ' . number_format($item['price'], 0) . '</td>
            </tr>';
        }

        $shipping = $total - $subtotal;
        $shippingText = $shipping <= 0 ? "Free" : "Rs. " . number_format($shipping, 0);

        $bodyHtml = '
        <h2 class="greeting">Dear ' . htmlspecialchars($name) . ',</h2>
        <p>Thank you for placing your order with <span class="highlight">UnderPure</span>. We have received your order, and our team is currently preparing it for dispatch.</p>
        
        <div class="card">
            <div class="card-title">Order Summary &mdash; #' . htmlspecialchars($orderId) . '</div>
            <table class="table">
                <thead>
                    <tr>
                        <th>Product</th>
                        <th style="text-align: center;">Qty</th>
                        <th style="text-align: right;">Price</th>
                    </tr>
                </thead>
                <tbody>
                    ' . $itemsHtml . '
                    <tr class="total-row">
                        <td colspan="2">Subtotal</td>
                        <td class="price-cell">Rs. ' . number_format($subtotal, 0) . '</td>
                    </tr>
                    <tr class="total-row">
                        <td colspan="2">Shipping</td>
                        <td class="price-cell">' . $shippingText . '</td>
                    </tr>
                    <tr class="grand-total">
                        <td colspan="2">Grand Total</td>
                        <td class="price-cell">Rs. ' . number_format($total, 0) . '</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <div class="card">
            <div class="card-title">Shipping Address</div>
            <p style="margin: 0; font-weight: bold; color: #f5f0ee;">' . htmlspecialchars($fullOrder['shipping_name']) . '</p>
            <p style="margin: 3px 0;">Phone: ' . htmlspecialchars($fullOrder['shipping_phone']) . '</p>
            <p style="margin: 3px 0;">' . htmlspecialchars($fullOrder['shipping_address']) . '</p>
            <p style="margin: 3px 0;">' . htmlspecialchars($fullOrder['shipping_city']) . ', ' . htmlspecialchars($fullOrder['shipping_zip']) . '</p>
            <p style="margin: 3px 0;">Pakistan</p>
        </div>

        <div class="button-container">
            <a href="https://www.underpure.com/account/orders" class="button">View & Track Order</a>
        </div>
        
        <p style="margin-top: 30px;">We will email you with live tracking details as soon as the package is shipped.</p>
        <p>Best regards,<br><b>UnderPure Team</b></p>';

        $htmlMessage = $this->getHtmlTemplate($title, $headerText, $bodyHtml);

        if (!empty($email)) {
            $this->email->send($email, $name, $title, $htmlMessage, true);
        }

        // Trigger Database & Web Push Notifications
        try {
            $notifTitle = "Order Placed Successfully! ✦";
            $notifMsg = "Thank you for shopping! Your order #{$orderId} has been successfully received.";
            $notifType = "order";
            $notifLink = "/account/orders";

            $notifStmt = $this->pdo->prepare("INSERT INTO notifications (title, message, type, link) VALUES (?, ?, ?, ?)");
            $notifStmt->execute([$notifTitle, $notifMsg, $notifType, $notifLink]);
            $dbNotifId = $this->pdo->lastInsertId();

            if (!empty($fullOrder['user_id'])) {
                $userNotifStmt = $this->pdo->prepare("INSERT INTO user_notifications (user_id, notification_id, is_read) VALUES (?, ?, 0)");
                $userNotifStmt->execute([$fullOrder['user_id'], $dbNotifId]);
            }
        } catch (\Exception $dbEx) {
            error_log("Failed to insert db order placed notification: " . $dbEx->getMessage());
        }

        if (!empty($fullOrder['user_id'])) {
            try {
                require_once __DIR__ . '/PushNotificationHelper.php';
                PushNotificationHelper::send($notifTitle, $notifMsg, "/account/orders", $fullOrder['user_id']);
            } catch (\Exception $pushEx) {
                error_log("Failed to send push order placed notification: " . $pushEx->getMessage());
            }
        }
    }

    public function sendOrderStatusUpdate($order, $oldStatus, $newStatus) {
        $email = $order['shipping_email'] ?? null;
        $name = $order['shipping_name'] ?? 'Customer';
        $orderId = $order['id'] ?? 'N/A';

        if (empty($email)) return;

        // Custom template for returns / unsuccessful delivery
        if ($newStatus === 'returned') {
            $title = "Delivery Unsuccessful - Order #$orderId - UnderPure Store";
            $headerText = "Delivery Attempt Failed";

            $bodyHtml = '
            <h2 class="greeting">Dear ' . htmlspecialchars($name) . ',</h2>
            <p>We are writing to let you know that the delivery attempt for your order <span class="highlight">#' . htmlspecialchars($orderId) . '</span> was unsuccessful. Our courier partner (PostEx) was unable to hand over the package, and it has been returned to our store.</p>
            
            <div class="card" style="border-color: rgba(212, 80, 80, 0.2);">
                <div class="card-title" style="color: #ef4444;">Returned Order Details</div>
                <p style="margin: 0;">Order ID: <b>#' . htmlspecialchars($orderId) . '</b></p>
                <p style="margin: 5px 0;">Tracking Number: <b>' . htmlspecialchars($order['tracking_number'] ?: 'N/A') . '</b></p>
                <p style="margin: 5px 0;">Courier Status: <b>' . htmlspecialchars($order['courier_status'] ?: 'Returned to Store') . '</b></p>
            </div>

            <p>If you did not receive a call from the delivery rider or would like us to re-arrange dispatch for this package, please contact us immediately on WhatsApp or reply directly to this email.</p>
            
            <div class="button-container">
                <a href="https://wa.me/923001234567?text=' . urlencode("My Order #$orderId was returned. Please re-dispatch it.") . '" class="button" style="background-color: #25D366; color: white !important;">Message on WhatsApp</a>
            </div>
            
            <p>Thank you for your patience and understanding.</p>
            <p>Best regards,<br><b>UnderPure Team</b></p>';
        }
        // Custom template for shipped status
        elseif ($newStatus === 'shipped') {
            $title = "Your order has been shipped! 🚀 - UnderPure Store";
            $headerText = "Order Shipped";

            $trackingUrl = $order['tracking_number'] ? 'https://www.postex.pk/tracking?trackingNumber=' . urlencode($order['tracking_number']) : '#';

            $bodyHtml = '
            <h2 class="greeting">Dear ' . htmlspecialchars($name) . ',</h2>
            <p>Exciting news! Your order <span class="highlight">#' . htmlspecialchars($orderId) . '</span> has been successfully handed over to our shipping partner (PostEx).</p>
            
            <div class="card">
                <div class="card-title">Tracking Information</div>
                <p style="margin: 0;">Courier: <b>PostEx Courier</b></p>
                <p style="margin: 5px 0;">Tracking Number: <b class="highlight">' . htmlspecialchars($order['tracking_number']) . '</b></p>
                <p style="margin: 5px 0;">Est. Delivery: <b>2 - 4 Working Days</b></p>
            </div>

            <p>You can monitor the live delivery progress of your package by clicking the button below:</p>
            
            <div class="button-container">
                <a href="' . $trackingUrl . '" class="button">Track My Shipment</a>
            </div>
            
            <p>Please ensure your mobile phone is kept active so the courier rider can contact you upon arrival.</p>
            <p>Best regards,<br><b>UnderPure Team</b></p>';
        }
        // Custom template for delivered status
        elseif ($newStatus === 'delivered') {
            $title = "Delivered! Thank you for shopping with us - UnderPure Store";
            $headerText = "Order Delivered";

            $bodyHtml = '
            <h2 class="greeting">Dear ' . htmlspecialchars($name) . ',</h2>
            <p>Your package from <span class="highlight">UnderPure</span> has been successfully delivered! We hope you love your new pieces.</p>
            
            <p>If you have any feedback or require any assistance with your order, please do not hesitate to contact our team.</p>
            
            <div class="button-container">
                <a href="https://www.underpure.com/shop" class="button">Continue Shopping</a>
            </div>
            
            <p>We look forward to serving you again in the future.</p>
            <p>Warmest regards,<br><b>UnderPure Team</b></p>';
        }
        // Custom template for cancelled status
        elseif ($newStatus === 'cancelled') {
            $title = "Your order has been cancelled - UnderPure Store";
            $headerText = "Order Cancelled";

            $bodyHtml = '
            <h2 class="greeting">Dear ' . htmlspecialchars($name) . ',</h2>
            <p>We are writing to confirm that your order <span class="highlight">#' . htmlspecialchars($orderId) . '</span> has been cancelled.</p>
            
            <p>If you did not request this cancellation or have questions, please reach out to us directly.</p>
            
            <div class="button-container">
                <a href="mailto:support@underpure.com" class="button">Email Support</a>
            </div>
            
            <p>Best regards,<br><b>UnderPure Team</b></p>';
        }
        // Default brand status updates
        else {
            $title = "Your order status has been updated - UnderPure Store";
            $headerText = "Order Update";

            $bodyHtml = '
            <h2 class="greeting">Dear ' . htmlspecialchars($name) . ',</h2>
            <p>Your order <span class="highlight">#' . htmlspecialchars($orderId) . '</span> status has been updated.</p>
            
            <div class="card">
                <div class="card-title">Status Transition</div>
                <p style="margin: 0; font-size: 16px;">Old Status: <span style="text-decoration: line-through; color: #9a8f8c;">' . ucfirst($oldStatus) . '</span></p>
                <p style="margin: 5px 0; font-size: 18px; font-weight: bold; color: #d4a59a;">New Status: ' . ucfirst($newStatus) . '</p>
            </div>

            <div class="button-container">
                <a href="https://www.underpure.com/account/orders" class="button">View Order Status</a>
            </div>
            
            <p>Best regards,<br><b>UnderPure Team</b></p>';
        }

        $htmlMessage = $this->getHtmlTemplate($title, $headerText, $bodyHtml);
        $this->email->send($email, $name, $title, $htmlMessage, true);

        // Trigger Database & Web Push Notifications
        try {
            $notifTitle = "Order #{$orderId} Update! ✦";
            $notifMsg = "Your order status has been updated to " . ucfirst($newStatus) . ".";
            if ($newStatus === 'shipped') {
                $notifMsg = "Great news! Your order #{$orderId} has been shipped. 🚀";
            } elseif ($newStatus === 'delivered') {
                $notifMsg = "Delivered! Your order #{$orderId} has been successfully received. Thank you!";
            } elseif ($newStatus === 'cancelled') {
                $notifMsg = "Your order #{$orderId} has been cancelled.";
            }
            
            $notifType = "order";
            $notifLink = "/account/orders";

            $notifStmt = $this->pdo->prepare("INSERT INTO notifications (title, message, type, link) VALUES (?, ?, ?, ?)");
            $notifStmt->execute([$notifTitle, $notifMsg, $notifType, $notifLink]);
            $dbNotifId = $this->pdo->lastInsertId();

            if (!empty($order['user_id'])) {
                $userNotifStmt = $this->pdo->prepare("INSERT INTO user_notifications (user_id, notification_id, is_read) VALUES (?, ?, 0)");
                $userNotifStmt->execute([$order['user_id'], $dbNotifId]);
            }
        } catch (\Exception $dbEx) {
            error_log("Failed to insert db order status update notification: " . $dbEx->getMessage());
        }

        if (!empty($order['user_id'])) {
            try {
                require_once __DIR__ . '/PushNotificationHelper.php';
                PushNotificationHelper::send($notifTitle, $notifMsg, "/account/orders", $order['user_id']);
            } catch (\Exception $pushEx) {
                error_log("Failed to send push order status update notification: " . $pushEx->getMessage());
            }
        }
    }

    public function sendOrderAccepted($order) {
        $this->sendOrderStatusUpdate($order, 'pending', 'processing');
    }

    public function sendOrderCancelled($order) {
        $this->sendOrderStatusUpdate($order, $order['status'] ?? 'processing', 'cancelled');
    }
}

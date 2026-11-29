<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config/database.php';

header('Content-Type: application/json; charset=utf-8');

$allowedOrigin = getenv('ALLOWED_ORIGIN') ?: '';
if ($allowedOrigin !== '' && isset($_SERVER['HTTP_ORIGIN']) && $_SERVER['HTTP_ORIGIN'] === $allowedOrigin) {
    header("Access-Control-Allow-Origin: {$allowedOrigin}");
    header('Vary: Origin');
}
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: POST, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, ['success' => false, 'message' => 'Method not allowed.']);
}

$payload = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($payload)) {
    respond(400, ['success' => false, 'message' => 'Invalid JSON request.']);
}

$name = trim((string) ($payload['customer']['name'] ?? ''));
$phone = preg_replace('/\s+/', '', (string) ($payload['customer']['phone'] ?? ''));
$address = trim((string) ($payload['customer']['address'] ?? ''));
$landmark = trim((string) ($payload['customer']['landmark'] ?? ''));
$items = $payload['items'] ?? [];

if ($name === '' || mb_strlen($name) > 120) {
    respond(422, ['success' => false, 'message' => 'Please enter a valid name.']);
}
if (!preg_match('/^(09|\+639)\d{9}$/', $phone)) {
    respond(422, ['success' => false, 'message' => 'Please enter a valid Philippine mobile number.']);
}
if (mb_strlen($address) < 8 || mb_strlen($address) > 500) {
    respond(422, ['success' => false, 'message' => 'Please enter a complete delivery address.']);
}
if (mb_strlen($landmark) > 255) {
    respond(422, ['success' => false, 'message' => 'The landmark is too long.']);
}
if (!is_array($items) || count($items) < 1 || count($items) > 30) {
    respond(422, ['success' => false, 'message' => 'Your order must contain between 1 and 30 items.']);
}

// Prices are defined again on the server so customers cannot change totals in the browser.
$menu = [
    'cheese' => ['name' => 'Cheese', 'prices' => [55, 95, 135]],
    'veggie-cheese' => ['name' => 'Veggie Cheese', 'prices' => [60, 100, 140]],
    'corn-cheese' => ['name' => 'Corn Cheese', 'prices' => [60, 100, 140]],
    'crab-corn-cheese' => ['name' => 'Crab Corn Cheese', 'prices' => [65, 110, 150]],
    'ham-cheese' => ['name' => 'Ham Cheese', 'prices' => [65, 110, 150]],
    'octo-cheese' => ['name' => 'Octo Cheese', 'prices' => [65, 110, 150]],
    'bacon-cheese' => ['name' => 'Bacon Cheese', 'prices' => [65, 110, 150]],
    'octo-corn-cheese' => ['name' => 'Octo Corn Cheese', 'prices' => [70, 120, 160]],
    'octo-veggie-cheese' => ['name' => 'Octo Veggie Cheese', 'prices' => [70, 120, 160]],
    'plain-veggie' => ['name' => 'Plain Veggie', 'prices' => [55, 95, 135]],
    'crabcorn-veggie' => ['name' => 'Crabcorn Veggie', 'prices' => [60, 100, 140]],
    'octo-veggie' => ['name' => 'Octo Veggie', 'prices' => [60, 100, 140]],
];
$addonPrices = [
    'sliced-cheese' => ['name' => 'Sliced Cheese', 'prices' => [10, 20, 30]],
    'bonito' => ['name' => 'Bonito Flakes', 'prices' => [10, 15, 20]],
];
$pieceCounts = [4, 8, 12];

$validatedItems = [];
$orderTotal = 0;
$totalBoxes = 0;

foreach ($items as $item) {
    $flavorId = (string) ($item['flavorId'] ?? '');
    $sizeIndex = filter_var($item['sizeIndex'] ?? null, FILTER_VALIDATE_INT);
    $quantity = filter_var($item['quantity'] ?? null, FILTER_VALIDATE_INT);
    $selectedAddons = $item['addons'] ?? [];

    if (!isset($menu[$flavorId]) || $sizeIndex === false || !isset($pieceCounts[$sizeIndex])) {
        respond(422, ['success' => false, 'message' => 'One of the selected menu items is invalid.']);
    }
    if ($quantity === false || $quantity < 1 || $quantity > 20) {
        respond(422, ['success' => false, 'message' => 'Each item quantity must be between 1 and 20.']);
    }
    if (!is_array($selectedAddons) || count($selectedAddons) > count($addonPrices)) {
        respond(422, ['success' => false, 'message' => 'One of the selected add-ons is invalid.']);
    }

    $selectedAddons = array_values(array_unique(array_map('strval', $selectedAddons)));
    $unitPrice = $menu[$flavorId]['prices'][$sizeIndex];
    $addonNames = [];
    foreach ($selectedAddons as $addonId) {
        if (!isset($addonPrices[$addonId])) {
            respond(422, ['success' => false, 'message' => 'One of the selected add-ons is invalid.']);
        }
        $unitPrice += $addonPrices[$addonId]['prices'][$sizeIndex];
        $addonNames[] = $addonPrices[$addonId]['name'];
    }

    $lineTotal = $unitPrice * $quantity;
    $orderTotal += $lineTotal;
    $totalBoxes += $quantity;
    $validatedItems[] = [
        'flavor_id' => $flavorId,
        'flavor_name' => $menu[$flavorId]['name'],
        'piece_count' => $pieceCounts[$sizeIndex],
        'addons' => $addonNames,
        'unit_price' => $unitPrice,
        'quantity' => $quantity,
        'line_total' => $lineTotal,
    ];
}

if ($totalBoxes > 50) {
    respond(422, ['success' => false, 'message' => 'An order cannot contain more than 50 boxes.']);
}

$pdo = database();

try {
    $pdo->beginTransaction();

    $orderCode = 'TKY-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));
    $orderStatement = $pdo->prepare(
        'INSERT INTO orders
            (order_code, customer_name, phone, delivery_address, landmark, payment_method, total_amount, status)
         VALUES
            (:order_code, :customer_name, :phone, :delivery_address, :landmark, :payment_method, :total_amount, :status)'
    );
    $orderStatement->execute([
        'order_code' => $orderCode,
        'customer_name' => $name,
        'phone' => $phone,
        'delivery_address' => $address,
        'landmark' => $landmark !== '' ? $landmark : null,
        'payment_method' => 'cash',
        'total_amount' => $orderTotal,
        'status' => 'pending',
    ]);

    $orderId = (int) $pdo->lastInsertId();
    $itemStatement = $pdo->prepare(
        'INSERT INTO order_items
            (order_id, flavor_id, flavor_name, piece_count, addons, unit_price, quantity, line_total)
         VALUES
            (:order_id, :flavor_id, :flavor_name, :piece_count, :addons, :unit_price, :quantity, :line_total)'
    );

    foreach ($validatedItems as $item) {
        $itemStatement->execute([
            'order_id' => $orderId,
            'flavor_id' => $item['flavor_id'],
            'flavor_name' => $item['flavor_name'],
            'piece_count' => $item['piece_count'],
            'addons' => json_encode($item['addons'], JSON_UNESCAPED_UNICODE),
            'unit_price' => $item['unit_price'],
            'quantity' => $item['quantity'],
            'line_total' => $item['line_total'],
        ]);
    }

    $pdo->commit();
    respond(201, [
        'success' => true,
        'message' => 'Order saved successfully.',
        'order' => [
            'code' => $orderCode,
            'total' => $orderTotal,
            'status' => 'pending',
        ],
    ]);
} catch (Throwable $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log($error->getMessage());
    respond(500, ['success' => false, 'message' => 'The order could not be saved. Please try again.']);
}

function respond(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

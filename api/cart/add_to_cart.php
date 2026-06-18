<?php
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/../db.php';

if(empty($_SESSION['user_id'])){
    http_response_code(401);
    echo json_encode(['error'=>'Login required']); exit;
}

$user = $_SESSION['user_id'];
$pid  = intval($_POST['product_id'] ?? 0);
$qty  = max(1, intval($_POST['quantity'] ?? 1));

$stmt = $pdo->prepare(
  "INSERT INTO cart (user_id,product_id,quantity)
   VALUES (?,?,?)
   ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)"
);
$stmt->execute([$user,$pid,$qty]);

echo json_encode(['success'=>true]);

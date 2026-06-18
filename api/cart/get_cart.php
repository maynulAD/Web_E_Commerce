<?php
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/../db.php';

if(empty($_SESSION['user_id'])){
    echo json_encode([]); exit;
}

$user = $_SESSION['user_id'];
$stmt = $pdo->prepare(
  "SELECT c.product_id AS id, p.name, p.price, c.quantity, p.image
   FROM cart c JOIN products p ON c.product_id=p.id
   WHERE c.user_id=?"
);
$stmt->execute([$user]);
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));

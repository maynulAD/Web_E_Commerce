<?php
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/../db.php';

if ($_SESSION['role'] !== 'admin'){
    http_response_code(403);
    echo json_encode(['error'=>'Forbidden']); exit;
}

$name = trim($_POST['name'] ?? '');
$desc = trim($_POST['description'] ?? '');
$cat  = trim($_POST['category'] ?? '');
$price= floatval($_POST['price'] ?? 0);
$stock= intval($_POST['stock'] ?? 0);
$image= trim($_POST['image'] ?? ''); // send relative path like 'fridge.jpg'

$pdo->prepare("INSERT INTO products (name,description,category,price,stock,image) VALUES (?,?,?,?,?,?)")
    ->execute([$name,$desc,$cat,$price,$stock,$image]);

echo json_encode(['success'=>true]);

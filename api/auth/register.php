<?php
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/../db.php';

$name  = trim($_POST['name'] ?? '');
$email = strtolower(trim($_POST['email'] ?? ''));
$pass  = $_POST['password'] ?? '';
$addr  = trim($_POST['address'] ?? '');
$phone = trim($_POST['phone'] ?? '');

if (!$name || !$email || !$pass) {
    http_response_code(400);
    echo json_encode(['error'=>'Missing required fields']); exit;
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['error'=>'Invalid email']); exit;
}

$stmt = $pdo->prepare("SELECT id FROM users WHERE email=?");
$stmt->execute([$email]);
if ($stmt->fetch()) {
    http_response_code(409);
    echo json_encode(['error'=>'Email already registered']); exit;
}

$hash = password_hash($pass, PASSWORD_BCRYPT);
$pdo->prepare("INSERT INTO users (name,email,password,address,phone) VALUES (?,?,?,?,?)")
    ->execute([$name, $email, $hash, $addr, $phone]);

echo json_encode(['success'=>true]);

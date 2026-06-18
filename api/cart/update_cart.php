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
$qty  = max(0, intval($_POST['quantity'] ?? 0));

if($qty==0){
    $pdo->prepare("DELETE FROM cart WHERE user_id=? AND product_id=?")
        ->execute([$user,$pid]);
}else{
    $pdo->prepare("UPDATE cart SET quantity=? WHERE user_id=? AND product_id=?")
        ->execute([$qty,$user,$pid]);
}

echo json_encode(['success'=>true]);

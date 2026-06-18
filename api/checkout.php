<?php
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/db.php';

if(empty($_SESSION['user_id'])){
    http_response_code(401);
    echo json_encode(['error'=>'Login required']); exit;
}

$user = $_SESSION['user_id'];
$pdo->beginTransaction();

try {
    $items = $pdo->prepare(
      "SELECT c.product_id, c.quantity, p.price, p.stock
       FROM cart c JOIN products p ON c.product_id=p.id
       WHERE c.user_id=?"
    );
    $items->execute([$user]);
    $rows = $items->fetchAll(PDO::FETCH_ASSOC);
    if(!$rows) throw new Exception('Cart empty');

    $total = 0;
    foreach($rows as $r){
        if($r['quantity'] > $r['stock']) throw new Exception('Stock issue');
        $total += $r['quantity'] * $r['price'];
    }

    $ord = $pdo->prepare("INSERT INTO orders (user_id,total,payment_method,status) VALUES (?,?,?,?)");
    $ord->execute([$user,$total,'cash_on_delivery','pending']);
    $oid = $pdo->lastInsertId();

    $itemStmt = $pdo->prepare("INSERT INTO order_items (order_id,product_id,quantity,unit_price) VALUES (?,?,?,?)");
    $decStock = $pdo->prepare("UPDATE products SET stock=stock-? WHERE id=?");

    foreach($rows as $r){
        $itemStmt->execute([$oid,$r['product_id'],$r['quantity'],$r['price']]);
        $decStock->execute([$r['quantity'],$r['product_id']]);
    }

    $pdo->prepare("DELETE FROM cart WHERE user_id=?")->execute([$user]);
    $pdo->commit();

    echo json_encode(['success'=>true,'order_id'=>$oid]);
} catch(Exception $e){
    $pdo->rollBack();
    http_response_code(400);
    echo json_encode(['error'=>$e->getMessage()]);
}

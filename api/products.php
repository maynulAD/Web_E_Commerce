<?php
header('Content-Type: application/json');
require_once __DIR__ . '/db.php';

$q = trim($_GET['q'] ?? '');
$cat = trim($_GET['category'] ?? '');

$sql = "SELECT id,name,description,category,price,stock,image FROM products WHERE 1";
$params = [];
if($q){ $sql.=" AND (name LIKE ? OR description LIKE ?)"; $params[]="%$q%"; $params[]="%$q%"; }
if($cat){ $sql.=" AND category=?"; $params[]=$cat; }

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));

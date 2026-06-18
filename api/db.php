<?php
$host = '127.0.0.1';   // or 'localhost'
$db   = 'ecommerce';   // the database you just created
$user = 'root';        // change if you have a different MySQL user
$pass = '';            // root password (if set)
$dsn = "mysql:host=127.0.0.1;port=3306;dbname=ecommerce;charset=utf8mb4";


$pdo = new PDO($dsn, $user, $pass, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_EMULATE_PREPARES => false
]);
?>

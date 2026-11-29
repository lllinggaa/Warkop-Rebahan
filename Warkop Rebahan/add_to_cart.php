<?php
session_start();
include 'db_config.php';

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

$user_id = $_SESSION['user_id'];
$product_id = isset($_GET['id']) ? intval($_GET['id']) : 0;

if ($product_id > 0) {
    // Ambil data produk dari database
    $stmt = $conn->prepare("SELECT name, price FROM products WHERE id = ?");
    $stmt->bind_param("i", $product_id);
    $stmt->execute();
    $product = $stmt->get_result()->fetch_assoc();

    if ($product) {
        $name = $product['name'];
        $price = $product['price'] * 1000; // Samakan dengan logika perkalian di index

        // Cek apakah produk sudah ada di cart
        $check = $conn->prepare("SELECT id, quantity FROM cart WHERE user_id = ? AND product_name = ?");
        $check->bind_param("is", $user_id, $name);
        $check->execute();
        $res = $check->get_result();

        if ($res->num_rows > 0) {
            $row = $res->fetch_assoc();
            $new_qty = $row['quantity'] + 1;
            $update = $conn->prepare("UPDATE cart SET quantity = ? WHERE id = ?");
            $update->bind_param("ii", $new_qty, $row['id']);
            $update->execute();
        } else {
            $insert = $conn->prepare("INSERT INTO cart (user_id, product_name, product_price, quantity) VALUES (?, ?, ?, 1)");
            $insert->bind_param("isd", $user_id, $name, $price);
            $insert->execute();
        }
    }
}
header("Location: cart.php"); // Lempar ke halaman keranjang
exit();
<?php
// 1. Inisialisasi Session & Database
session_start();
include 'db_config.php';

// Proteksi Session
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

$user_id = $_SESSION['user_id'];

// 2. LOGIKA: HAPUS SATU ITEM
if (isset($_GET['id'])) {
    $id = intval($_GET['id']);
    $stmt = $conn->prepare("DELETE FROM cart WHERE id = ? AND user_id = ?");
    $stmt->bind_param("ii", $id, $user_id);
    $stmt->execute();
    header("Location: cart.php");
    exit();
}

// 3. LOGIKA: KOSONGKAN KERANJANG
if (isset($_GET['action']) && $_GET['action'] === 'clear') {
    $stmt = $conn->prepare("DELETE FROM cart WHERE user_id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    header("Location: cart.php");
    exit();
}

// 4. LOGIKA: UPDATE QUANTITY
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['update_quantity'])) {
    $id = intval($_POST['id']);
    $quantity = intval($_POST['quantity']);

    if ($quantity > 0) {
        $stmt = $conn->prepare("UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?");
        $stmt->bind_param("iii", $quantity, $id, $user_id);
        $stmt->execute();
    }
    header("Location: cart.php");
    exit();
}

// 5. LOGIKA: PROSES CHECKOUT
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['place_order'])) {
    $payment_method = $_POST['payment_method'] ?? '';
    $address = htmlspecialchars($_POST['address'] ?? ''); 
    
    if(empty($address) || empty($payment_method)) {
        echo "<script>alert('Harap isi alamat dan pilih metode pembayaran!'); window.location='cart.php';</script>";
        exit();
    }

    $total = 0;
    $cart_items = [];
    $stmt_cart = $conn->prepare("SELECT c.*, p.stock FROM cart c JOIN products p ON c.product_name = p.name WHERE c.user_id = ?");
    $stmt_cart->bind_param("i", $user_id);
    $stmt_cart->execute();
    $result_cart = $stmt_cart->get_result();

    while ($row = $result_cart->fetch_assoc()) {
        if ($row['quantity'] > $row['stock']) {
            echo "<script>alert('Gagal! Stok produk " . $row['product_name'] . " tidak mencukupi (Sisa: " . $row['stock'] . ").'); window.location='cart.php';</script>";
            exit();
        }
        $total += $row['product_price'] * $row['quantity'];
        $cart_items[] = $row;
    }

    if (count($cart_items) > 0) {
        $status = 'Pending';
        $stmt_order = $conn->prepare("INSERT INTO orders (user_id, total, status, payment_method, address) VALUES (?, ?, ?, ?, ?)");
        $stmt_order->bind_param("idsss", $user_id, $total, $status, $payment_method, $address);

        if ($stmt_order->execute()) {
            $order_id = $stmt_order->insert_id;
            foreach ($cart_items as $item) {
                $stmt_detail = $conn->prepare("INSERT INTO order_items (order_id, product_name, product_price, quantity) VALUES (?, ?, ?, ?)");
                $stmt_detail->bind_param("isdi", $order_id, $item['product_name'], $item['product_price'], $item['quantity']);
                $stmt_detail->execute();

                $stmt_stok = $conn->prepare("UPDATE products SET stock = stock - ? WHERE name = ?");
                $stmt_stok->bind_param("is", $item['quantity'], $item['product_name']);
                $stmt_stok->execute();
            }
            $stmt_clear = $conn->prepare("DELETE FROM cart WHERE user_id = ?");
            $stmt_clear->bind_param("i", $user_id);
            $stmt_clear->execute();

            header("Location: checkout.php?order_id=" . $order_id);
            exit();
        }
    } else {
        echo "<script>alert('Keranjang kosong!'); window.location='cart.php';</script>";
        exit();
    }
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Shopping Cart - WARKOP REBAHAN</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&display=swap" rel="stylesheet">
    <style>
        body { font-family: 'Poppins', sans-serif; background: #05070a; color: white; min-height: 100vh; }
        .glass { background: rgba(255, 255, 255, 0.02); backdrop-filter: blur(20px); border: 1px solid rgba(34, 197, 94, 0.1); border-radius: 32px; }
        .nav-glass { background: rgba(0, 0, 0, 0.6); backdrop-filter: blur(12px); border: 1px solid rgba(34, 197, 94, 0.1); }
        input, textarea, select { background: rgba(255, 255, 255, 0.03) !important; border: 1px solid rgba(255, 255, 255, 0.05) !important; color: white !important; transition: all 0.3s; }
        input:focus, textarea:focus { border-color: #22c55e !important; outline: none; background: rgba(34, 197, 94, 0.05) !important; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-thumb { background: #22c55e; border-radius: 10px; }
    </style>
</head>

<body class="flex flex-col min-h-screen pb-10">
    <header class="sticky top-4 z-50 mx-4 md:mx-10 mt-4 nav-glass rounded-2xl px-6 py-4 flex justify-between items-center shadow-2xl">
        <a href="index.php" class="text-xl font-bold tracking-tighter uppercase">WARKOP REBAHAN <span class="text-green-500 italic">🛒</span></a>
        <nav class="hidden md:flex gap-8 text-[10px] font-bold uppercase tracking-widest">
            <a href="index.php" class="hover:text-green-400 transition">Catalogue</a>
            <a href="user_dashboard.php" class="hover:text-green-400 transition">Account</a>
            <a href="cart.php" class="text-green-500 border-b-2 border-green-500">Cart</a>
        </nav>
        <a href="logout.php" class="text-[10px] font-bold uppercase bg-red-600/10 text-red-400 border border-red-600/20 px-5 py-2 rounded-xl hover:bg-red-600 hover:text-white transition">Logout</a>
    </header>

    <div class="container mx-auto p-4 md:p-8 mt-6">
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            <div class="lg:col-span-2 space-y-6">
                <div class="glass p-8 shadow-2xl">
                    <h2 class="text-2xl font-bold mb-8 tracking-tighter uppercase border-l-4 border-green-600 pl-4">Your <span class="text-green-500">Cart</span></h2>
                    
                    <div class="overflow-x-auto">
                        <table class="w-full text-left">
                            <thead>
                                <tr class="text-[10px] uppercase text-gray-600 border-b border-white/5">
                                    <th class="pb-4">Product Details</th>
                                    <th class="pb-4">Price</th>
                                    <th class="pb-4 text-center">Qty</th>
                                    <th class="pb-4 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-white/5">
                                <?php
                                $grand_total = 0;
                                $stmt_view = $conn->prepare("SELECT * FROM cart WHERE user_id = ?");
                                $stmt_view->bind_param("i", $user_id);
                                $stmt_view->execute();
                                $result_view = $stmt_view->get_result();

                                if ($result_view->num_rows > 0):
                                    while ($row = $result_view->fetch_assoc()):
                                        $subtotal = $row['product_price'] * $row['quantity'];
                                        $grand_total += $subtotal;
                                ?>
                                <tr class="group">
                                    <td class="py-6">
                                        <div class="font-bold text-sm uppercase tracking-tight group-hover:text-green-400 transition"><?php echo htmlspecialchars($row['product_name']); ?></div>
                                    </td>
                                    <td class="py-6 text-green-500 font-bold text-sm">Rp <?php echo number_format($row['product_price'], 0, ',', '.'); ?></td>
                                    <td class="py-6">
                                        <form method="POST" class="flex items-center justify-center gap-2">
                                            <input type="hidden" name="id" value="<?php echo $row['id']; ?>">
                                            <input type="number" name="quantity" value="<?php echo $row['quantity']; ?>" min="1" 
                                                   class="w-12 p-2 text-center rounded-lg text-xs font-bold bg-white/5">
                                            <button type="submit" name="update_quantity" class="text-green-500 hover:scale-110 transition">
                                                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                                </svg>
                                            </button>
                                        </form>
                                    </td>
                                    <td class="py-6 text-right">
                                        <a href="cart.php?id=<?php echo $row['id']; ?>" class="text-red-500/30 hover:text-red-500 transition text-[9px] font-bold uppercase tracking-widest border border-red-500/20 px-3 py-1 rounded-md" onclick="return confirm('Remove item?')">Remove</a>
                                    </td>
                                </tr>
                                <?php endwhile; else: ?>
                                <tr>
                                    <td colspan="4" class="py-20 text-center text-gray-700 uppercase tracking-widest text-xs italic">Cart empty: No parts selected</td>
                                </tr>
                                <?php endif; ?>
                            </tbody>
                        </table>
                    </div>
                    
                    <div class="mt-8 flex justify-between items-center pt-6 border-t border-white/5">
                        <a href="cart.php?action=clear" class="text-[9px] font-bold uppercase text-red-500/50 hover:text-red-500 transition" onclick="return confirm('Clear entire cart?')">Clear All Items</a>
                        <div class="text-right">
                            <p class="text-[10px] uppercase text-gray-600 font-bold">Grand Total</p>
                            <p class="text-3xl font-bold text-green-500 tracking-tighter">Rp <?php echo number_format($grand_total, 0, ',', '.'); ?></p>
                        </div>
                    </div>
                </div>
            </div>

            <div class="lg:col-span-1">
                <div class="glass p-8 sticky top-28 border-t-4 border-green-600">
                    <h3 class="text-xs font-bold uppercase tracking-widest text-green-500 mb-6 flex items-center gap-2">
                        <span>📦</span> Order Summary
                    </h3>
                    
                    <form method="POST" action="cart.php" class="space-y-6">
                        <div class="space-y-2">
                            <label class="text-[10px] uppercase text-gray-500 font-bold ml-1">Notes</label>
                            <textarea name="address" rows="3" required placeholder="Es/ Panas, Pedes/ Tidak, dll..." 
                                      class="w-full p-4 rounded-xl text-xs"></textarea>
                        </div>

                        <div class="space-y-3">
                            <label class="text-[10px] uppercase text-gray-500 font-bold ml-1">Payment Protocol</label>
                            
                            <label class="flex items-center p-3 bg-white/[0.02] border border-white/5 rounded-xl cursor-pointer hover:border-green-500/50 transition">
                                <input type="radio" name="payment_method" value="E-Wallet" class="accent-green-500" required>
                                <span class="ml-3 text-[10px] font-bold uppercase text-gray-400">Digital E-Wallet</span>
                            </label>
                            
                            <label class="flex items-center p-3 bg-white/[0.02] border border-white/5 rounded-xl cursor-pointer hover:border-green-500/50 transition">
                                <input type="radio" name="payment_method" value="Bank Transfer" class="accent-green-500">
                                <span class="ml-3 text-[10px] font-bold uppercase text-gray-400">Direct Bank Transfer</span>
                            </label>
                            
                            <label class="flex items-center p-3 bg-white/[0.02] border border-white/5 rounded-xl cursor-pointer hover:border-green-500/50 transition">
                                <input type="radio" name="payment_method" value="COD" class="accent-green-500">
                                <span class="ml-3 text-[10px] font-bold uppercase text-gray-400">Cash</span>
                            </label>
                        </div>

                        <button type="submit" name="place_order" 
                                class="w-full bg-green-600 text-black py-4 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-white transition shadow-lg shadow-green-600/10">
                            Finalize Order
                        </button>
                    </form>
                </div>
            </div>

        </div>
    </div>

    <footer class="text-center py-10 text-[9px] uppercase tracking-[0.5em] text-green-500/20 mt-auto">
        &copy; 2023 | WARKOP REBAHAN
    </footer>
</body>
</html>
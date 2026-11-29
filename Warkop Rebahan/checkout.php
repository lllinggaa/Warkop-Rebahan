<?php
include 'db_config.php';
session_start();

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

$user_id = $_SESSION['user_id'];
$order_id = isset($_GET['order_id']) ? intval($_GET['order_id']) : 0;

if ($order_id > 0) {
    // Ambil data order
    $sql = "SELECT * FROM orders WHERE id = ? AND user_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("ii", $order_id, $user_id);
    $stmt->execute();
    $order_result = $stmt->get_result();

    if ($order_result->num_rows > 0) {
        $order = $order_result->fetch_assoc();
        // Ambil item produk dalam order tersebut
        $stmt_items = $conn->prepare("SELECT * FROM order_items WHERE order_id = ?");
        $stmt_items->bind_param("i", $order_id);
        $stmt_items->execute();
        $items_result = $stmt_items->get_result();
    } else {
        die("Order tidak ditemukan.");
    }
} else {
    die("ID Order tidak valid.");
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Order Success - WARUNG REBAHAN</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&display=swap" rel="stylesheet">
    <style>
        body { font-family: 'Poppins', sans-serif; background: #05070a; color: #e2e8f0; }
        .glass-card { background: rgba(255, 255, 255, 0.02); backdrop-filter: blur(10px); border: 1px solid rgba(255, 255, 255, 0.05); border-radius: 24px; }
        .receipt-line { border-bottom: 2px dashed rgba(255, 255, 255, 0.1); }
        .btn-primary { background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); color: #000; transition: all 0.3s ease; }
        .btn-primary:hover { opacity: 0.9; transform: translateY(-2px); box-shadow: 0 10px 20px rgba(34, 197, 94, 0.2); }
    </style>
</head>
<body class="min-h-screen flex items-center justify-center p-6">
    
    <div class="max-w-md w-full glass-card p-8 shadow-2xl relative overflow-hidden">
        <div class="absolute -top-10 -right-10 w-32 h-32 bg-green-500/10 rounded-full blur-3xl"></div>
        <div class="absolute -bottom-10 -left-10 w-32 h-32 bg-green-500/5 rounded-full blur-3xl"></div>

        <div class="text-center mb-10">
            <div class="bg-green-500/20 text-green-500 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl shadow-[0_0_30px_rgba(34,197,94,0.2)]">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
                </svg>
            </div>
            <h2 class="text-2xl font-bold text-white tracking-tight">Payment Received!</h2>
            <p class="text-gray-500 text-xs uppercase tracking-[0.2em] mt-2">Order Confirmed</p>
        </div>

        <div class="space-y-4 mb-8">
            <div class="flex justify-between items-center">
                <span class="text-gray-400 font-medium text-base">Nomor Antrean</span>
                <span class="font-mono text-green-500 font-extrabold text-xl tracking-wide">#<?php echo $order['id']; ?></span>
            </div>
            <div class="flex justify-between items-center text-sm">
                <span class="text-gray-500 font-medium">Method</span>
                <span class="text-white font-semibold uppercase tracking-wider"><?php echo $order['payment_method']; ?></span>
            </div>
            <div class="flex justify-between items-start text-sm">
                <span class="text-gray-500 font-medium">Notes</span>
                <span class="text-white font-semibold text-right max-w-[180px] leading-relaxed"><?php echo htmlspecialchars($order['address']); ?></span>
            </div>
        </div>

        <div class="receipt-line mb-8"></div>

        <div class="space-y-4 mb-8">
            <h3 class="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-4">Purchased Items</h3>
            <?php while ($item = $items_result->fetch_assoc()): ?>
            <div class="flex justify-between items-center text-sm">
                <div class="flex flex-col">
                    <span class="text-white font-medium"><?php echo htmlspecialchars($item['product_name']); ?></span>
                    <span class="text-gray-600 text-xs">Qty: <?php echo $item['quantity']; ?></span>
                </div>
                <span class="text-white font-mono text-xs">Rp <?php echo number_format($item['product_price'] * $item['quantity'], 0, ',', '.'); ?></span>
            </div>
            <?php endwhile; ?>
        </div>

        <div class="bg-white/5 rounded-2xl p-6 flex justify-between items-center border border-white/5">
            <span class="text-xs font-bold text-gray-400 uppercase tracking-widest">Total Paid</span>
            <span class="text-2xl font-bold text-green-500 font-mono">Rp <?php echo number_format($order['total'], 0, ',', '.'); ?></span>
        </div>

        <div class="mt-10 space-y-3">
            <a href="index.php" class="block w-full text-center btn-primary font-bold py-4 rounded-2xl text-[11px] uppercase tracking-[0.2em]">
                Continue Shopping
            </a>
            <p class="text-center text-[9px] text-gray-600 uppercase tracking-widest">A copy of the receipt has been saved to your account</p>
        </div>
    </div>

    <div class="fixed bottom-6 text-center w-full">
        <p class="text-[10px] text-gray-700 uppercase tracking-[0.5em]">&copy; 2026 | WARKOP REBAHAN</p>
    </div>

</body>
</html>
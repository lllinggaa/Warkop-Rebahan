<?php
session_start();
include 'db_config.php';

// 1. PROTEKSI ADMIN
if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'admin') {
    header("Location: login.php");
    exit();
}

$message = "";

// 2. LOGIKA: UPDATE HARGA, STOK & KATEGORI
if (isset($_POST['update_product'])) {
    $id = $_POST['product_id'];
    $category = htmlspecialchars($_POST['category']); // <-- TAMBAHAN UPDATE KATEGORI
    $price = $_POST['price'];
    $stock = $_POST['stock'];
    
    $stmt = $conn->prepare("UPDATE products SET category = ?, price = ?, stock = ? WHERE id = ?");
    $stmt->bind_param("sdii", $category, $price, $stock, $id);
    if($stmt->execute()) $message = "✅ Product updated!";
}

// 3. LOGIKA: UPDATE STATUS ORDER
if (isset($_POST['update_order_status'])) {
    $order_id = $_POST['order_id'];
    $status = $_POST['status'];
    $stmt = $conn->prepare("UPDATE orders SET status = ? WHERE id = ?");
    $stmt->bind_param("si", $status, $order_id);
    if($stmt->execute()) $message = "📦 Order #$order_id updated to $status!";
}

// 4. LOGIKA: HAPUS PRODUK
if (isset($_GET['delete_id'])) {
    $delete_id = intval($_GET['delete_id']);
    $stmt = $conn->prepare("DELETE FROM products WHERE id = ?");
    $stmt->bind_param("i", $delete_id);
    if ($stmt->execute()) header("Location: admin_dashboard.php?status=deleted");
}

// 5. LOGIKA: UPLOAD PRODUK
if ($_SERVER['REQUEST_METHOD'] == 'POST' && isset($_POST['upload_product'])) {
    $product_name = htmlspecialchars($_POST['product_name']);
    $category = htmlspecialchars($_POST['category']);
    $price = $_POST['price'];
    $description = htmlspecialchars($_POST['description']);
    $stock = intval($_POST['stock']);
    
    if (!empty($_FILES['image']['name'])) {
        $target_dir = "product_images/";
        if (!is_dir($target_dir)) mkdir($target_dir, 0777, true);
        $target_file = $target_dir . time() . "_" . basename($_FILES["image"]["name"]);

        if (move_uploaded_file($_FILES["image"]["tmp_name"], $target_file)) {
            $stmt = $conn->prepare("INSERT INTO products (name, category, description, price, stock, image) VALUES (?, ?, ?, ?, ?, ?)");
            $stmt->bind_param("sssdis", $product_name, $category, $description, $price, $stock, $target_file);
            $stmt->execute();
            header("Location: admin_dashboard.php?status=success");
        }
    }
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>WARUNG REBAHAN - DASHBOARD</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600&display=swap" rel="stylesheet">
    <style>
        html { scroll-behavior: smooth; }
        body { font-family: 'Poppins', sans-serif; background: #05070a; color: #e2e8f0; }
        .glass-nav { background: rgba(0, 0, 0, 0.7); backdrop-filter: blur(12px); border: 1px solid rgba(34, 197, 94, 0.1); }
        .glass-card { background: rgba(255, 255, 255, 0.02); backdrop-filter: blur(10px); border: 1px solid rgba(255, 255, 255, 0.05); border-radius: 20px; }
        input, textarea, select { background: rgba(255, 255, 255, 0.03) !important; border: 1px solid rgba(255, 255, 255, 0.08) !important; color: white !important; outline: none; }
        select option { background: #0f172a; color: white; }
        input:focus, textarea:focus, select:focus { border-color: #22c55e !important; background: rgba(34, 197, 94, 0.05) !important; }
        .btn-primary { background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); color: #000; font-weight: 600; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-thumb { background: #22c55e; border-radius: 10px; }
    </style>
</head>
<body class="p-4 md:p-6 min-h-screen">

    <header class="max-w-7xl mx-auto flex justify-between items-center px-8 py-4 glass-nav mb-10 sticky top-4 z-50 rounded-2xl shadow-2xl">
        <div class="flex items-center gap-2">
            <div class="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center font-black text-black">S</div>
            <div class="text-lg font-bold tracking-tighter uppercase">WARUNG REBAHAN🛒 <span class="text-green-500">Admin</span></div>
        </div>
        <nav class="hidden md:flex gap-8 text-[10px] font-bold uppercase tracking-[0.2em]">
            <a href="#inventory" class="text-gray-400 hover:text-green-400 transition">Inventory</a>
            <a href="#orders" class="text-gray-400 hover:text-green-400 transition">Orders</a>
            <a href="index.php" class="text-gray-400 hover:text-green-400 transition">View Site</a>
        </nav>
        <a href="logout.php" class="bg-red-500/10 text-red-500 border border-red-500/20 px-5 py-2 rounded-xl text-[10px] font-bold uppercase hover:bg-red-500 hover:text-white transition">Logout</a>
    </header>

    <main class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        <div class="lg:col-span-4">
            <div class="glass-card p-8 sticky top-28 border-t-4 border-green-500/50 shadow-xl">
                <h2 class="text-xs font-bold uppercase tracking-widest text-green-500 mb-6 flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 4v16m8-8H4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    Add New Product
                </h2>
                <form method="POST" enctype="multipart/form-data" class="space-y-4">
                    <input type="text" name="product_name" placeholder="Product Name" required class="w-full p-4 rounded-xl text-xs">
                    
                    <select name="category" required class="w-full p-4 rounded-xl text-xs cursor-pointer">
                        <option value="" disabled selected>Pilih Kategori Produk</option>
                        <option value="Minuman">Minuman</option>
                        <option value="MakananBerat">Makanan Berat</option>
                        <option value="MiInstan">Mie Instan</option>
                    </select>

                    <textarea name="description" placeholder="Short description..." rows="3" required class="w-full p-4 rounded-xl text-xs resize-none"></textarea>
                    <div class="grid grid-cols-2 gap-4">
                        <input type="number" step="0.01" name="price" placeholder="Price" required class="w-full p-4 rounded-xl text-xs">
                        <input type="number" name="stock" placeholder="Stock Qty" required class="w-full p-4 rounded-xl text-xs">
                    </div>
                    <div class="p-4 bg-white/5 border border-dashed border-white/10 rounded-xl">
                        <label class="text-[9px] uppercase text-gray-500 font-bold block mb-2">Product Image</label>
                        <input type="file" name="image" accept="image/*" required class="w-full text-[10px] text-gray-400 file:mr-4 file:py-1 file:px-3 file:rounded file:bg-green-600/20 file:text-green-400 file:border-0 cursor-pointer">
                    </div>
                    <button type="submit" name="upload_product" class="w-full btn-primary py-4 rounded-xl text-[10px] uppercase tracking-widest transition active:scale-95">Publish Product</button>
                </form>
            </div>
        </div>

        <div class="lg:col-span-8 space-y-12">
            <?php if ($message): ?>
                <div class="p-4 bg-green-500/10 border border-green-500/20 text-green-400 text-xs rounded-xl animate-pulse"><?= $message ?></div>
            <?php endif; ?>

            <section id="inventory" class="glass-card p-8 shadow-xl">
                <h2 class="text-sm font-bold uppercase tracking-widest mb-8 flex items-center gap-2 text-green-500">
                    <span class="w-2 h-2 bg-green-500 rounded-full"></span> Inventory Management
                </h2>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <?php
                    $result = $conn->query("SELECT * FROM products ORDER BY id DESC");
                    while ($row = $result->fetch_assoc()):
                    ?>
                    <div class="bg-black/40 border border-white/5 p-4 rounded-2xl flex flex-col gap-4">
                        <div class="flex gap-4">
                            <img src="<?= $row['image'] ?>" class="w-20 h-20 object-cover rounded-xl border border-white/10">
                            <div class="flex-1 min-w-0">
                                <span class="text-[8px] font-bold uppercase tracking-widest text-green-500"><?= htmlspecialchars($row['category'] ?? 'Belum ada kategori') ?></span>
                                <h3 class="text-xs font-bold text-white truncate"><?= $row['name'] ?></h3>
                                <p class="text-[9px] text-gray-500 line-clamp-1 mt-1"><?= $row['description'] ?></p>
                                <div class="flex gap-2 mt-3">
                                    <a href="?delete_id=<?= $row['id'] ?>" onclick="return confirm('Delete?')" class="text-red-500/50 hover:text-red-500 transition">
                                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                                    </a>
                                </div>
                            </div>
                        </div>
                        
                        <!-- FORM UPDATE KATEGORI, HARGA & STOK -->
                        <form action="" method="POST" class="flex flex-col gap-2 border-t border-white/5 pt-3">
                            <input type="hidden" name="product_id" value="<?= $row['id'] ?>">
                            <select name="category" required class="w-full p-2 text-[10px] rounded-lg cursor-pointer">
                                <option value="" disabled <?= empty($row['category']) ? 'selected' : '' ?>>Pilih Kategori</option>
                                <option value="Minuman" <?= ($row['category'] ?? '') == 'Minuman' ? 'selected' : '' ?>>Minuman</option>
                                <option value="MakananBerat" <?= ($row['category'] ?? '') == 'MakananBerat' ? 'selected' : '' ?>>Makanan Berat</option>
                                <option value="MiInstan" <?= ($row['category'] ?? '') == 'MiInstan' ? 'selected' : '' ?>>Mie Instan</option>
                            </select>
                            <div class="flex items-end gap-2">
                                <div class="flex-1"><input type="number" name="price" value="<?= $row['price'] ?>" step="0.01" class="w-full p-2 text-[10px] rounded-lg"></div>
                                <div class="flex-1"><input type="number" name="stock" value="<?= $row['stock'] ?>" class="w-full p-2 text-[10px] rounded-lg"></div>
                                <button type="submit" name="update_product" class="bg-green-600/20 text-green-500 p-2 rounded-lg hover:bg-green-600 hover:text-black transition">
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M5 13l4 4L19 7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                                </button>
                            </div>
                        </form>
                    </div>
                    <?php endwhile; ?>
                </div>
            </section>

            <section id="orders" class="glass-card p-8 shadow-xl">
                <h2 class="text-sm font-bold uppercase tracking-widest mb-8 flex items-center gap-2 text-green-500">
                    <span class="w-2 h-2 bg-green-500 rounded-full animate-ping"></span> Live Orders
                </h2>
                <div class="overflow-x-auto">
                    <table class="w-full text-left text-[10px]">
                        <thead>
                            <tr class="text-gray-500 border-b border-white/5 uppercase tracking-widest font-bold">
                                <th class="pb-4 px-2">Order ID</th>
                                <th class="pb-4">Customer ID</th>
                                <th class="pb-4">Total</th>
                                <th class="pb-4">Status</th>
                                <th class="pb-4 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-white/5">
                            <?php
                            $orders = $conn->query("SELECT * FROM orders ORDER BY id DESC");
                            while ($order = $orders->fetch_assoc()):
                            ?>
                            <tr class="hover:bg-white/[0.01] transition">
                                <td class="py-4 px-2 font-mono text-green-500">#<?= $order['id'] ?></td>
                                <td class="py-4 text-gray-400"><?= $order['user_id'] ?></td>
                                <td class="py-4 font-bold text-white">Rp <?= number_format($order['total'], 0, ',', '.') ?></td>
                                <td class="py-4">
                                    <span class="px-2 py-1 rounded text-[8px] font-bold uppercase 
                                        <?= $order['status'] == 'Ready To Pickup' ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500' ?>">
                                        <?= $order['status'] ?>
                                    </span>
                                </td>
                                <td class="py-4 text-right">
                                    <form action="" method="POST" class="inline-flex gap-2">
                                        <input type="hidden" name="order_id" value="<?= $order['id'] ?>">
                                        <select name="status" class="bg-black border border-white/10 text-[9px] p-1 rounded-lg">
                                            <option value="Pending" <?= $order['status'] == 'Pending' ? 'selected' : '' ?>>Pending</option>
                                            <option value="Ready To Pickup" <?= $order['status'] == 'Ready To Pickup' ? 'selected' : '' ?>>Ready To Pickup</option>
                                        </select>
                                        <button type="submit" name="update_order_status" class="bg-green-500 text-black p-1 rounded hover:bg-white transition shadow-lg">
                                            <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M5 13l4 4L19 7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
                                        </button>
                                    </form>
                                </td>
                            </tr>
                            <?php endwhile; ?>
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    </main>

    <footer class="py-20 text-center text-gray-700 text-[10px] uppercase tracking-[0.5em]">
        &copy; 2026 | WARKOP REBAHAN🛒
    </footer>

</body>
</html>
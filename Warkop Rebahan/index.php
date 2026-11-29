<?php
session_start();
include 'db_config.php';

// Proteksi Session: Ambil data user & role jika sudah login
$is_logged_in = isset($_SESSION['user_id']);
$user_name = $is_logged_in ? $_SESSION['full_name'] : '';
$user_role = isset($_SESSION['role']) ? $_SESSION['role'] : 'guest';

// Tangkap kategori dari URL buat filter produk
$category_filter = isset($_GET['category']) ? htmlspecialchars($_GET['category']) : '';
?>

<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>WARKOP REBAHAN</title>
    <link rel="icon" href="favicon.png" type="image/x-icon">
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&display=swap" rel="stylesheet">
    <style>
        body {
            font-family: 'Poppins', sans-serif;
            /* Background dominan hitam dengan gambar */
            background: linear-gradient(rgba(0, 0, 0, 0.85), rgba(0, 0, 0, 0.95)), url('sakastore.jpg') no-repeat center center fixed;
            background-size: cover;
            color: white;
            scroll-behavior: smooth;
        }
        .glass {
            background: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(15px);
            border: 1px solid rgba(34, 197, 94, 0.2); /* Border hijau tipis */
            border-radius: 24px;
        }
        .nav-glass {
            background: rgba(0, 0, 0, 0.6);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.05);
        }
        .product-card {
            transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .product-card:hover {
            transform: translateY(-12px);
            border-color: #22c55e; /* Hover warna hijau */
            box-shadow: 0 20px 40px rgba(34, 197, 94, 0.15);
        }
        /* Custom Scrollbar biar senada */
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-track { background: #000; }
        ::-webkit-scrollbar-thumb { background: #22c55e; border-radius: 10px; }
    </style>
</head>

<body class="min-h-screen flex flex-col">
    <header class="sticky top-4 z-50 mx-4 md:mx-10 mt-4 nav-glass rounded-2xl px-6 py-4 flex justify-between items-center shadow-2xl">
        <div class="flex items-center gap-2">
            <a href="index.php" class="text-xl font-bold tracking-tighter hover:text-green-400 transition">WARKOP <span class="text-green-500">🛒</span></a>
        </div>

        <nav class="hidden md:flex gap-8 text-[10px] font-bold uppercase tracking-[0.2em]">
            <a href="index.php" class="text-green-400">Home</a>
            <a href="index.php#categories" class="hover:text-green-400 transition">Categories</a>
            <a href="#products" class="hover:text-green-400 transition">Collection</a>
        </nav>

        <div class="flex items-center gap-4">
            <?php if ($is_logged_in): ?>
                <div class="flex items-center gap-3">
                    <span class="hidden md:block text-[9px] uppercase tracking-widest text-gray-400 italic">Hi, <?php echo explode(' ', $user_name)[0]; ?></span>
                    
                    <?php if($user_role === 'admin'): ?>
                        <a href="admin_dashboard.php" class="text-[10px] font-bold uppercase tracking-widest bg-green-600 px-5 py-2 rounded-xl hover:bg-green-700 transition shadow-lg shadow-green-500/20">Admin Panel</a>
                    <?php else: ?>
                        <a href="user_dashboard.php" class="text-[10px] font-bold uppercase tracking-widest bg-green-600 px-5 py-2 rounded-xl hover:bg-green-700 transition shadow-lg shadow-green-500/20">Dashboard</a>
                        <a href="cart.php" class="text-[10px] font-bold uppercase bg-white/10 px-4 py-2 rounded-xl hover:bg-white/20 transition text-green-400">🛒</a>
                    <?php endif; ?>
                </div>
            <?php else: ?>
                <a href="login.php" class="text-[10px] font-bold uppercase tracking-widest hover:text-green-400 transition">Login</a>
                <a href="register.php" class="text-[10px] font-bold uppercase tracking-widest bg-green-600 px-5 py-2 rounded-xl hover:bg-green-700 transition shadow-lg shadow-green-500/20">Join</a>
            <?php endif; ?>
        </div>
    </header>

    <section class="text-center py-28 px-6">
        <div class="glass max-w-4xl mx-auto p-12 md:p-20">
            <h1 class="text-5xl md:text-7xl font-bold mb-6 tracking-tighter leading-tight uppercase">WARKOP <br><span class="text-green-500 underline decoration-green-500/30">REBAHAN</span></h1>
            <p class="text-lg mb-10 opacity-70 leading-relaxed text-gray-300 max-w-2xl mx-auto">
                Tempat ngopi santai sekaligus makan kenyang tanpa bikin kantong bolong.
            </p>
            <a href="#products" class="inline-block bg-green-500 text-black px-12 py-4 rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-white transition duration-500 shadow-xl shadow-green-500/20">
                Explore Shop
            </a>
        </div>
    </section>

    <section id="categories" class="py-16 px-6 scroll-mt-28">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <a href="index.php?category=Minuman#products" class="glass overflow-hidden group border-green-500/10">
                <div class="h-56 overflow-hidden relative">
                    <img src="kategori/minuman.jpg" class="w-full h-full object-cover grayscale group-hover:grayscale-0 transition duration-700 group-hover:scale-110">
                    <div class="absolute inset-0 bg-green-900/20 group-hover:bg-transparent transition duration-500"></div>
                </div>
                <div class="p-6 text-center">
                    <h3 class="text-xl font-bold group-hover:text-green-400 transition">Minuman</h3>
                    <p class="text-[9px] uppercase tracking-widest text-green-500 mt-1">Aneka Macam Minuman</p>
                </div>
            </a>

            <a href="index.php?category=MakananBerat#products" class="glass overflow-hidden group border-green-500/10">
                <div class="h-56 overflow-hidden relative">
                    <img src="kategori/makananberat.jpg" class="w-full h-full object-cover grayscale group-hover:grayscale-0 transition duration-700 group-hover:scale-110">
                    <div class="absolute inset-0 bg-green-900/20 group-hover:bg-transparent transition duration-500"></div>
                </div>
                <div class="p-6 text-center">
                    <h3 class="text-xl font-bold group-hover:text-green-400 transition">Makanan Berat</h3>
                    <p class="text-[9px] uppercase tracking-widest text-green-500 mt-1">Aneka Macam Makanan Berat</p>
                </div>
            </a>

            <a href="index.php?category=MiInstan#products" class="glass overflow-hidden group border-green-500/10">
                <div class="h-56 overflow-hidden relative">
                    <img src="kategori/miinstan.jpg" class="w-full h-full object-cover grayscale group-hover:grayscale-0 transition duration-700 group-hover:scale-110">
                    <div class="absolute inset-0 bg-green-900/20 group-hover:bg-transparent transition duration-500"></div>
                </div>
                <div class="p-6 text-center">
                    <h3 class="text-xl font-bold group-hover:text-green-400 transition">Mie Instan</h3>
                    <p class="text-[9px] uppercase tracking-widest text-green-500 mt-1">Aneka Macam Mie Instan</p>
                </div>
            </a>
        </div>
    </section>

    <section id="products" class="py-20 px-6 max-w-7xl mx-auto w-full">
        <div class="flex flex-col md:flex-row justify-between items-end mb-16 gap-6">
            <div>
                <h2 class="text-4xl font-bold tracking-tighter uppercase">Product <span class="text-green-500">Gallery</span></h2>
                <div class="flex items-center gap-3 mt-2">
                    <div class="h-[1px] w-12 bg-green-500"></div>
                    <p class="text-gray-400 text-[10px] uppercase tracking-[0.3em]">
                        <?php echo $category_filter ? "Viewing: <span class='text-green-400'>$category_filter</span>" : "All Components"; ?>
                    </p>
                </div>
            </div>
            <?php if($category_filter): ?>
                <a href="index.php#products" class="text-[9px] font-bold uppercase tracking-widest bg-green-500/10 border border-green-500/20 text-green-400 px-6 py-2 rounded-full hover:bg-green-500 hover:text-black transition">Reset Filter</a>
            <?php endif; ?>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <?php
            $search = "%$category_filter%";
            $sql = $category_filter ? "SELECT * FROM products WHERE name LIKE ? OR category LIKE ? ORDER BY id DESC" : "SELECT * FROM products ORDER BY id DESC";
            
            $stmt = $conn->prepare($sql);
            if($category_filter) $stmt->bind_param("ss", $search, $search);
            $stmt->execute();
            $result = $stmt->get_result();

            if ($result->num_rows > 0) {
                while ($row = $result->fetch_assoc()) {
                    $display_price = number_format($row['price'] * 1000, 0, ',', '.');
                    $stock = (int)$row['stock'];
                    ?>
                    <div class="glass overflow-hidden flex flex-col product-card group">
                        <div class="relative h-72 overflow-hidden">
                            <img src="<?php echo $row['image']; ?>" class="w-full h-full object-cover group-hover:scale-110 transition duration-700 <?php echo ($stock <= 0) ? 'grayscale opacity-50' : ''; ?>">
                            <div class="absolute inset-0 bg-gradient-to-t from-black via-transparent opacity-80"></div>
                            
                            <?php if ($stock <= 0): ?>
                                <div class="absolute top-4 left-4 bg-red-600 text-[8px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">Sold Out</div>
                            <?php endif; ?>
                        </div>
                        
                        <div class="p-6 flex-grow">
                            <h3 class="text-xs font-bold uppercase tracking-widest text-green-500 mb-1"><?php echo htmlspecialchars($row['category'] ?? 'Premium'); ?></h3>
                            <h2 class="text-sm font-bold uppercase mb-2 group-hover:text-green-400 transition"><?php echo htmlspecialchars($row['name']); ?></h2>
                            <p class="text-white font-bold text-xl mb-1">Rp <?php echo $display_price; ?></p>
                            <p class="text-[9px] uppercase tracking-widest <?php echo ($stock > 0) ? 'text-green-400 font-bold' : 'text-red-500 font-bold'; ?>">
                            Stock: <?php echo ($stock > 0) ? 'Ready' : 'Out Of Stock'; ?>
</p>
                        </div>

                        <div class="p-4 bg-white/5 border-t border-white/5 text-center">
                            <?php if (!$is_logged_in): ?>
                                <a href="login.php" class="block w-full py-3 text-white/40 hover:text-green-400 text-[9px] font-bold uppercase tracking-widest transition">
                                    Login to Purchase
                                </a>
                            <?php elseif ($user_role === 'admin'): ?>
                                <a href="admin_dashboard.php" class="block w-full py-3 bg-green-600/10 text-green-400 rounded-xl text-[9px] font-bold uppercase tracking-widest border border-green-600/20 hover:bg-green-600 hover:text-white transition">
                                    Manage Stock
                                </a>
                            <?php elseif ($stock > 0): ?>
                                <a href="add_to_cart.php?id=<?php echo $row['id']; ?>" class="block w-full py-3 bg-green-600 text-black rounded-xl text-[9px] font-bold uppercase tracking-widest hover:bg-white transition shadow-lg shadow-green-600/10">
                                    Add to Cart
                                </a>
                            <?php else: ?>
                                <button disabled class="block w-full py-3 bg-white/5 text-gray-600 rounded-xl text-[9px] font-bold uppercase tracking-widest cursor-not-allowed">
                                    Out of Stock
                                </button>
                            <?php endif; ?>
                        </div>
                    </div>
                    <?php
                }
            } else {
                echo "<div class='col-span-full py-32 text-center opacity-20 uppercase tracking-[1em] text-xs text-green-500'>No Items Found</div>";
            }
            ?>
        </div>
    </section>

    <footer class="text-center py-20 bg-black/80 border-t border-green-500/10 mt-auto">
        <div class="mb-8">
            <a href="index.php" class="text-2xl font-bold tracking-tighter">WARKOP REBAHAN <span class="text-green-500"></span></a>
        </div>
        <p class="text-[9px] uppercase tracking-[0.2em] opacity-30 text-green-500">&copy; Tempat ngopi santai sekaligus makan kenyang tanpa bikin kantong bolong.</p>
    </footer>
</body>
</html>
<?php
session_start();
include 'db_config.php';
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>About Us - WARUNG REBAHAN🛒</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&display=swap" rel="stylesheet">
    <style>
        body {
            font-family: 'Poppins', sans-serif;
            background-image: url('sakastore.jpg');
            background-size: cover;
            background-position: center;
            background-attachment: fixed;
            color: white;
        }
        .glass {
            background: rgba(0, 0, 0, 0.7);
            backdrop-filter: blur(15px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 24px;
        }
        .nav-glass {
            background: rgba(0, 0, 0, 0.4);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.1);
        }
    </style>
</head>
<body class="min-h-screen flex flex-col">

    <header class="sticky top-4 z-50 mx-6 mt-4 nav-glass rounded-2xl px-8 py-4 flex justify-between items-center">
        <div class="text-xl font-bold tracking-tighter">
            <a href="index.php">WARUNG REBAHAN <span class="text-indigo-500">🛒</span></a>
        </div>
        <nav class="hidden md:flex gap-8 text-[10px] font-bold uppercase tracking-widest">
            <a href="index.php" class="hover:text-indigo-400 transition">Home</a>
            <a href="about.php" class="text-indigo-400">About</a>
            <a href="index.php#products" class="hover:text-indigo-400 transition">Collection</a>
        </nav>
        <div>
            <?php if (isset($_SESSION['user_id'])): ?>
                <a href="user_dashboard.php" class="bg-indigo-600 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-indigo-700 transition">Dashboard</a>
            <?php else: ?>
                <a href="login.php" class="bg-indigo-600 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-indigo-700 transition">Login</a>
            <?php endif; ?>
        </div>
    </header>

    <main class="flex-grow container mx-auto px-6 py-20">
        <div class="max-w-4xl mx-auto glass p-10 md:p-16">
            <h1 class="text-4xl md:text-5xl font-bold mb-8 text-center tracking-tight">Our <span class="text-indigo-500">Story.</span></h1>
            
            <div class="space-y-8 text-gray-300 leading-relaxed text-lg">
                <p>
                    Selamat datang di <span class="font-bold text-white">Warung Rebahan🛒</span>. Tempat ngopi santai sekaligus makan kenyang tanpa bikin kantong bolong. Sejak tahun 2023, yang berlokasi di Bursa.
                </p>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-8 py-10">
                    <div class="border-l-4 border-indigo-500 pl-6">
                        <h3 class="text-white font-bold text-xl mb-2 italic">Authentic Jersey</h3>
                        <p class="text-sm">Kami menyediakan koleksi Jersey Manchester City terlengkap dan merchandise klub lainnya dengan kualitas terbaik.</p>
                    </div>
                    <div class="border-l-4 border-indigo-500 pl-6">
                        <h3 class="text-white font-bold text-xl mb-2 italic">Urban Footwear</h3>
                        <p class="text-sm">Pilihan sepatu premium yang menggabungkan kenyamanan maksimal dengan gaya hidup modern.</p>
                    </div>
                </div>

                <p class="text-center italic text-indigo-400 font-semibold py-6 border-y border-white/5">
                    "Style is a way to say who you are without having to speak."
                </p>

                <div class="text-center pt-8">
                    <h2 class="text-2xl font-bold text-white mb-4">Kenapa Memilih Kami?</h2>
                    <ul class="flex flex-wrap justify-center gap-4 text-xs font-bold uppercase tracking-widest">
                        <li class="bg-white/5 px-4 py-2 rounded-full border border-white/10">100% High Quality</li>
                        <li class="bg-white/5 px-4 py-2 rounded-full border border-white/10">Fast Shipping</li>
                        <li class="bg-white/5 px-4 py-2 rounded-full border border-white/10">Exclusive Drops</li>
                    </ul>
                </div>
            </div>
        </div>
    </main>

    <footer class="text-center py-10 opacity-30 text-[10px] font-bold uppercase tracking-[0.5em]">
        &copy; 2023 | WARKOP REBAHAN
    </footer>

</body>
</html>
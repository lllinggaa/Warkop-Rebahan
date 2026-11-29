<?php
session_start();
include 'db_config.php';

// 1. PROTEKSI HALAMAN
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

// Jika yang login adalah ADMIN, lempar ke Admin Dashboard
if (isset($_SESSION['role']) && $_SESSION['role'] === 'admin') {
    header("Location: admin_dashboard.php");
    exit();
}

$user_id = $_SESSION['user_id'];
$user_role = $_SESSION['role']; 
$message = "";
$error = "";

// 2. LOGIKA UPDATE PROFIL, FOTO & PASSWORD
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    
    // Logika Update Profil & Foto
    if (isset($_POST['update_profile'])) {
        $full_name = htmlspecialchars($_POST['full_name']);
        $email = htmlspecialchars($_POST['email']);
        $phone = htmlspecialchars($_POST['phone']);
        $address = htmlspecialchars($_POST['address']);
        
        $upload_ok = true;
        $target_file = "";

        if (!empty($_FILES['profile_pic']['name'])) {
            $target_dir = "uploads/";
            if (!is_dir($target_dir)) mkdir($target_dir, 0777, true);
            
            $file_extension = strtolower(pathinfo($_FILES["profile_pic"]["name"], PATHINFO_EXTENSION));
            $allowed_extensions = array("jpg", "jpeg", "png", "webp");

            if (!in_array($file_extension, $allowed_extensions)) {
                $error = "Sorry, only JPG, JPEG, PNG & WEBP files are allowed.";
                $upload_ok = false;
            } else {
                $new_filename = "user_" . $user_id . "_" . time() . "." . $file_extension;
                $target_file = $target_dir . $new_filename;

                if (!move_uploaded_file($_FILES["profile_pic"]["tmp_name"], $target_file)) {
                    $error = "Failed to upload image.";
                    $upload_ok = false;
                }
            }
        }

        if ($upload_ok) {
            if (!empty($target_file)) {
                $update = $conn->prepare("UPDATE users SET full_name = ?, email = ?, phone = ?, address = ?, profile_picture = ? WHERE id = ?");
                $update->bind_param("sssssi", $full_name, $email, $phone, $address, $target_file, $user_id);
            } else {
                $update = $conn->prepare("UPDATE users SET full_name = ?, email = ?, phone = ?, address = ? WHERE id = ?");
                $update->bind_param("ssssi", $full_name, $email, $phone, $address, $user_id);
            }

            if ($update->execute()) {
                $_SESSION['full_name'] = $full_name; 
                $message = "Profile updated successfully!";
            } else {
                $error = "Database update failed.";
            }
        }
    }

    // Logika Ganti Password
    if (isset($_POST['change_password'])) {
        $new_pass = password_hash($_POST['new_password'], PASSWORD_DEFAULT);
        $update_pass = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
        $update_pass->bind_param("si", $new_pass, $user_id);
        if ($update_pass->execute()) {
            $message = "Password changed successfully!";
        }
    }
}

// 3. AMBIL DATA TERBARU
$stmt = $conn->prepare("SELECT * FROM users WHERE id = ?");
$stmt->bind_param("i", $user_id);
$stmt->execute();
$user = $stmt->get_result()->fetch_assoc();

// 4. AMBIL DATA TRANSAKSI
$orders_query = $conn->prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC");
$orders_query->bind_param("i", $user_id);
$orders_query->execute();
$orders_result = $orders_query->get_result();
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard - <?php echo htmlspecialchars($user['full_name']); ?> WARKOP REBAHAN🛒</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&display=swap" rel="stylesheet">
    <style>
        body { font-family: 'Poppins', sans-serif; background: #05070a; color: white; min-height: 100vh; }
        .glass { background: rgba(255, 255, 255, 0.02); backdrop-filter: blur(15px); border: 1px solid rgba(34, 197, 94, 0.1); }
        input, textarea { background: rgba(255, 255, 255, 0.03) !important; border: 1px solid rgba(255, 255, 255, 0.05) !important; color: white !important; transition: all 0.3s; }
        input:focus, textarea:focus { border-color: #22c55e !important; outline: none; background: rgba(34, 197, 94, 0.05) !important; }
        .nav-glass { background: rgba(0, 0, 0, 0.6); backdrop-filter: blur(12px); border: 1px solid rgba(34, 197, 94, 0.1); }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-thumb { background: #22c55e; border-radius: 10px; }
    </style>
</head>
<body class="p-4 md:p-8">

    <header class="nav-glass rounded-2xl px-6 py-4 flex justify-between items-center shadow-2xl max-w-6xl mx-auto mb-10">
        <a href="index.php" class="text-xl font-bold tracking-tighter uppercase">WARKOP REBAHAN🛒 <span class="text-green-500 italic">USER</span></a>
        <div class="flex items-center gap-6">
            <a href="cart.php" class="text-[10px] font-bold uppercase tracking-widest hover:text-green-400 transition">🛒 Cart</a>
            <a href="index.php" class="text-[10px] font-bold uppercase tracking-widest hover:text-green-400 transition">Back to Shop</a>
            <a href="logout.php" class="text-[10px] font-bold uppercase bg-red-600/10 text-red-400 border border-red-600/20 px-5 py-2 rounded-xl hover:bg-red-600 hover:text-white transition">Logout</a>
        </div>
    </header>

    <div class="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <div class="space-y-6">
            <div class="glass p-8 rounded-3xl text-center border-t-4 border-green-600">
                <?php 
                $photo_path = $user['profile_picture'];
                $photo = (!empty($photo_path) && file_exists($photo_path)) ? $photo_path : 'https://ui-avatars.com/api/?name='.urlencode($user['full_name']).'&background=22c55e&color=000&size=128'; 
                ?>
                <div class="relative inline-block">
                    <img src="<?php echo $photo; ?>" class="w-32 h-32 rounded-3xl mx-auto object-cover border-2 border-green-500/30 shadow-2xl">
                </div>
                
                <h2 class="text-xl font-bold mt-6 uppercase tracking-tight"><?php echo htmlspecialchars($user['full_name']); ?></h2>
                <p class="text-green-500/60 text-xs mb-4 font-semibold"><?php echo htmlspecialchars($user['email']); ?></p>
                <span class="px-3 py-1 rounded-full bg-green-500/10 text-green-500 text-[8px] font-bold uppercase tracking-widest border border-green-500/20">Verified Customer</span>
                
                <div class="mt-6">
                    <?php if($message): ?>
                        <div class="bg-green-500/10 text-green-400 text-[9px] py-3 rounded-xl mb-4 uppercase font-bold tracking-widest border border-green-500/20">
                            <?php echo $message; ?>
                        </div>
                    <?php endif; ?>
                    
                    <?php if($error): ?>
                        <div class="bg-red-500/10 text-red-400 text-[9px] py-3 rounded-xl mb-4 uppercase font-bold tracking-widest border border-red-500/20">
                            <?php echo $error; ?>
                        </div>
                    <?php endif; ?>
                </div>
            </div>

            <div class="glass p-6 rounded-3xl">
                <h3 class="text-xs font-bold uppercase tracking-widest text-gray-600 mb-4 px-1">Security Node</h3>
                <form method="POST" class="space-y-4">
                    <input type="password" name="new_password" placeholder="Set New Password" required class="w-full p-4 rounded-2xl text-xs">
                    <button type="submit" name="change_password" class="w-full bg-green-600/10 border border-green-600/20 text-green-500 hover:bg-green-600 hover:text-black py-4 rounded-2xl text-[10px] font-bold uppercase tracking-widest transition">Update Access Key</button>
                </form>
            </div>
        </div>

        <div class="lg:col-span-2 space-y-8">
            
            <div class="glass p-8 rounded-3xl">
                <h3 class="text-xs font-bold uppercase tracking-widest text-green-500 mb-8 border-b border-white/5 pb-4">Account Metadata</h3>
                <form method="POST" enctype="multipart/form-data" class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    <div class="md:col-span-2 space-y-2">
                        <label class="text-[10px] uppercase text-gray-600 font-bold ml-1">Identity Avatar</label>
                        <input type="file" name="profile_pic" accept="image/*" class="w-full p-2 text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-[10px] file:font-bold file:uppercase file:bg-green-600/10 file:text-green-500 hover:file:bg-green-600 hover:file:text-black transition cursor-pointer">
                    </div>

                    <div class="space-y-2">
                        <label class="text-[10px] uppercase text-gray-600 font-bold ml-1">Full Name</label>
                        <input type="text" name="full_name" value="<?php echo htmlspecialchars($user['full_name']); ?>" class="w-full p-4 rounded-2xl text-sm">
                    </div>
                    
                    <div class="space-y-2">
                        <label class="text-[10px] uppercase text-gray-600 font-bold ml-1">Email Connection</label>
                        <input type="email" name="email" value="<?php echo htmlspecialchars($user['email']); ?>" class="w-full p-4 rounded-2xl text-sm">
                    </div>
                    
                    <div class="space-y-2">
                        <label class="text-[10px] uppercase text-gray-600 font-bold ml-1">Communication Line</label>
                        <input type="text" name="phone" value="<?php echo htmlspecialchars($user['phone']); ?>" class="w-full p-4 rounded-2xl text-sm">
                    </div>
                    
                    <div class="space-y-2">
                        <label class="text-[10px] uppercase text-gray-600 font-bold ml-1">Logistics Point</label>
                        <textarea name="address" rows="1" class="w-full p-4 rounded-2xl text-sm"><?php echo htmlspecialchars($user['address']); ?></textarea>
                    </div>
                    
                    <button type="submit" name="update_profile" class="md:col-span-2 bg-green-600 text-black hover:bg-white py-4 rounded-2xl text-[10px] font-bold uppercase tracking-[0.2em] transition shadow-xl shadow-green-600/10 mt-2">Commit Profile Changes</button>
                </form>
            </div>

            <div class="glass p-8 rounded-3xl">
                <h3 class="text-xs font-bold uppercase tracking-widest text-green-500 mb-6 border-b border-white/5 pb-4">Order History</h3>
                <div class="overflow-x-auto">
                    <table class="w-full text-left">
                        <thead>
                            <tr class="text-[10px] uppercase text-gray-600 border-b border-white/5">
                                <th class="pb-4 px-2">Nomor Antrean</th>
                                <th class="pb-4">Amount</th>
                                <th class="pb-4">Method</th>
                                <th class="pb-4 text-right px-2">Status</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-white/5">
                            <?php if ($orders_result->num_rows > 0): ?>
                                <?php while ($order = $orders_result->fetch_assoc()): ?>
                                    <tr class="text-sm group hover:bg-green-500/[0.02] transition">
                                        <td class="py-5 px-2 font-extrabold text-2xl text-green-500">#<?php echo $order['id']; ?></td>
                                        <td class="py-5 font-semibold text-green-500/80">Rp <?php echo number_format($order['total'], 0, ',', '.'); ?></td>
                                        <td class="py-5 text-[10px] font-bold uppercase opacity-50 tracking-widest">
                                            <?php echo (strtoupper($order['payment_method']) === 'COD') ? 'Cash' : htmlspecialchars($order['payment_method']); ?>
                                        </td>
                                        <td class="py-5 text-right px-2">
                                            <?php 
                                                $status = $order['status'];
                                                $class = "bg-gray-500/20 text-gray-400";
                                                if($status == 'Pending') $class = "bg-yellow-500/20 text-yellow-500";
                                                if($status == 'Ready To Pickup' || $status == 'Ready To Pickup') $class = "bg-green-500/20 text-green-500";
                                                if($status == 'Cancelled') $class = "bg-red-500/20 text-red-500";
                                            ?>
                                            <span class="px-3 py-1 rounded-lg text-[9px] font-bold uppercase tracking-tighter <?php echo $class; ?>">
                                                <?php echo $status; ?>
                                            </span>
                                        </td>
                                    </tr>
                                <?php endwhile; ?>
                            <?php else: ?>
                                <tr>
                                    <td colspan="4" class="py-16 text-center text-xs italic text-gray-700 uppercase tracking-widest">Database empty: No orders logged</td>
                                </tr>
                            <?php endif; ?>
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    </div>

    <footer class="text-center py-12 text-[9px] uppercase tracking-[0.5em] text-green-500/20 mt-10">
        &copy; 2023 | WARKOP REBAHAN🛒
    </footer>

</body>
</html>
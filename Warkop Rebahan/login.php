<?php
// Database Configuration
include 'db_config.php';
session_start();

// Jika sudah login, tendang langsung ke dashboard masing-masing
if (isset($_SESSION['user_id'])) {
    if ($_SESSION['role'] === 'admin') {
        header("Location: admin_dashboard.php");
    } else {
        header("Location: user_dashboard.php");
    }
    exit();
}

// Handle Login Form Submission
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $email = $_POST['email'];
    $password = $_POST['password'];
    $role = $_POST['role']; 

    // Pake Prepared Statement biar aman dari SQL Injection
    $stmt = $conn->prepare("SELECT id, password, role, full_name FROM users WHERE email = ? AND role = ?");
    $stmt->bind_param("ss", $email, $role);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows == 1) {
        $user = $result->fetch_assoc();
        
        // Verifikasi password yang di-hash
        if (password_verify($password, $user['password'])) {
            // Regenerate session ID buat keamanan tambahan
            session_regenerate_id();
            
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['full_name'] = $user['full_name'];
            $_SESSION['role'] = $user['role'];

            // Redirect sesuai role
            if ($user['role'] === 'admin') {
                header("Location: admin_dashboard.php");
            } else {
                header("Location: user_dashboard.php");
            }
            exit();
        } else {
            echo "<script>alert('Password salah, bro! Coba cek lagi.');</script>";
        }
    } else {
        echo "<script>alert('Email atau Role nggak cocok di database kita.');</script>";
    }
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login - WARKOP REBAHAN🛒</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&display=swap" rel="stylesheet">
    <style>
        body {
            font-family: 'Poppins', sans-serif;
            background: linear-gradient(rgba(0, 0, 0, 0.9), rgba(0, 0, 0, 0.95)), url('sakastore.jpg') no-repeat center center fixed;
            background-size: cover;
            color-scheme: dark;
        }
        .glass {
            background: rgba(0, 0, 0, 0.85);
            backdrop-filter: blur(20px);
            border: 1px solid rgba(34, 197, 94, 0.2); /* Border hijau transparan */
            border-radius: 28px;
        }
        input, select {
            background: rgba(255, 255, 255, 0.03) !important;
            border: 1px solid rgba(255, 255, 255, 0.1) !important;
            color: white !important;
            transition: 0.3s;
        }
        input:focus, select:focus {
            border-color: #22c55e !important; /* Hijau saat fokus */
            background: rgba(34, 197, 94, 0.05) !important;
            box-shadow: 0 0 15px rgba(34, 197, 94, 0.2);
        }
        select option {
            background-color: #000 !important;
            color: white !important;
        }
    </style>
</head>
<body class="text-white min-h-screen flex flex-col">

    <header class="flex justify-center p-6">
        <a href="index.php" class="text-2xl font-bold tracking-tighter hover:text-green-400 transition text-white">
            SPAREPARTS <span class="text-green-500">⚙️</span>
        </a>
    </header>

    <div class="flex-grow flex items-center justify-center px-4">
        <div class="w-full max-w-md glass p-10 shadow-2xl">
            <div class="text-center mb-10">
                <h1 class="text-3xl font-bold mb-2 uppercase tracking-tighter">Welcome Back</h1>
                <p class="text-green-500/60 text-[10px] uppercase tracking-[0.3em] font-bold">Secure Authentication</p>
            </div>
            
            <form method="POST" action="">
                <div class="space-y-6">
                    <div>
                        <label class="block text-[10px] uppercase tracking-widest font-bold mb-2 text-gray-500 ml-1">Email Address</label>
                        <input type="email" name="email" placeholder="email@domain.com" required 
                               class="w-full p-4 rounded-2xl text-sm focus:outline-none">
                    </div>
                    
                    <div>
                        <label class="block text-[10px] uppercase tracking-widest font-bold mb-2 text-gray-500 ml-1">Password</label>
                        <input type="password" name="password" placeholder="••••••••" required 
                               class="w-full p-4 rounded-2xl text-sm focus:outline-none">
                    </div>
                    
                    <div>
                        <label class="block text-[10px] uppercase tracking-widest font-bold mb-2 text-gray-500 ml-1">Login As</label>
                        <select name="role" required class="w-full p-4 rounded-2xl text-sm focus:outline-none cursor-pointer">
                            <option value="user">Customer / User</option>
                            <option value="admin">Store Administrator</option>
                        </select>
                    </div>
                </div>
                
                <button type="submit" class="w-full bg-green-600 hover:bg-green-500 text-black py-4 rounded-2xl font-bold text-sm uppercase tracking-widest mt-10 transition-all transform active:scale-95 shadow-lg shadow-green-600/20">
                    Sign In Now
                </button>
            </form>

            <div class="mt-10 flex flex-col gap-3">
                <p class="text-center text-[10px] text-gray-600 uppercase tracking-widest mb-2 italic">New to Warkop Rebahan?</p>
                <div class="flex gap-4">
                    <a href="register.php" class="flex-1 text-center bg-white/5 border border-white/10 py-3 rounded-xl text-[10px] font-bold hover:border-green-500/50 hover:text-green-400 transition uppercase tracking-widest">Create Account</a>
                    <a href="index.php" class="flex-1 text-center bg-white/5 border border-white/10 py-3 rounded-xl text-[10px] font-bold hover:border-green-500/50 hover:text-green-400 transition uppercase tracking-widest">Guest View</a>
                </div>
            </div>
        </div>
    </div>

    <footer class="py-8 text-center opacity-30 text-[9px] uppercase tracking-[0.5em] text-green-500">
        &copy; 2023 | WARKOP REBAHAN🛒
    </footer>

</body>
</html>
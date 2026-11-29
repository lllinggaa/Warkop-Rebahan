<?php
// Database Configuration
include 'db_config.php';

// Handle Registration Form Submission
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $name = htmlspecialchars($_POST['name']);
    $email = htmlspecialchars($_POST['email']);
    $phone = htmlspecialchars($_POST['phone']);
    $location = htmlspecialchars($_POST['location']);
    $password = password_hash($_POST['password'], PASSWORD_DEFAULT);
    $role = $_POST['role'];

    // Insert into `users` table based on selected role
    $sql = "INSERT INTO users (full_name, email, phone, address, password, role) VALUES ('$name', '$email', '$phone', '$location', '$password', '$role')";

    if ($conn->query($sql)) {
        echo "<script>alert('Registration Successful! You can now log in.'); window.location='login.php';</script>";
    } else {
        echo "<script>alert('Error: Unable to register. Please try again later.');</script>";
    }
}
?>

<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Register - WARKOP REBAHAN🛒</title>
    <link rel="icon" href="favicon.png" type="image/x-icon">
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&display=swap" rel="stylesheet">
    <style>
        body {
            font-family: 'Poppins', sans-serif;
            background-image: url('sakastore.jpg');
            background-size: cover;
            background-position: center;
            background-attachment: fixed;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
        }

        /* Box Register - Gelap Transparan */
        .glass {
            background: rgba(0, 0, 0, 0.75);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 24px;
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
        }

        /* Header Glass */
        .nav-glass {
            background: rgba(0, 0, 0, 0.3);
            backdrop-filter: blur(10px);
            -webkit-backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.1);
        }

        input, select {
            background: rgba(255, 255, 255, 0.05) !important;
            border: 1px solid rgba(255, 255, 255, 0.1) !important;
            color: white !important;
        }

        input:focus, select:focus {
            background: rgba(255, 255, 255, 0.15) !important;
            border-color: #6366f1 !important;
            outline: none;
        }

        option {
            background: #111827;
            color: white;
        }
    </style>
</head>

<body class="text-white">
    <header class="flex justify-center items-center px-6 py-4 nav-glass mx-6 mt-4 rounded-2xl">
        <div class="text-3xl font-bold tracking-wider">
            <a href="index.php" class="hover:text-indigo-400 transition">WARKOP REBAHAN🛒</a>
        </div>
    </header>

    <div class="flex-grow flex items-center justify-center px-4 py-10">
        <div class="container max-w-lg glass p-10">
            <h1 class="text-3xl font-bold text-center mb-2">Register</h1>
            <p class="text-center text-gray-400 mb-8 text-sm">Join us! Create your account to start shopping.</p>
            
            <form method="POST" action="">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                    <div>
                        <label class="block text-[10px] uppercase tracking-widest font-semibold mb-2 ml-1 text-gray-400">Full Name</label>
                        <input type="text" name="name" placeholder="John Doe" required class="w-full p-3 rounded-xl">
                    </div>
                    <div>
                        <label class="block text-[10px] uppercase tracking-widest font-semibold mb-2 ml-1 text-gray-400">Email</label>
                        <input type="email" name="email" placeholder="john@example.com" required class="w-full p-3 rounded-xl">
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                    <div>
                        <label class="block text-[10px] uppercase tracking-widest font-semibold mb-2 ml-1 text-gray-400">Phone</label>
                        <input type="text" name="phone" placeholder="0812..." required class="w-full p-3 rounded-xl">
                    </div>
                    <div>
                        <label class="block text-[10px] uppercase tracking-widest font-semibold mb-2 ml-1 text-gray-400">Location</label>
                        <input type="text" name="location" placeholder="Jakarta" required class="w-full p-3 rounded-xl">
                    </div>
                </div>

                <div class="mb-5">
                    <label class="block text-[10px] uppercase tracking-widest font-semibold mb-2 ml-1 text-gray-400">Password</label>
                    <input type="password" name="password" placeholder="••••••••" required class="w-full p-3 rounded-xl">
                </div>

                <div class="mb-8">
                    <label class="block text-[10px] uppercase tracking-widest font-semibold mb-2 ml-1 text-gray-400">Role</label>
                    <select name="role" required class="w-full p-3 rounded-xl cursor-pointer">
                        <option value="" disabled selected>Select Role</option>
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                    </select>
                </div>
                
                <button type="submit" class="w-full bg-indigo-600 text-white px-4 py-4 rounded-xl text-lg font-bold hover:bg-indigo-700 transition shadow-2xl transform active:scale-95">
                    Create Account
                </button>
            </form>

            <div class="mt-10 flex items-center justify-between gap-4">
                <hr class="flex-grow border-white/10">
                <span class="text-gray-500 text-[10px] uppercase tracking-widest font-bold">Already a member?</span>
                <hr class="flex-grow border-white/10">
            </div>

            <div class="mt-6 flex gap-4">
                <button class="flex-1 bg-white/5 text-white px-4 py-3 rounded-xl hover:bg-white/10 transition text-[10px] font-bold border border-white/5 uppercase tracking-widest" onclick="location.href='login.php'">
                    Login
                </button>
                <button class="flex-1 bg-white/5 text-white px-4 py-3 rounded-xl hover:bg-white/10 transition text-[10px] font-bold border border-white/5 uppercase tracking-widest" onclick="location.href='index.php'">
                    Home
                </button>
            </div>
        </div>
    </div>

    <footer class="text-center py-6 text-white/20 text-[10px] tracking-widest uppercase">
        &copy; 2023 | WARKOP REBAHAN
    </footer>
</body>
</html>
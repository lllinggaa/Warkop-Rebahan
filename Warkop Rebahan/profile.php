<?php
session_start();
include 'db_config.php';

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

$user_id = $_SESSION['user_id'];
$message = "";

// Ambil data user terbaru
$stmt = $conn->prepare("SELECT full_name, email, profile_picture FROM users WHERE id = ?");
$stmt->bind_param("i", $user_id);
$stmt->execute();
$result = $stmt->get_result();
$user = $result->fetch_assoc();

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    if (isset($_POST['update_profile'])) {
        $name = htmlspecialchars($_POST['name']);
        $email = htmlspecialchars($_POST['email']);

        if (!empty($_FILES['profile_picture']['name'])) {
            $target_dir = "profile_picture/";
            if (!is_dir($target_dir)) {
                mkdir($target_dir, 0777, true);
            }
            
            $file_extension = strtolower(pathinfo($_FILES["profile_picture"]["name"], PATHINFO_EXTENSION));
            $new_file_name = "user_" . $user_id . "_" . time() . "." . $file_extension;
            $target_file = $target_dir . $new_file_name;
            
            if (move_uploaded_file($_FILES["profile_picture"]["tmp_name"], $target_file)) {
                $stmt = $conn->prepare("UPDATE users SET full_name = ?, email = ?, profile_picture = ? WHERE id = ?");
                $stmt->bind_param("sssi", $name, $email, $target_file, $user_id);
            }
        } else {
            $stmt = $conn->prepare("UPDATE users SET full_name = ?, email = ? WHERE id = ?");
            $stmt->bind_param("ssi", $name, $email, $user_id);
        }

        if ($stmt->execute()) {
            // 🔥 SEKARANG BALIK KE USER DASHBOARD
            header("Location: user_dashboard.php");
            exit();
        }
    }

    if (isset($_POST['change_password'])) {
        $new_password = password_hash($_POST['new_password'], PASSWORD_DEFAULT);
        $stmt = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
        $stmt->bind_param("si", $new_password, $user_id);
        if ($stmt->execute()) {
            header("Location: user_dashboard.php?status=pw_success");
            exit();
        }
    }

    if (isset($_POST['delete_account'])) {
        $stmt = $conn->prepare("DELETE FROM users WHERE id = ?");
        $stmt->bind_param("i", $user_id);
        if ($stmt->execute()) {
            session_destroy();
            header("Location: register.php");
            exit();
        }
    }
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Edit Profile - WARKOP REBAHAN🛒</title>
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
        }
        .glass {
            background: rgba(0, 0, 0, 0.75);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 24px;
        }
        input {
            background: rgba(255, 255, 255, 0.05) !important;
            border: 1px solid rgba(255, 255, 255, 0.1) !important;
            color: white !important;
        }
        input:focus {
            border-color: #6366f1 !important;
            outline: none;
        }
    </style>
</head>
<body class="text-white p-6">

    <header class="max-w-4xl mx-auto flex justify-center items-center px-6 py-4 glass mb-10">
        <div class="text-2xl font-bold tracking-widest">
            <a href="user_dashboard.php">WARKOP REBAHAN🛒</a>
        </div>
    </header>

    <div class="max-w-xl mx-auto glass p-10">
        <h1 class="text-3xl font-bold text-center mb-2">My Profile</h1>
        <p class="text-center text-gray-400 mb-8 text-sm">Update your account settings</p>

        <div class="flex flex-col items-center mb-10">
            <img src="<?php echo !empty($user['profile_picture']) ? $user['profile_picture'] : 'default_profile.png'; ?>" 
                 class="w-32 h-32 rounded-full object-cover border-4 border-indigo-600 shadow-2xl mb-4">
            <span class="text-xs text-gray-500 uppercase tracking-widest font-bold">Current Avatar</span>
        </div>

        <form method="POST" action="" enctype="multipart/form-data" class="space-y-6">
            <div>
                <label class="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2 ml-1">Full Name</label>
                <input type="text" name="name" value="<?php echo htmlspecialchars($user['full_name']); ?>" required class="w-full p-3 rounded-xl">
            </div>
            <div>
                <label class="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2 ml-1">Email Address</label>
                <input type="email" name="email" value="<?php echo htmlspecialchars($user['email']); ?>" required class="w-full p-3 rounded-xl">
            </div>
            <div>
                <label class="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2 ml-1">Upload New Picture</label>
                <input type="file" name="profile_picture" class="w-full p-2 rounded-xl text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 cursor-pointer">
            </div>
            
            <button type="submit" name="update_profile" class="w-full bg-indigo-600 py-4 rounded-xl font-bold hover:bg-indigo-700 transition transform active:scale-95 shadow-xl">
                SAVE & BACK TO DASHBOARD
            </button>
        </form>

        <div class="mt-12 pt-8 border-t border-white/10 grid grid-cols-2 gap-4">
            <a href="user_dashboard.php" class="text-center bg-white/5 py-3 rounded-xl text-[10px] font-bold border border-white/5 hover:bg-white/10 transition uppercase tracking-widest">
                Cancel
            </a>
            <button onclick="document.getElementById('danger-zone').classList.toggle('hidden')" class="bg-red-600/10 text-red-500 py-3 rounded-xl text-[10px] font-bold border border-red-600/20 hover:bg-red-600 hover:text-white transition uppercase tracking-widest">
                Account Settings
            </button>
        </div>

        <div id="danger-zone" class="hidden mt-8 p-6 bg-red-900/20 border border-red-900/50 rounded-2xl">
             <form method="POST" action="" class="mb-6">
                <label class="block text-[10px] font-bold mb-2">NEW PASSWORD</label>
                <input type="password" name="new_password" required class="w-full p-2 mb-2 rounded-lg text-sm">
                <button type="submit" name="change_password" class="text-[10px] font-bold text-indigo-400 hover:underline">UPDATE PASSWORD</button>
             </form>
             <form method="POST" action="">
                <button type="submit" name="delete_account" onclick="return confirm('Permanent delete?')" class="text-[10px] font-bold text-red-500 hover:underline">DELETE PERMANENTLY</button>
             </form>
        </div>
    </div>

</body>
</html>
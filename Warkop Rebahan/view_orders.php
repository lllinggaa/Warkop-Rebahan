<?php
session_start();
include 'db_config.php';

// Check login & role admin
if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'admin') {
    header("Location: login.php");
    exit();
}

$user_id = $_SESSION['user_id'];

// Handle order deletion
if (isset($_GET['id']) && isset($_GET['action']) && $_GET['action'] == 'delete') {
    $order_id = intval($_GET['id']);

    // Delete related order items first
    $stmt = $conn->prepare("DELETE FROM order_items WHERE order_id = ?");
    $stmt->bind_param("i", $order_id);
    if ($stmt->execute()) {
        $stmt = $conn->prepare("DELETE FROM orders WHERE id = ?");
        $stmt->bind_param("i", $order_id);
        if ($stmt->execute()) {
            header("Location: view_orders.php?status=deleted");
            exit();
        }
    }
}

// Handle order status update
if (isset($_POST['update_status'])) {
    $order_id = intval($_POST['order_id']);
    $status = $_POST['status'];
    $stmt = $conn->prepare("UPDATE orders SET status = ? WHERE id = ?");
    $stmt->bind_param("si", $status, $order_id);
    if ($stmt->execute()) {
        header("Location: view_orders.php?status=updated");
        exit();
    }
}

// Fetch orders count for Chart
$order_months_sql = "SELECT YEAR(created_at) AS year, MONTH(created_at) AS month, COUNT(*) AS order_count FROM orders GROUP BY YEAR(created_at), MONTH(created_at) ORDER BY year ASC, month ASC";
$order_months_result = $conn->query($order_months_sql);

$months = [];
$order_counts = [];
while ($row = $order_months_result->fetch_assoc()) {
    $months[] = date("M Y", mktime(0, 0, 0, $row['month'], 1, $row['year']));
    $order_counts[] = $row['order_count'];
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Manage Orders - WARKOP REBAHAN🛒</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&display=swap" rel="stylesheet">
    <style>
        body {
            font-family: 'Poppins', sans-serif;
            background-image: url('sakastore.jpg');
            background-size: cover;
            background-position: center;
            background-attachment: fixed;
            color: white;
            min-height: 100vh;
        }
        .glass {
            background: rgba(0, 0, 0, 0.75);
            backdrop-filter: blur(15px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 24px;
        }
        .table-glass {
            background: rgba(255, 255, 255, 0.03);
            border-radius: 16px;
            overflow: hidden;
        }
        select {
            background: rgba(255, 255, 255, 0.1) !important;
            border: 1px solid rgba(255, 255, 255, 0.2) !important;
            color: white !important;
        }
        option { background: #1a1a1a; }
    </style>
</head>
<body class="p-4 md:p-8">

    <header class="max-w-7xl mx-auto flex justify-between items-center px-8 py-4 glass mb-10 sticky top-4 z-50">
        <div class="text-xl font-bold tracking-tighter">
            <a href="index.php">WARKOP REBAHAN <span class="text-indigo-500">ORDERS</span></a>
        </div>
        <nav class="hidden md:flex gap-8 text-[10px] font-bold uppercase tracking-widest">
            <a href="admin_dashboard.php" class="hover:text-indigo-400 transition">Inventory</a>
            <a href="view_orders.php" class="text-indigo-400">Orders</a>
            <a href="index.php" class="hover:text-indigo-400 transition">View Site</a>
        </nav>
        <a href="logout.php" class="bg-red-600/20 text-red-500 border border-red-600/30 px-4 py-2 rounded-lg text-[10px] font-bold uppercase hover:bg-red-600 hover:text-white transition">Logout</a>
    </header>

    <main class="max-w-7xl mx-auto space-y-10">
        
        <div class="glass p-8">
            <h2 class="text-xl font-bold mb-1">Sales Analytics</h2>
            <p class="text-xs text-gray-400 uppercase tracking-widest mb-8">Monthly Order Volume</p>
            <div class="h-[300px] w-full">
                <canvas id="orderChart"></canvas>
            </div>
        </div>

        <div class="glass p-8">
            <div class="flex justify-between items-center mb-8">
                <div>
                    <h2 class="text-xl font-bold">Recent Transactions</h2>
                    <p class="text-xs text-gray-400 uppercase tracking-widest mt-1">Customer Order History</p>
                </div>
            </div>

            <div class="overflow-x-auto table-glass">
                <table class="min-w-full text-left">
                    <thead>
                        <tr class="border-b border-white/10 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                            <th class="px-6 py-4">ID</th>
                            <th class="px-6 py-4">Products</th>
                            <th class="px-6 py-4">Total Amount</th>
                            <th class="px-6 py-4">Address</th>
                            <th class="px-6 py-4">Status</th>
                            <th class="px-6 py-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="text-sm divide-y divide-white/5">
                        <?php
                        $sql = "SELECT * FROM orders ORDER BY created_at DESC";
                        $result = $conn->query($sql);

                        if ($result->num_rows > 0) {
                            while ($order = $result->fetch_assoc()) {
                                // Get items
                                $stmt = $conn->prepare("SELECT product_name FROM order_items WHERE order_id = ?");
                                $stmt->bind_param("i", $order['id']);
                                $stmt->execute();
                                $items_res = $stmt->get_result();
                                $p_names = [];
                                while($i = $items_res->fetch_assoc()) $p_names[] = $i['product_name'];
                                $products_list = implode(", ", $p_names);

                                // Status color logic
                                $status_color = "text-yellow-400";
                                if($order['status'] == 'delivered') $status_color = "text-green-400";
                                if($order['status'] == 'canceled') $status_color = "text-red-400";
                                ?>
                                <tr class="hover:bg-white/5 transition">
                                    <td class="px-6 py-4 font-mono text-xs">#<?php echo $order['id']; ?></td>
                                    <td class="px-6 py-4 font-semibold"><?php echo htmlspecialchars($products_list); ?></td>
                                    <td class="px-6 py-4 text-indigo-400 font-bold">Rp <?php echo number_format($order['total'] * 1000, 0, ',', '.'); ?></td>
                                    <td class="px-6 py-4 text-xs text-gray-400 max-w-xs truncate"><?php echo htmlspecialchars($order['address']); ?></td>
                                    <td class="px-6 py-4">
                                        <form method="POST" class="flex gap-2">
                                            <select name="status" class="text-[10px] px-2 py-1 rounded bg-black/40 border border-white/10">
                                                <option value="pending" <?php if($order['status'] == 'pending') echo 'selected'; ?>>Pending</option>
                                                <option value="delivered" <?php if($order['status'] == 'delivered') echo 'selected'; ?>>Delivered</option>
                                                <option value="canceled" <?php if($order['status'] == 'canceled') echo 'selected'; ?>>Canceled</option>
                                            </select>
                                            <input type="hidden" name="order_id" value="<?php echo $order['id']; ?>">
                                            <button type="submit" name="update_status" class="bg-indigo-600 p-1.5 rounded hover:bg-indigo-500 transition">
                                                <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
                                            </button>
                                        </form>
                                    </td>
                                    <td class="px-6 py-4 text-right">
                                        <a href="view_orders.php?id=<?php echo $order['id']; ?>&action=delete" 
                                           onclick="return confirm('Delete this order?')"
                                           class="text-[10px] font-bold text-red-500 hover:text-red-400 uppercase tracking-widest">Delete</a>
                                    </td>
                                </tr>
                                <?php
                            }
                        } else {
                            echo "<tr><td colspan='6' class='text-center py-10 opacity-30 uppercase tracking-widest text-xs'>No Transactions Found</td></tr>";
                        }
                        ?>
                    </tbody>
                </table>
            </div>
        </div>
    </main>

    <footer class="text-center py-10 opacity-30 text-[10px] font-bold uppercase tracking-[0.5em]">
        &copy; 2023 | WARKOP REBAHAN'
    </footer>

    <script>
        const ctx = document.getElementById('orderChart').getContext('2d');
        
        // Create Gradient
        const gradient = ctx.createLinearGradient(0, 0, 0, 400);
        gradient.addColorStop(0, 'rgba(99, 102, 241, 0.5)');
        gradient.addColorStop(1, 'rgba(99, 102, 241, 0)');

        new Chart(ctx, {
            type: 'line',
            data: {
                labels: <?php echo json_encode($months); ?>,
                datasets: [{
                    label: 'Orders',
                    data: <?php echo json_encode($order_counts); ?>,
                    borderColor: '#6366f1',
                    backgroundColor: gradient,
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#6366f1',
                    pointRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { 
                        beginAtZero: true, 
                        grid: { color: 'rgba(255,255,255,0.05)' },
                        ticks: { color: '#9ca3af', font: { size: 10 } }
                    },
                    x: { 
                        grid: { display: false },
                        ticks: { color: '#9ca3af', font: { size: 10 } }
                    }
                }
            }
        });
    </script>
</body>
</html>
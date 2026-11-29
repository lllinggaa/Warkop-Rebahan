-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Nov 29, 2026 at 12:13 PM
-- Server version: 13.0.2-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `ecommerce`
--

-- --------------------------------------------------------

--
-- Table structure for table `cart`
--

CREATE TABLE `cart` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `product_name` varchar(255) NOT NULL,
  `product_price` decimal(10,2) NOT NULL,
  `quantity` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `cart`
--

INSERT INTO `cart` (`id`, `user_id`, `product_name`, `product_price`, `quantity`, `created_at`) VALUES
(15, 1, 'Laptop Pro 15', 799.99, 1, '2025-05-03 11:05:02');

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `total` decimal(10,2) NOT NULL,
  `status` varchar(50) NOT NULL,
  `payment_method` varchar(50) NOT NULL,
  `address` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`id`, `user_id`, `total`, `status`, `payment_method`, `address`, `created_at`) VALUES
(1, 1, 138.00, 'Completed', 'bkash', 'aa', '2025-05-03 08:40:44'),
(2, 1, 68.00, 'Completed', 'bkash', 'as', '2025-05-03 08:47:00'),
(3, 1, 204.00, 'Completed', 'cod', '', '2025-05-03 08:58:16'),
(4, 1, 48.00, 'Completed', 'bank', 'axa', '2025-05-03 09:05:00'),
(5, 1, 102.00, 'Completed', 'bkash', 'sasa', '2025-05-03 09:12:56'),
(6, 1, 172.00, 'Completed', 'cod', 'asdas', '2025-05-03 09:33:52'),
(48, 8, 59990.00, 'Completed', 'COD', 'llo', '2026-04-01 18:46:50'),
(49, 8, 149990.00, 'Completed', 'COD', 'KI', '2026-04-01 18:49:42'),
(50, 8, 199990.00, 'Completed', 'COD', 'es', '2026-11-26 18:20:51'),
(51, 8, 5000.00, 'Completed', 'COD', 'panassss', '2026-11-29 03:21:04'),
(52, 8, 5000.00, 'Completed', 'COD', 'panassssssss', '2026-11-29 03:24:01'),
(53, 8, 30000.00, 'Completed', 'COD', 'paha atas sebelah kanan', '2026-11-29 03:25:41'),
(54, 8, 5000.00, 'Ready To Pickup', 'COD', 'es gulbat', '2026-11-29 03:26:29'),
(55, 8, 15000.00, 'Ready To Pickup', 'Bank Transfer', 'paha kanan', '2026-11-29 03:46:12'),
(56, 8, 40000.00, 'Ready To Pickup', 'COD', 'gulbat es', '2026-11-29 04:23:37'),
(57, 8, 35000.00, 'Pending', 'COD', 'nescafe', '2026-11-29 05:36:45');

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

CREATE TABLE `order_items` (
  `id` int(11) NOT NULL,
  `order_id` int(11) NOT NULL,
  `product_name` varchar(255) NOT NULL,
  `product_price` decimal(10,2) NOT NULL,
  `quantity` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `order_items`
--

INSERT INTO `order_items` (`id`, `order_id`, `product_name`, `product_price`, `quantity`) VALUES
(1, 1, 'bb', 34.00, 3),
(2, 1, 'aa', 12.00, 3),
(3, 2, 'bb', 34.00, 2),
(4, 3, 'bb', 34.00, 6),
(5, 4, 'aa', 12.00, 4),
(6, 5, 'bb', 34.00, 3),
(7, 6, 'bb', 34.00, 4),
(8, 6, 'aa', 12.00, 3),
(10, 42, 'Smartphone Charger', 19990.00, 1),
(11, 43, 'Wireless Headphones', 149990.00, 1),
(12, 44, 'Smartphone Charger', 19990.00, 1),
(13, 45, 'Smartphone Charger', 19990.00, 1),
(14, 46, 'Joko', 100000.00, 1),
(15, 47, 'Gaming Mouse', 29990.00, 2),
(16, 48, 'Bluetooth Speaker', 59990.00, 1),
(17, 49, 'Wireless Headphones', 149990.00, 1),
(18, 50, 'Smartwatch 4', 199990.00, 1),
(19, 51, 'PerTeh-an', 5000.00, 1),
(20, 52, 'PerTeh-an', 5000.00, 1),
(21, 53, 'Ayam Geprek Pedes GILAKKK', 15000.00, 2),
(22, 54, 'PerTeajus-an', 5000.00, 1),
(23, 55, 'Ayam Lava Asli dari Gunung Krakatau', 15000.00, 1),
(24, 56, 'Ayam Geprek Pedes GILAKKK', 15000.00, 2),
(25, 56, 'PerTeajus-an', 5000.00, 2),
(26, 57, 'Perkopian', 5000.00, 1),
(27, 57, 'Indomie', 10000.00, 3);

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE `products` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `category` varchar(50) DEFAULT NULL,
  `description` text NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `stock` int(11) DEFAULT 0,
  `image` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `name`, `category`, `description`, `price`, `stock`, `image`, `created_at`) VALUES
(19, 'Ayam Geprek Pedes GILAKKK', 'MakananBerat', 'Tersedia bagian dada kanan dan kiri, paha atas kanan dan kiri, paha bawah kanan dan kiri, sayap kanan, kepala juga ada kalo mau.', 15.00, 0, 'product_images/1795888689_Gemini_Generated_Image_ojtxm3ojtxm3ojtx.jpg', '2026-11-28 17:58:09'),
(20, 'Ayam Lava Asli dari Gunung Krakatau', 'MakananBerat', 'dada, paha, sayap. jangan lupa tulis di notes', 15.00, 69, 'product_images/1795888774_Gemini_Generated_Image_ez1r19ez1r19ez1r.jpg', '2026-11-28 17:59:34'),
(21, 'Chicken Katsu ', 'MakananBerat', 'macem macem dah pokonya', 15.00, 20, 'product_images/1795888827_Gemini_Generated_Image_wsz80rwsz80rwsz8.jpg', '2026-11-28 18:00:27'),
(22, 'Mi Instan', 'MiInstan', 'Ada semua varian rasa. jangan lupa isi di notes', 10.00, 1000, 'product_images/1795888883_Gemini_Generated_Image_v2d8oov2d8oov2d8.jpg', '2026-11-28 18:01:23'),
(23, 'Perkopian', 'Minuman', 'jangan lupa tulis di notes untuk varian rasanya', 5.00, 29, 'product_images/1795920939_Gemini_Generated_Image_o3xicko3xicko3xi.jpg', '2026-11-29 02:55:39'),
(24, 'PerTeajus-an', 'Minuman', 'jangan lupa tulis di notes untuk varian rasanya', 5.00, 17, 'product_images/1795921041_Gemini_Generated_Image_xbo3e2xbo3e2xbo3.jpg', '2026-11-29 02:57:21'),
(25, 'PerNutrisari-an', 'Minuman', 'jangan lupa tulis di notes untuk varian rasanya', 5.00, 20, 'product_images/1795921113_Gemini_Generated_Image_hvaggahvaggahvag.jpg', '2026-11-29 02:58:33'),
(27, 'Indomie', 'MiInstan', 'jangan lupa tulis di notes untuk varian rasanya', 10.00, 17, 'product_images/1795921272_Gemini_Generated_Image_d4q24hd4q24hd4q2.jpg', '2026-11-29 03:01:12'),
(28, 'Mie Sedaap', 'MiInstan', 'jangan lupa tulis di notes untuk varian rasanya', 10.00, 20, 'product_images/1795921434_Gemini_Generated_Image_eo9fwleo9fwleo9f.jpg', '2026-11-29 03:03:54'),
(29, 'Pop Mie', 'MiInstan', 'jangan lupa tulis di notes untuk varian rasanya', 9.00, 20, 'product_images/1795921511_Gemini_Generated_Image_7f9iyq7f9iyq7f9i.jpg', '2026-11-29 03:05:11'),
(30, 'PerTeh-an', 'Minuman', 'jangan lupa tulis di notes untuk varian rasanya', 5.00, 18, 'product_images/1795921673_Gemini_Generated_Image_uvvd02uvvd02uvvd.jpg', '2026-11-29 03:07:53');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','user') NOT NULL DEFAULT 'user',
  `address` text NOT NULL,
  `profile_picture` varchar(255) DEFAULT 'profile_picture/default.jpg',
  `phone` varchar(20) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `full_name`, `email`, `password`, `role`, `address`, `profile_picture`, `phone`, `created_at`) VALUES
(8, 'lingga', 'user@gmail.com', '$2y$10$x.9SSVqGNFC6LQP.4hxEXesO4aOvUYksBTSEv6nTiw0q4OxYpBN82', 'user', 'jakarta', 'uploads/user_8_1775061397.png', '23298293', '2026-04-01 15:00:17'),
(9, 'admin', 'admin1@gmail.com', '$2y$10$st5r.YpeIzyJHuCiqN7r8eaSb9xBMbEFEXACwRHG0V43RjYnnk3N2', 'admin', 'jakarta', 'profile_picture/default.jpg', '088', '2026-04-01 16:34:03');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `cart`
--
ALTER TABLE `cart`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_id` (`order_id`);

--
-- Indexes for table `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `cart`
--
ALTER TABLE `cart`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=38;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=58;

--
-- AUTO_INCREMENT for table `order_items`
--
ALTER TABLE `order_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=28;

--
-- AUTO_INCREMENT for table `products`
--
ALTER TABLE `products`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=31;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `cart`
--
ALTER TABLE `cart`
  ADD CONSTRAINT `cart_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

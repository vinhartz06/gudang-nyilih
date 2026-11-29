-- 1. Users
-- default password = password123
INSERT INTO users (nim, full_name, email, password_hash, phone, role) VALUES
('210001001', 'Admin 1', 'admin1@gmail.com', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '081234567801', 'admin'),
('210001002', 'Admin 2', 'admin2@gmail.com', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '081234567802', 'admin'),
('220002011', 'Vincent', 'vincent@gmail.com', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '081234567811', 'member'),
('220002012', 'Jonathan', 'jonathan@gmail.com', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '081234567812', 'member');

-- 2. Categories
INSERT INTO categories (category_name, description) VALUES
('Proyektor & Layar', 'Perangkat tampilan presentasi, proyektor, dan layar portable'),
('Komunikasi', 'Handy Talky (HT) dan perangkat koordinasi lapangan'),
('Audio & Sound', 'Mikrofon wireless, speaker portable, dan mixer audio'),
('Kelistrikan & Kabel', 'Kabel roll, terminal listrik, dan konektor HDMI/VGA'),
('Dokumentasi', 'Kamera mirrorless, tripod, dan pencahayaan');

-- 3. Items
INSERT INTO items (category_id, item_code, item_name, total_stock, available_stock, condition) VALUES
(1, 'INV-PRJ-01', 'Proyektor Epson EB-X500', 3, 3, 'Baik'),
(1, 'INV-SCR-01', 'Layar Tripod Proyektor 70 Inch', 2, 2, 'Baik'),
(2, 'INV-HT-01', 'Handy Talky Baofeng UV-5R', 10, 10, 'Baik'),
(3, 'INV-AUD-01', 'Mic Wireless Sennheiser Dual', 4, 4, 'Baik'),
(4, 'INV-KBL-01', 'Kabel Roll Uticon 15 Meter', 6, 6, 'Baik'),
(4, 'INV-HDM-01', 'Kabel HDMI 10 Meter + Splitter', 3, 3, 'Baik'),
(5, 'INV-KAM-01', 'Kamera Sony A6000 Kit', 2, 2, 'Baik');
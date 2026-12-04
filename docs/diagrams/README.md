# Diagram PlantUML — Sistem POS & QR Self-Order Kopilivium

File gabungan: **`docs/all_diagrams_kopilivium.puml`**  
Total: **50 halaman diagram** | 3.544 baris | 98 KB

Render menggunakan:
- **VS Code**: Install ekstensi [PlantUML](https://marketplace.visualstudio.com/items?itemName=jebbs.plantuml) → buka file → `Alt+D`
- **Online**: https://www.plantuml.com/plantuml/uml/
- **CLI**: `java -jar plantuml.jar all_diagrams_kopilivium.puml`

---

## Daftar 50 Diagram

| No | Halaman | Jenis | Use Case | Role |
|----|---------|-------|----------|------|
| 1 | 00 | Use Case Diagram | Semua UC sistem | Semua |
| 2 | 01 | Flowchart | Sistem Berjalan (manual) | — |
| 3 | 02 | Flowchart | Sistem Usulan (POS+QR) | — |
| 4 | 03 | **Activity** | UC-00: Login & Logout | Admin/Kasir/Dapur |
| 5 | 04 | **Sequence** | UC-00: Login & Logout | Admin/Kasir/Dapur |
| 6 | 05 | **Activity** | UC-A01: Kelola User | **Admin** |
| 7 | 06 | **Sequence** | UC-A01: Kelola User | **Admin** |
| 8 | 07 | **Activity** | UC-A02: Tambah Meja | **Admin** |
| 9 | 08 | **Sequence** | UC-A02: Tambah Meja | **Admin** |
| 10 | 09 | **Activity** | UC-A03: Edit & Hapus Meja | **Admin** |
| 11 | 10 | **Sequence** | UC-A03: Edit & Hapus Meja | **Admin** |
| 12 | 11 | **Activity** | UC-A04: Kelola Kategori Menu | **Admin** |
| 13 | 12 | **Sequence** | UC-A04: Kelola Kategori Menu | **Admin** |
| 14 | 13 | **Activity** | UC-A05: Kelola Menu Item | **Admin** |
| 15 | 14 | **Sequence** | UC-A05: Kelola Menu Item | **Admin** |
| 16 | 15 | **Activity** | UC-A06: Kelola Pengaturan Sistem | **Admin** |
| 17 | 16 | **Sequence** | UC-A06: Kelola Pengaturan Sistem | **Admin** |
| 18 | 17 | **Activity** | UC-A07: Lihat Laporan Penjualan | **Admin** |
| 19 | 18 | **Sequence** | UC-A07: Lihat Laporan Penjualan | **Admin** |
| 20 | 19 | **Activity** | UC-A08: Menu Terlaris & Per Channel | **Admin** |
| 21 | 20 | **Sequence** | UC-A08: Menu Terlaris & Per Channel | **Admin** |
| 22 | 21 | **Activity** | UC-AK01: Generate QR Code Meja | Admin+Kasir |
| 23 | 22 | **Sequence** | UC-AK01: Generate QR Code Meja | Admin+Kasir |
| 24 | 23 | **Activity** | UC-AK02: Lihat Daftar & Detail Meja | Admin+Kasir |
| 25 | 24 | **Sequence** | UC-AK02: Lihat Daftar & Detail Meja | Admin+Kasir |
| 26 | 25 | **Activity** | UC-AK03: Lihat & Kelola Antrian | Admin+Kasir |
| 27 | 26 | **Sequence** | UC-AK03: Lihat & Kelola Antrian | Admin+Kasir |
| 28 | 27 | **Activity** | UC-AK04: Update Status Pesanan | Admin+Kasir |
| 29 | 28 | **Sequence** | UC-AK04: Update Status Pesanan | Admin+Kasir |
| 30 | 29 | **Activity** | UC-AK05: Konfirmasi Pembayaran Cash | Admin+Kasir |
| 31 | 30 | **Sequence** | UC-AK05: Konfirmasi Pembayaran Cash | Admin+Kasir |
| 32 | 31 | **Activity** | UC-K01: Input Pesanan Manual (POS) | **Kasir** |
| 33 | 32 | **Sequence** | UC-K01: Input Pesanan Manual (POS) | **Kasir** |
| 34 | 33 | **Activity** | UC-D01: Lihat Antrian Dapur | **Dapur** |
| 35 | 34 | **Sequence** | UC-D01: Lihat Antrian Dapur | **Dapur** |
| 36 | 35 | **Activity** | UC-D02: Update Status Masak | **Dapur** |
| 37 | 36 | **Sequence** | UC-D02: Update Status Masak | **Dapur** |
| 38 | 37 | **Activity** | UC-C01: Scan QR & Validasi Sesi | **Customer** |
| 39 | 38 | **Sequence** | UC-C01: Scan QR & Validasi Sesi | **Customer** |
| 40 | 39 | **Activity** | UC-C02: Lihat & Cari Menu | **Customer** |
| 41 | 40 | **Sequence** | UC-C02: Lihat & Cari Menu | **Customer** |
| 42 | 41 | **Activity** | UC-C03: Kelola Keranjang | **Customer** |
| 43 | 42 | **Sequence** | UC-C03: Kelola Keranjang | **Customer** |
| 44 | 43 | **Activity** | UC-C04: Checkout & Buat Pesanan | **Customer** |
| 45 | 44 | **Sequence** | UC-C04: Checkout & Buat Pesanan | **Customer** |
| 46 | 45 | **Activity** | UC-C05: Pembayaran Digital | **Customer** |
| 47 | 46 | **Sequence** | UC-C05: Pembayaran Digital | **Customer** |
| 48 | 47 | Class Diagram | Semua service + model + enum | — |
| 49 | 48 | ERD | 9 entitas + relasi + catatan | — |
| 50 | 49 | LRS | Struktur fisik tabel + FK | — |

---

## Ringkasan Use Case per Role

| Role | UC | Jumlah |
|------|----|--------|
| Semua Staff | UC-00 Login/Logout | 1 |
| **Admin** | UC-A01..A08 | 8 |
| **Admin + Kasir** | UC-AK01..AK05 | 5 |
| **Kasir** | UC-K01 | 1 |
| **Dapur** | UC-D01..D02 | 2 |
| **Customer** | UC-C01..C05 | 5 |
| **Total** | | **22 Use Case** |

## Skema Database (9 Tabel)

| Tabel | Keterangan |
|-------|-----------|
| `users` | Staff sistem (admin/kasir/dapur) |
| `tables` | Meja fisik di kafe |
| `qr_sessions` | Sesi QR per meja (UUID token, +1 tahun) |
| `menu_categories` | Kategori menu (Kopi, Makanan, dll) |
| `menus` | Item menu + harga + stok |
| `orders` | Pesanan (QR self-order / POS manual) |
| `order_items` | Detail item + snapshot harga saat order |
| `payments` | Pembayaran (Cash / Midtrans Snap) |
| `settings` | Konfigurasi sistem (key-value store) |

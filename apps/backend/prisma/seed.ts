/**
 * Database seed script.
 * Run with: npm run prisma:seed
 *
 * Creates:
 *  - 1 admin user (admin@projectkp.com / admin123)
 *  - 1 kasir user (kasir@projectkp.com / kasir123)
 *  - 1 dapur user (dapur@projectkp.com / dapur123)
 *  - 10 tables (A1–A5, B1–B5) — masing-masing dengan QR aktif
 *  - 4 menu categories with sample menu items
 *  - Default app settings (tax enabled, 11%)
 *
 * QR sessions dibuat dengan expire 1 tahun sehingga tidak perlu
 * generate ulang setiap kali server restart.
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

// Ambil CUSTOMER_APP_URL dari env, fallback ke localhost
const CUSTOMER_APP_URL = process.env.CUSTOMER_APP_URL ?? 'http://localhost:5173';

async function generateQrForTable(tableId: string, tableNumber: string): Promise<void> {
  // Nonaktifkan sesi lama jika ada
  await prisma.qrSession.updateMany({
    where: { tableId, isActive: true },
    data: { isActive: false },
  });

  const sessionToken = uuidv4();
  const qrUrl = `${CUSTOMER_APP_URL}/menu?token=${sessionToken}`;

  // Generate QR sebagai base64 data URI
  const qrCodeDataUrl = await QRCode.toDataURL(qrUrl, {
    width: 400,
    margin: 2,
    color: { dark: '#1a1a1a', light: '#ffffff' },
  });

  // Expire 1 tahun dari sekarang
  const expiresAt = new Date();
  expiresAt.setFullYear(expiresAt.getFullYear() + 1);

  await prisma.qrSession.create({
    data: {
      tableId,
      sessionToken,
      qrCodeUrl: qrCodeDataUrl,
      isActive: true,
      expiresAt,
    },
  });

  console.log(`   QR Meja ${tableNumber}: ${qrUrl}`);
}

async function main() {
  console.log('🌱 Seeding database...');
  console.log(`   CUSTOMER_APP_URL: ${CUSTOMER_APP_URL}`);

  // ---- Settings ----
  await prisma.setting.upsert({ where: { key: 'tax_enabled' }, update: {}, create: { key: 'tax_enabled', value: 'true', label: 'Enable PPN (Tax)' } });
  await prisma.setting.upsert({ where: { key: 'tax_rate' }, update: {}, create: { key: 'tax_rate', value: '0.11', label: 'Tax Rate (e.g. 0.11 = 11%)' } });
  await prisma.setting.upsert({ where: { key: 'restaurant_name' }, update: {}, create: { key: 'restaurant_name', value: 'KopiLuvium Pamulang', label: 'Restaurant Name' } });
  await prisma.setting.upsert({ where: { key: 'restaurant_address' }, update: {}, create: { key: 'restaurant_address', value: 'Pamulang, Tangerang Selatan', label: 'Restaurant Address' } });

  console.log('✅ Settings seeded');

  // ---- Users ----
  const adminHash = await bcrypt.hash('admin123', 12);
  const kasirHash = await bcrypt.hash('kasir123', 12);
  const dapurHash = await bcrypt.hash('dapur123', 12);

  await prisma.user.upsert({
    where: { email: 'admin@projectkp.com' },
    update: {},
    create: { name: 'Admin', email: 'admin@projectkp.com', passwordHash: adminHash, role: 'admin' },
  });
  await prisma.user.upsert({
    where: { email: 'kasir@projectkp.com' },
    update: {},
    create: { name: 'Kasir 1', email: 'kasir@projectkp.com', passwordHash: kasirHash, role: 'kasir' },
  });
  await prisma.user.upsert({
    where: { email: 'dapur@projectkp.com' },
    update: {},
    create: { name: 'Dapur 1', email: 'dapur@projectkp.com', passwordHash: dapurHash, role: 'dapur' },
  });

  console.log('✅ Users seeded (admin / kasir / dapur)');

  // ---- Tables + QR Sessions ----
  const tableNumbers = ['A1', 'A2', 'A3', 'A4', 'A5', 'B1', 'B2', 'B3', 'B4', 'B5'];
  console.log(`\n📋 Membuat ${tableNumbers.length} meja + QR sessions...`);

  for (const num of tableNumbers) {
    const table = await prisma.table.upsert({
      where: { tableNumber: num },
      update: {},
      create: { tableNumber: num, capacity: num.startsWith('A') ? 4 : 6 },
    });

    // Cek apakah sudah punya QR aktif yang belum expire
    const existingQr = await prisma.qrSession.findFirst({
      where: {
        tableId: table.id,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
    });

    if (!existingQr) {
      // Generate QR baru
      await generateQrForTable(table.id, num);
    } else {
      console.log(`   Meja ${num}: QR sudah aktif, skip`);
    }
  }

  console.log(`\n✅ ${tableNumbers.length} tables + QR sessions seeded`);

  // ---- Menu Categories (KopiLuvium) ----
  const categories = [
    { name: 'Makanan Warga',    description: 'Menu makanan andalan Warga Pamulang', displayOrder: 1 },
    { name: 'Buat Nongkrong',   description: 'Cemilan & snack asik buat nongkrong', displayOrder: 2 },
    { name: 'Kopi & Espresso',  description: 'Single origin & espresso based drinks', displayOrder: 3 },
    { name: 'Non-Kopi',         description: 'Teh, coklat, dan minuman segar lainnya', displayOrder: 4 },
    { name: 'Minuman Lainnya',  description: 'Infused water, soda, dan lainnya', displayOrder: 5 },
  ];

  const createdCategories: Record<string, string> = {};
  for (const cat of categories) {
    const existing = await prisma.menuCategory.findFirst({ where: { name: cat.name } });
    if (existing) {
      createdCategories[cat.name] = existing.id;
    } else {
      const created = await prisma.menuCategory.create({ data: cat });
      createdCategories[cat.name] = created.id;
    }
  }

  console.log('✅ Menu categories seeded');

  // ---- Menu Items (KopiLuvium Pamulang) ----
  const menus = [
    // ── Makanan Warga ──────────────────────────────────────
    {
      categoryName: 'Makanan Warga',
      name: 'Nasi Goreng Warga',
      description: 'Nasi goreng khas warga dengan pilihan topping Ori / Balado / BBQ',
      price: 33000,
    },
    {
      categoryName: 'Makanan Warga',
      name: 'Nasi Ayam Suwir',
      description: 'Nasi dengan ayam suwir lembut, tersedia rasa Original / Sambal Jenuk',
      price: 25000,
    },
    {
      categoryName: 'Makanan Warga',
      name: 'Pasta Warga',
      description: 'Pasta creamy khas KopiLuvium, tersedia pilihan Bolognese / Creamy',
      price: 33000,
    },
    {
      categoryName: 'Makanan Warga',
      name: 'Nasi Ayam Katsu',
      description: 'Nasi dengan ayam katsu crispy, tersedia saus Kari / BBQ',
      price: 33000,
    },

    // ── Buat Nongkrong ─────────────────────────────────────
    {
      categoryName: 'Buat Nongkrong',
      name: 'Kombo Warga Pamulang',
      description: 'Paket hemat spesial — Best Seller KopiLuvium!',
      price: 38000,
    },
    {
      categoryName: 'Buat Nongkrong',
      name: 'Kentang Goreng',
      description: 'Kentang goreng crispy renyah dengan saus pilihan',
      price: 27000,
    },
    {
      categoryName: 'Buat Nongkrong',
      name: 'Lipetan Daging',
      description: 'Lipatan pastry isi daging berbumbu gurih dan lezat',
      price: 29000,
    },
    {
      categoryName: 'Buat Nongkrong',
      name: 'Gulungan Keju',
      description: 'Gulungan crispy isi keju leleh yang creamy',
      price: 25000,
    },
    {
      categoryName: 'Buat Nongkrong',
      name: 'Chimichangas',
      description: 'Tortilla goreng isi daging & keju ala Mexican street food',
      price: 29000,
    },
    {
      categoryName: 'Buat Nongkrong',
      name: 'Roti Panggang',
      description: 'Roti panggang dengan topping Coklat / Keju pilihan kamu',
      price: 25000,
    },
    {
      categoryName: 'Buat Nongkrong',
      name: 'Pisang Warga',
      description: 'Pisang goreng crispy dengan saus coklat dan keju',
      price: 27000,
    },

    // ── Kopi & Espresso ────────────────────────────────────
    {
      categoryName: 'Kopi & Espresso',
      name: 'Espresso',
      description: 'Single shot espresso pekat dari biji kopi pilihan',
      price: 20000,
    },
    {
      categoryName: 'Kopi & Espresso',
      name: 'Americano',
      description: 'Espresso dengan tambahan air panas, bold & clean',
      price: 22000,
    },
    {
      categoryName: 'Kopi & Espresso',
      name: 'Cappuccino',
      description: 'Espresso dengan susu steam berbusa — klasik sempurna',
      price: 27000,
    },
    {
      categoryName: 'Kopi & Espresso',
      name: 'Latte',
      description: 'Espresso lembut dengan steamed milk yang creamy',
      price: 28000,
    },
    {
      categoryName: 'Kopi & Espresso',
      name: 'Caramel Latte',
      description: 'Latte manis dengan drizzle karamel emas',
      price: 32000,
    },
    {
      categoryName: 'Kopi & Espresso',
      name: 'Hazelnut Latte',
      description: 'Latte dengan sirup hazelnut yang kaya aroma',
      price: 32000,
    },
    {
      categoryName: 'Kopi & Espresso',
      name: 'V60 Single Origin',
      description: 'Manual brew V60 dengan biji kopi single origin pilihan barista',
      price: 35000,
    },
    {
      categoryName: 'Kopi & Espresso',
      name: 'Cold Brew',
      description: 'Kopi seduh dingin 18 jam, smooth & low acid',
      price: 30000,
    },

    // ── Non-Kopi ───────────────────────────────────────────
    {
      categoryName: 'Non-Kopi',
      name: 'Matcha Latte',
      description: 'Matcha premium Jepang dengan susu segar hangat / dingin',
      price: 32000,
    },
    {
      categoryName: 'Non-Kopi',
      name: 'Chocolate Latte',
      description: 'Coklat Belgia dengan susu creamy, hangat dan memanjakan',
      price: 30000,
    },
    {
      categoryName: 'Non-Kopi',
      name: 'Teh Tarik',
      description: 'Teh hitam dengan krimer susu, ditarik sempurna',
      price: 22000,
    },
    {
      categoryName: 'Non-Kopi',
      name: 'Thai Tea',
      description: 'Teh Thailand dengan susu kental manis dan es batu',
      price: 25000,
    },
    {
      categoryName: 'Non-Kopi',
      name: 'Strawberry Smoothie',
      description: 'Blended stroberi segar dengan yoghurt dan susu',
      price: 28000,
    },

    // ── Minuman Lainnya ────────────────────────────────────
    {
      categoryName: 'Minuman Lainnya',
      name: 'Air Mineral',
      description: 'Air mineral botol',
      price: 10000,
    },
    {
      categoryName: 'Minuman Lainnya',
      name: 'Lemon Squash',
      description: 'Soda dengan perasan lemon segar dan es batu',
      price: 22000,
    },
    {
      categoryName: 'Minuman Lainnya',
      name: 'Infused Water',
      description: 'Air infused buah segar — menyegarkan dan menyehatkan',
      price: 18000,
    },
    {
      categoryName: 'Minuman Lainnya',
      name: 'Add-on Simple Syrup',
      description: 'Tambahan simple syrup untuk minuman apapun',
      price: 5000,
    },
    {
      categoryName: 'Minuman Lainnya',
      name: 'Add-on Espresso Shot',
      description: 'Tambahan shot espresso untuk minuman apapun',
      price: 5000,
    },
  ];

  for (const item of menus) {
    const existing = await prisma.menu.findFirst({ where: { name: item.name } });
    if (!existing) {
      await prisma.menu.create({
        data: {
          categoryId: createdCategories[item.categoryName],
          name: item.name,
          description: item.description,
          price: item.price,
          isAvailable: true,
        },
      });
    }
  }

  console.log(`✅ ${menus.length} menu items seeded (KopiLuvium Pamulang)`);
  console.log('\n🎉 Seeding complete!');
  console.log('\nDefault credentials:');
  console.log('  admin@projectkp.com  / admin123');
  console.log('  kasir@projectkp.com  / kasir123');
  console.log('  dapur@projectkp.com  / dapur123');
  console.log(`\nCustomer App URL: ${CUSTOMER_APP_URL}`);
  console.log('QR sessions berlaku 1 tahun — tidak perlu generate ulang setiap restart.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

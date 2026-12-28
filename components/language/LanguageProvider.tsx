"use client";

import { createContext, startTransition, useContext, useEffect, useState, type ReactNode } from "react";

type Language = "id" | "en";

const translations: Record<string, string> = {
  Beranda: "Home",
  Katalog: "Catalog",
  Dekorasi: "Decor",
  "Tentang Kami": "About Us",
  "Cari Produk": "Search products",
  "Akun Saya": "My account",
  "Kelola Profil": "Profile Settings",
  "Riwayat Pesanan": "Purchase History",
  Logout: "Log out",
  "Tambah foto": "Add photo",
  "Ubah foto": "Change photo",
  "Mengunggah...": "Uploading...",
  "JPG, PNG, WebP · maks. 2 MB": "JPG, PNG, WebP · max. 2 MB",
  "Pilih JPG, PNG, atau WebP dengan ukuran maksimal 2 MB.": "Choose a JPG, PNG, or WebP image up to 2 MB.",
  "Sesi akun tidak ditemukan. Silakan masuk kembali.": "Account session not found. Please sign in again.",
  "Foto gagal diunggah. Coba lagi.": "Photo upload failed. Please try again.",
  "Foto gagal disimpan ke profil. Coba lagi.": "Photo could not be saved to your profile. Please try again.",
  "Foto profil berhasil diperbarui.": "Profile photo updated.",
  "Foto profil gagal dihapus. Coba lagi.": "Profile photo could not be removed. Please try again.",
  "Foto profil berhasil dihapus.": "Profile photo removed.",
  "Buka Keranjang Belanja": "Open cart",
  "Tutup keranjang": "Close cart",
  "Tutup sidebar keranjang": "Close cart panel",
  "Kurangi kuantitas": "Decrease quantity",
  "Tambah kuantitas": "Increase quantity",
  "Hapus item": "Remove item",
  "Bahasa Indonesia": "Indonesian",
  "Toggle menu": "Toggle menu",
  "Memuat halaman...": "Loading page...",
  "Memuat produk...": "Loading product...",
  "Memuat katalog bunga...": "Loading flower catalog...",
  "Memuat akun...": "Loading account...",
  "Memuat keranjang belanjamu...": "Loading your cart...",
  "Memuat halaman pesanan...": "Loading checkout...",
  "Masuk / Akun": "Sign in / Account",
  "RANGKAIAN BUNGA SEGAR & ABADI": "FRESH & TIMELESS FLOWERS",
  "Keindahan di Setiap Kelopak": "Beauty in Every Petal",
  "UNTUK MOMEN SPESIAL BERHARGA": "FOR YOUR MOST SPECIAL MOMENTS",
  "Buket & Dekorasi Bunga Custom": "Custom Bouquets & Floral Decor",
  "PENGIRIMAN HARI YANG SAMA BANDUNG & SEKITARNYA": "SAME-DAY DELIVERY IN BANDUNG & SURROUNDING AREAS",
  "Ungkapkan Perasaan Terdalammu": "Express Your Deepest Feelings",
  "Lihat Katalog": "View Catalog",
  "Katalog Bunga": "Flower Catalog",
  "Koleksi Unggulan": "Featured Collection",
  "Katalog Bunga Pilihan": "Handpicked Flowers",
  "Rangkaian buket bunga segar terbaik untuk setiap momen spesialmu": "Fresh flower bouquets for every special moment",
  "Lihat Semua Katalog": "View Full Catalog",
  "Semua Momen": "Every Occasion",
  "Jelajahi Seluruh Katalog Bunga": "Explore the Full Flower Catalog",
  "Temukan Buket Sempurnamu": "Find Your Perfect Bouquet",
  "Pilihan buket terbaik untuk setiap momen istimewa": "The perfect bouquet for every special moment",
  "Cari nama buket atau kata kunci...": "Search bouquets or keywords...",
  "Filter Rentang Harga": "Filter by Price",
  "Hapus Filter": "Clear Filters",
  "produk ditemukan": "products found",
  "Urutkan:": "Sort by:",
  Terlaris: "Best Sellers",
  "Harga: Rendah ke Tinggi": "Price: Low to High",
  "Harga: Tinggi ke Rendah": "Price: High to Low",
  "Rating Tertinggi": "Highest Rated",
  "Rentang Harga": "Price Range",
  "Semua Harga": "All Prices",
  "Harga Minimum (Rp)": "Minimum Price (IDR)",
  "Harga Maksimum (Rp)": "Maximum Price (IDR)",
  "Contoh: 100000": "Example: 100000",
  "Contoh: 300000": "Example: 300000",
  "Tidak ada buket yang cocok": "No matching bouquets",
  "Coba ubah kata kunci atau filter pencarianmu.": "Try changing your search term or filters.",
  "Reset Filter": "Reset Filters",
  Habis: "Sold out",
  "Simpan ke wishlist": "Save to wishlist",
  "Tambah ke Keranjang": "Add to Cart",
  "100% Segar": "100% Fresh",
  "Bunga petani lokal": "Locally grown flowers",
  "Area Bandung": "Bandung area",
  Garansi: "Guarantee",
  "Kepuasan pembeli": "Customer satisfaction",
  "Kembali ke Katalog": "Back to Catalog",
  "Isi Paket": "Package Includes",
  "Pilihan Kustomisasi": "Customization Options",
  "Makna Bunga": "Flower Meaning",
  Rekomendasi: "You May Also Like",
  "Produk Lainnya": "More Products",
  "Lihat Semua": "View All",
  "Lanjutkan ke checkout": "Continue to checkout",
  "Produk ini sedang habis.": "This product is sold out.",
  "Stok produk tidak mencukupi.": "Not enough stock available.",
  "Keranjang Belanja": "Cart",
  "Keranjang masih kosong": "Your cart is empty",
  "Pilih buket favoritmu dari koleksi kami untuk menambahkannya ke keranjang.": "Choose a favorite bouquet from our collection to add it to your cart.",
  "Mulai Belanja": "Continue shopping",
  Subtotal: "Subtotal",
  Diskon: "Discount",
  "Total Pembayaran": "Payment Total",
  "Lanjut ke Pembayaran": "Proceed to Checkout",
  "Lihat Halaman Keranjang Lengkap": "View full cart",
  "Keranjang Saya": "My Cart",
  "Ringkasan Pesanan": "Order Summary",
  "Ongkos kirim": "Shipping",
  GRATIS: "FREE",
  Kupon: "Coupon",
  Hapus: "Remove",
  Total: "Total",
  "Kode Voucher": "Coupon Code",
  "Masukkan kupon...": "Enter coupon code...",
  Pakai: "Apply",
  "Proses Pesanan": "Continue to Checkout",
  "← Lanjut belanja": "← Continue Shopping",
  "Tidak ada pesanan untuk diproses": "No items to check out",
  "Silakan pilih buket cantik di katalog kami terlebih dahulu.": "Choose a beautiful bouquet from our catalog first.",
  "Ke Katalog": "Browse Catalog",
  Checkout: "Checkout",
  "Pesanan Tersimpan": "Order Saved",
  "Pesananmu menunggu konfirmasi stok dan jadwal dari tim Kembang Berseri. Pembayaran belum dikonfirmasi sampai tim memeriksanya.": "Your order is awaiting stock and schedule confirmation from our team. Payment is not confirmed until reviewed.",
  "Tujuan Pengiriman:": "Delivery Address:",
  "Jadwal Kirim:": "Delivery Schedule:",
  "Total Tagihan:": "Order Total:",
  "Kembali ke Beranda": "Back to Home",
  "Buat Pesanan": "Place Order",
  "Transaksi aman & terjamin": "Secure and reliable checkout",
  "Data Pengiriman": "Delivery Information",
  "Nama Lengkap": "Full Name",
  "Email (opsional)": "Email (optional)",
  "Kode Pos": "Postal Code",
  "Masukkan nama lengkap": "Enter your full name",
  "Nomor WhatsApp": "WhatsApp Number",
  "Alamat Lengkap": "Full Address",
  "Tanggal Pengiriman": "Delivery Date",
  "Waktu Pengiriman": "Delivery Time",
  "Metode Pembayaran": "Payment Method",
  "Catatan Pesanan": "Order Notes",
  "Ringkasan": "Summary",
  "Akun saya": "My Account",
  "Pengaturan akun": "Account Settings",
  "Kelola profil, kata sandi, dan informasi pesananmu.": "Manage your profile and password.",
  "Belanja bunga": "Browse",
  "Informasi profil": "Profile Information",
  "Perbarui nama pengguna dan nomor telepon.": "Update your username and phone number.",
  "Nama pengguna": "Username",
  "Nomor telepon": "Phone Number",
  "Nomor disimpan di profil dan belum diverifikasi lewat SMS.": "This number is saved to your profile but has not been verified by SMS.",
  "Menyimpan...": "Saving...",
  "Simpan profil": "Save Profile",
  "Ubah kata sandi": "Change Password",
  "Gunakan minimal 8 karakter.": "Use at least 8 characters.",
  "Kata sandi baru": "New Password",
  "Konfirmasi kata sandi baru": "Confirm New Password",
  "Memperbarui...": "Updating...",
  "Perbarui kata sandi": "Update Password",
  "Keluar": "Sign Out",
  "Email tidak tersedia": "Email unavailable",
  "Email terverifikasi": "Email verified",
  "Email belum terverifikasi": "Email not verified",
  "Riwayat pesanan": "Purchase History",
  "Pesanan terbaru dari akunmu": "Your recent orders",
  "Riwayat pesanan belum dapat dimuat. Silakan coba lagi nanti.": "Order history could not be loaded. Please try again later.",
  "jenis produk": "products",
  "Belum ada pesanan tersimpan": "No saved orders yet",
  "Lihat katalog": "View the catalog",
  "Navigasi": "Navigation",
  "Momen Spesial": "Special Occasions",
  "Hubungi Kami": "Contact Us",
  "Semua hak dilindungi.": "All rights reserved.",
  "Dibuat dengan": "Made with",
  "untuk setiap momen spesialmu": "for all your special moments",
  "Wisuda": "Graduation",
  "Ulang Tahun": "Birthday",
  Pernikahan: "Wedding",
  "Bela Sungkawa": "Sympathy",
  Ucapan: "Greetings",
  "Ucapan Selamat": "Congratulations",
  "Buat Akun Baru 🌸": "Create a New Account 🌸",
  "Bergabunglah dengan komunitas Kembang Berseri": "Join the Kembang Berseri community",
  "Kata Sandi": "Password",
  "Min. 8 karakter": "At least 8 characters",
  "Selamat datang kembali! 👋": "Welcome back! 👋",
  "Masuk ke akun Kembang Berseri-mu": "Sign in to your Kembang Berseri account",
  "Lupa kata sandi?": "Forgot password?",
  "Buat kata sandi baru": "Create a new password",
  "Pilih kata sandi minimal 8 karakter.": "Choose a password with at least 8 characters.",
  "Ulangi kata sandi": "Repeat password",
  "Memproses...": "Processing...",
  "Simpan kata sandi": "Save Password",
  "Kembali ke masuk": "Back to Sign In",
  "Semua produk": "All products",
  "Informasi Pemesan": "Customer Information",
  "Alamat Pengiriman": "Delivery Address",
  "Kota / Kabupaten *": "City / Regency *",
  "Nomor HP / WhatsApp *": "Phone / WhatsApp Number *",
  "Nama jalan, nomor rumah, RT/RW, kelurahan...": "Street, house number, neighborhood...",
  "Transfer Bank": "Bank Transfer",
  "COD (Bayar di Tempat)": "Cash on Delivery",
  "Khusus area Bandung": "Bandung area only",
  "Pesanan dibuat dengan sistem pre-order": "This order is prepared as a pre-order",
  "Rangkaian disiapkan dalam 3–5 hari. Tim kami akan mengatur pengiriman setelah pesanan siap.": "Your arrangement will be prepared in 3–5 days. Our team will arrange delivery when it is ready.",
  "Estimasi persiapan:": "Preparation estimate:",
  "Pre-order 3–5 hari": "3–5 day pre-order",
  "Pilih bank virtual account": "Choose a virtual account bank",
  "Geser untuk melihat bank lainnya.": "Swipe to see more banks.",
  "Batas pembayaran": "Payment deadline",
  "Sisa waktu": "Time remaining",
  "Waktu habis": "Expired",
  "Menunggu konfirmasi status dari Midtrans.": "Waiting for Midtrans status confirmation.",
  "Kartu Kredit / Debit": "Credit / Debit Card",
  "Catatan: ": "Note: ",
  "Kupon Diskon": "Discount Coupon",
  "Kosongkan semua buket dari keranjang?": "Remove all bouquets from your cart?",
  "Kosongkan": "Clear Cart",
  "Keranjang berhasil dikosongkan.": "Your cart has been cleared.",
  "Keranjangmu masih kosong": "Your cart is empty",
  "Yuk, temukan buket cantik yang cocok untukmu!": "Browse bouquets and find one that's right for you!",
  "Jelajahi Katalog": "Explore Catalog",
  "Keranjang Belanjaku": "My Cart",
  "item buket dipilih)": "bouquet items selected)",
  "Contoh: 'Tolong tuliskan selamat ulang tahun di kartu untuk Mama', atau permintaan khusus lainnya...": "Example: 'Please write happy birthday for Mom on the card,' or add another special request...",
  "Merangkai Cinta Sejak 2021": "Arranging Love Since 2021",
  "Kami percaya bahwa bunga adalah bahasa universal yang mampu mengungkapkan perasaan terdalam — rasa syukur, cinta, simpati, dan kebahagiaan.": "We believe flowers are a universal language that can express our deepest feelings — gratitude, love, sympathy, and joy.",
  "4.8 / 5 dari 500+ ulasan pelanggan": "4.8 / 5 from 500+ customer reviews",
  "Kisah Kami": "Our Story",
  "Berawal dari Sebuah Mimpi": "It Started with a Dream",
  "Kembang Berseri dimulai dari kecintaan seorang florist muda bernama Sari terhadap bunga. Di sudut kecil Bandung, ia mulai merangkai buket untuk teman-temannya yang akan wisuda, ulang tahun, dan perayaan lainnya.": "Kembang Berseri began with a young florist named Sari and her love of flowers. In a small corner of Bandung, she started arranging bouquets for friends celebrating graduations, birthdays, and other occasions.",
  "Dari mulut ke mulut, nama Kembang Berseri mulai dikenal. Pelanggan tidak hanya jatuh cinta pada keindahan buketnya, tapi juga pada kehangatan pelayanan dan perhatian pada setiap detail kecil.": "Word spread, and Kembang Berseri became known for more than beautiful bouquets. Customers also loved the warm service and care in every little detail.",
  "Kini, dengan tim kecil yang penuh semangat, kami terus berkomitmen untuk menghadirkan kebahagiaan melalui setiap rangkaian bunga yang kami ciptakan.": "Today, our passionate small team continues to bring joy through every floral arrangement we create.",
  "Visi Kami": "Our Vision",
  "Menjadi Florist Pilihan Utama": "To Become Your Florist of Choice",
  "Menjadi florist pilihan utama di Indonesia yang dikenal karena kualitas bunga terbaik, kreativitas tanpa batas, dan pelayanan yang sepenuh hati — menghadirkan kebahagiaan di setiap momen kehidupan.": "To be Indonesia's favorite florist, known for beautiful flowers, boundless creativity, and heartfelt service — bringing joy to every moment in life.",
  "Misi Kami": "Our Mission",
  "Komitmen Kami": "Our Commitment",
  "Menyediakan bunga segar berkualitas tinggi setiap hari": "Provide fresh, high-quality flowers every day",
  "Menciptakan rangkaian yang bermakna untuk setiap momen": "Create meaningful arrangements for every occasion",
  "Memberikan pengalaman berbelanja yang mudah dan menyenangkan": "Make shopping easy and enjoyable",
  "Mendukung petani bunga lokal Indonesia": "Support local Indonesian flower growers",
  "Menginspirasi kreativitas melalui workshop dan edukasi": "Inspire creativity through workshops and education",
  "Keunggulan Kami": "Our Advantages",
  "Mengapa Memilih Kami?": "Why Choose Us?",
  "Bahan Segar Berkualitas": "Fresh, Quality Flowers",
  "Setiap bunga dipilih langsung dari petani lokal pilihan setiap pagi agar selalu dalam kondisi terbaik.": "We hand-select flowers from trusted local growers each morning to ensure they arrive in their best condition.",
  "Dirangkai dengan Cinta": "Arranged with Care",
  "Setiap buket dikerjakan oleh florist berpengalaman yang mencurahkan perhatian pada setiap detail.": "Every bouquet is crafted by an experienced florist who cares about every detail.",
  "Garansi Kepuasan": "Satisfaction Guaranteed",
  "Jika kamu tidak puas, kami akan memperbaiki atau mengembalikan uangmu. Kepuasanmu adalah prioritas kami.": "If you're not satisfied, we'll make it right or refund you. Your happiness comes first.",
  "Komunitas yang Hangat": "A Welcoming Community",
  "Bergabunglah dengan komunitas pecinta bunga kami melalui workshop dan kegiatan kreativitas.": "Join our flower-loving community through workshops and creative events.",
  Galeri: "Gallery",
  "Karya Pilihan Kami": "Selected Creations",
  "Siap Memulai Momen Indahmu?": "Ready to Make a Beautiful Moment?",
  "Hubungi kami dan biarkan florist kami membantu merangkai buket sempurna untuk orang tersayangmu.": "Get in touch and let our florists create the perfect bouquet for someone you love.",
  "Temukan buket yang tepat untuk momen istimewa dan orang tersayang.": "Browse bouquets to find the right one for a special moment or someone you love.",
  "Jelajahi katalog": "Browse catalog",
  "PESAN CUSTOM": "CUSTOM ORDER",
  "Merangkai cinta dalam setiap buket. Hadir untuk merayakan setiap momen spesialmu dengan keindahan bunga segar pilihan.": "Arranging love in every bouquet. We celebrate your special moments with the beauty of carefully selected fresh flowers.",
  "Detail pembelian": "Purchase details",
  "Pembayaran & pengiriman": "Payment & delivery",
  "Status pembayaran": "Payment status",
  "Metode pembayaran": "Payment method",
  "Dibayar": "Paid",
  "Dikembalikan": "Refunded",
  "Belum dibayar": "Unpaid",
  "Gagal": "Failed",
  "Menunggu konfirmasi": "Awaiting confirmation",
  "Dikonfirmasi": "Confirmed",
  "Disiapkan": "Preparing",
  "Nama Pemesan": "Customer name",
  "Produk terjual": "Products sold",
  "Stok berkurang": "Stock reduced",
  "Apakah ingin men-delete user ini?": "Do you want to delete this user?",
  "Tekan dan tahan tombol Delete selama 3,4 detik.": "Press and hold Delete for 3.4 seconds.",
  "Sedang disiapkan": "Preparing",
  "Selesai": "Completed",
  "Dibatalkan": "Cancelled",
  "Transfer bank": "Bank transfer",
  "Bayar di tempat": "Cash on delivery",
  "Kartu kredit": "Credit card",
  "Jadwal pengiriman": "Delivery schedule",
  "Belum ditentukan": "Not set",
  "Catatan pesanan": "Order notes",
  "Catatan produk": "Item note",
  "Total pembayaran": "Order total",
  "Belum ada pesanan": "No purchases yet",
  "Pesanan yang kamu buat akan muncul di sini beserta rincian pembelian dan pengirimannya.": "Your purchases will appear here with their item and delivery details.",
  "Rangkaian mawar merah segar yang penuh makna cinta dan ketulusan. Cocok untuk mengungkapkan perasaan terdalam kepada orang yang kamu sayang.": "A fresh arrangement of red roses, full of love and sincerity. A lovely way to express your deepest feelings to someone special.",
  "Mawar merah telah lama menjadi simbol cinta yang abadi. Setiap kelopaknya menyimpan janji kesetiaan dan kehangatan yang tak lekang oleh waktu.": "Red roses have long symbolized enduring love. Each petal carries a promise of devotion and warmth that never fades.",
  "Kombinasi buket kelulusan bernuansa pink lembut yang anggun. Dilengkapi bunga baby's breath segar dan aksen pita pastel manis.": "An elegant graduation bouquet in soft pink, finished with fresh baby's breath and a sweet pastel ribbon.",
  "Warna pink lembut melambangkan kekaguman, kelembutan, dan apresiasi tulus atas perjuangan dan prestasi kelulusan yang membanggakan.": "Soft pink represents admiration, gentleness, and heartfelt appreciation for a graduate's hard work and achievement.",
  "Keindahan bunga tulip pastel yang elegan dan menenangkan. Cocok sebagai hadiah ulang tahun atau ungkapan kasih sayang yang manis.": "Elegant, soothing pastel tulips make a lovely birthday gift or a sweet way to show someone you care.",
  "Tulip pastel adalah lambang kasih sayang murni, rasa hormat, dan doa tulus untuk awal yang baru dan penuh harapan.": "Pastel tulips symbolize genuine affection, respect, and heartfelt wishes for a hopeful new beginning.",
  "Bunga matahari mekar cerah yang memancarkan energi positif, kebahagiaan, dan kehangatan untuk hari istimewa sahabat atau keluarga.": "Bright sunflowers bring positive energy, happiness, and warmth to a special day for a friend or family member.",
  "Bunga matahari melambangkan keceriaan, loyalitas tanpa syarat, dan semangat untuk selalu menatap masa depan yang terang benderang.": "Sunflowers symbolize cheerfulness, unwavering loyalty, and the spirit to look toward a bright future.",
  "Rangkaian mawar putih murni dan dedaunan eucalyptus pilihan yang memberikan nuansa klasik, bersih, dan berkelas tinggi.": "Pure white roses and handpicked eucalyptus create a classic, clean, and refined look.",
  "Mawar putih melambangkan ketulusan hati, kesucian niat, dan penghormatan terdalam dalam momen bersejarah.": "White roses symbolize sincerity, pure intentions, and deep respect for life's meaningful moments.",
  "Rangkaian bunga putih tenang untuk menyampaikan ungkapan belasungkawa, simpati yang tulus, dan doa penghiburan bagi keluarga yang berduka.": "A serene white arrangement to express condolences, heartfelt sympathy, and comfort to a grieving family.",
  "Bunga putih dalam momen duka cita adalah lambang doa ketenangan jiwa, kepedulian mendalam, dan kedamaian abadi.": "White flowers in times of loss symbolize prayers for peace, deep compassion, and eternal rest.",
  "Paduan manis aneka bunga bernuansa pastel lembut yang menyegarkan pandangan dan membangkitkan suasana hati bahagia.": "A sweet mix of soft pastel blooms that brightens the room and lifts the mood.",
  "Perpaduan warna pastel mencerminkan keharmonisan hubungan, keramahan, dan kelembutan kasih yang tulus tanpa pamrih.": "Pastel colors reflect harmony, warmth, and gentle, selfless affection.",
  "Buket eksklusif berukuran besar dengan paduan mawar premium impor, sentuhan emas mewah, dan kemasan eksklusif berkilau.": "A generous, exclusive bouquet of premium imported roses with luxurious gold accents and shimmering wrap.",
  "Kombinasi mawar impor dan rose gold melambangkan cinta yang berharga, penghormatan tinggi, dan kemegahan momen spesial.": "Imported roses and rose gold symbolize precious love, deep admiration, and the grandeur of a special occasion.",
  "Bouquet Mawar Rossa Romantis": "Romantic Red Rose Bouquet",
  "Handbouquet Wisuda Pink Dreamy": "Dreamy Pink Graduation Bouquet",
  "Buket Tulip Pastel Dreamy": "Dreamy Pastel Tulip Bouquet",
  "Bouquet Sunflower Ceria": "Cheerful Sunflower Bouquet",
  "Handbouquet Wisuda Classic White": "Classic White Graduation Bouquet",
  "Buket Mawar Putih Duka": "White Rose Sympathy Bouquet",
  "Bouquet Mix Pastel Romantis": "Romantic Pastel Mix Bouquet",
  "Handbouquet Premium Rose Gold": "Premium Rose Gold Bouquet",
  "Lihat detail": "View details",
  "pending confirmation": "Awaiting confirmation",
  "pending payment": "Payment pending",
  "Best Seller Wisuda": "Graduation Best Seller",
  "Pilihan Elegan": "Elegant Choice",
  "Terlaris DISKON": "Bestseller Sale",
  "Premium DISKON": "Premium Sale",
  "12 tangkai mawar merah segar pilihan": "12 handpicked fresh red roses",
  "Dibungkus kertas kraft premium warna nude": "Wrapped in premium nude kraft paper",
  "Pita satin merah mewah": "Luxury red satin ribbon",
  "Kartu ucapan custom gratis": "Free personalized greeting card",
  "Jumlah bunga (6, 12, 24, 50 tangkai)": "Flower quantity (6, 12, 24, or 50 stems)",
  "Warna pita (Merah, Emas, Pink, Putih)": "Ribbon color (red, gold, pink, or white)",
  "Pesan di kartu ucapan": "Message for the greeting card",
  "Tambah cokelat premium Ferrero Rocher": "Add premium Ferrero Rocher chocolates",
  "Warna tema wrapping (Soft Pink, Lilac, Sage Green)": "Wrapping theme (soft pink, lilac, or sage green)",
  "Pilihan kartu ucapan ucapan selamat gelar": "Choose a graduation greeting card",
  "Bordir nama wisudawan di selempang pita": "Embroider the graduate's name on the ribbon sash",
  "Pilihan warna tulip (Pink, Kuning Pastel, Putih)": "Tulip colors (pink, pastel yellow, or white)",
  "Pesan khusus di amplop lilin segel": "Add a custom message in a wax-sealed envelope",
  "Pesan motivasi atau doa di kartu": "Add an encouraging message or prayer to the card",
  "Tambah balon foil mini ucapan": "Add a mini foil balloon with a greeting",
  "Warna pita (Putih, Silver, Emas lembut)": "Ribbon color (white, silver, or soft gold)",
  "Kartu ucapan kaligrafi": "Calligraphy greeting card",
  "Pita belasungkawa cetak nama pengirim": "Printed sympathy ribbon with the sender's name",
  "Pesan penghiburan khusus di kartu duka": "Add a personal message of comfort to the sympathy card",
  "Warna dominan buket (Pink / Ungu Lilac / Peach)": "Main bouquet color (pink, lilac, or peach)",
  "Kartu ucapan custom": "Personalized greeting card",
  "Pilihan 18 hingga 36 tangkai": "Choose 18 to 36 stems",
  "Tambah lampu LED fairy lights terpasang di buket": "Add fairy lights to the bouquet",
  "Pesan khusus berlapis laminasi emas": "Add a custom message with gold foil",
  "10 tangkai mawar pink pastel & baby's breath": "10 pastel pink roses and baby's breath",
  "Kertas wrapping premium korean style water-resistant": "Premium water-resistant Korean-style wrap",
  "Pita satin baby pink": "Baby pink satin ribbon",
  "Topper boneka toga wisuda mini + kartu ucapan": "Mini graduation cap topper and greeting card",
  "7 tangkai tulip pastel segar kualitas import": "7 fresh imported pastel tulips",
  "Kertas cellophane matte elegan": "Elegant matte cellophane wrap",
  "Pita organza lembut": "Soft organza ribbon",
  "Kartu ucapan kaligrafi cetak": "Printed calligraphy greeting card",
  "3 kuntum sunflower mekar besar + daun eucalyptus segar": "3 large sunflowers with fresh eucalyptus leaves",
  "Wrapping kertas cokelat kraft natural": "Natural brown kraft paper wrap",
  "Tali rami aesthetic + pita kuning cerah": "Rustic jute twine and a bright yellow ribbon",
  "10 tangkai mawar putih holland segar": "10 fresh Dutch white roses",
  "Daun eucalyptus cinerea wangi": "Fragrant eucalyptus cinerea leaves",
  "Wrapping putih mutiara semi-transparan": "Translucent pearl-white wrap",
  "Pita sutra putih gading + kartu ucapan": "Ivory silk ribbon and greeting card",
  "Rangkaian mawar putih, krisan putih, dan daun pakis": "White roses, chrysanthemums, and fern leaves",
  "Wrapping monokrom tenang dengan pita hitam/putih": "Serene monochrome wrap with a black or white ribbon",
  "Kartu ucapan simpati bertulisan belasungkawa resmi": "Formal sympathy card",
  "Kombinasi mawar pastel, carnation lembut, dan gomphrena": "Pastel roses, soft carnations, and gomphrena",
  "Wrapping kertas lilac & pink pastel kombinasi": "Lilac and pastel pink paper wrap",
  "Pita satin pastel ganda + kartu ucapan": "Double pastel satin ribbon and greeting card",
  "18 tangkai mawar premium pilihan dengan kelopak tebal": "18 handpicked premium roses with full petals",
  "Wrapping metalik rose gold eksklusif": "Exclusive metallic rose gold wrap",
  "Pita beludru burgundy dengan aksen gold": "Burgundy velvet ribbon with gold accents",
  "Kotak kartu ucapan embossed mewah": "Luxury embossed greeting card box",
  "Bunganya cantik sekali! Segar dan packagingnya rapi. Pasti pesan lagi!": "The flowers are beautiful and fresh, and the packaging is lovely. I'll order again!",
  "Pengiriman tepat waktu, kondisi bunga masih sangat segar. Recommended!": "The flowers arrived on time and were very fresh. Highly recommended!",
  "Buketnya indah sesuai foto. Harga terjangkau untuk kualitas yang sebagus ini.": "The bouquet looks just like the photo. Great quality for the price.",
  "Buketnya cantik banget! Pas banget buat wisuda aku. Bunganya segar dan packagingnya rapi. Teman-teman pada nanya beli di mana 😍": "Such a beautiful bouquet for my graduation! The flowers were fresh and the packaging was lovely. My friends kept asking where I got it 😍",
  "Wrapping rapi banget ala Korea. Bunga tahan seharian selama prosesi wisuda.": "The Korean-style wrapping is so neat. The flowers stayed fresh throughout the graduation ceremony.",
  "Pacar saya suka sekali tulip pastelnya! Masih kuncup segar saat sampai.": "My partner loved the pastel tulips! They arrived fresh and still in bud.",
  "Warnanya bener-bener cerah dan bikin yang nerima langsung senyum lebar!": "The colors are so bright, they made the recipient smile right away!",
  "Sangat cocok untuk foto wisuda dan resepsi. Tampak mewah dan tahan lama.": "Perfect for graduation photos and receptions. Elegant and long-lasting.",
  "Pengiriman sangat cepat dan tepat waktu ke rumah duka. Karangannya rapi dan sopan.": "Delivered quickly and on time to the funeral home. The arrangement was tasteful and respectful.",
  "Warnanya gemas banget! Wangi bunganya juga alami dan tidak layu.": "The colors are adorable! The flowers smell lovely and stayed fresh.",
  "Buket paling mewah yang pernah saya pesan. Istri saya sangat terharu saat anniversary ke-5.": "The most luxurious bouquet I've ever ordered. My wife was touched on our fifth anniversary.",
  " produk ditemukan": " products found",
  " buket dipilih": " bouquets selected",
  " jenis produk": " products",
  " item": " items",
  "item)": "items)",
  " hari lalu": " days ago",
  " minggu lalu": " weeks ago",
};

const translationPairs = Object.entries(translations).sort(([left], [right]) => right.length - left.length);
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const translationPattern = new RegExp(translationPairs.map(([source]) => escapeRegExp(source)).join("|"), "g");

const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
}>({ language: "id", setLanguage: () => {} });

function translateDocument(language: Language) {
  // shortcut: only copy present in this dictionary is translated; add locale fields when database product copy needs editorial translation.
  const localizedPairs: [string, string][] = translationPairs
    .map(([indonesian, english]): [string, string] =>
      language === "en" ? [indonesian, english] : [english, indonesian]
    )
    .sort(([left], [right]) => right.length - left.length);
  const localizedValues = new Map(localizedPairs);
  const pattern = language === "en"
    ? translationPattern
    : new RegExp(localizedPairs.map(([source]) => escapeRegExp(source)).join("|"), "g");
  const translate = (value: string) => {
    return value.replace(pattern, (match) => String(localizedValues.get(match) ?? match));
  };

  const root = document.body;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node: Node | null;

  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent || parent.closest("script, style, noscript, textarea, [contenteditable='true'], [data-no-translate]")) continue;

    const value = node.nodeValue ?? "";
    const trimmed = value.trim();
    if (!trimmed) continue;

    const translated = translate(trimmed);
    if (translated && translated !== trimmed) {
      node.nodeValue = value.replace(trimmed, translated);
    }
  }

  const attributes = ["aria-label", "placeholder", "title"];
  for (const element of root.querySelectorAll<HTMLElement>("[aria-label], [placeholder], [title]")) {
    if (element.closest("[data-no-translate]")) continue;
    for (const attribute of attributes) {
      const value = element.getAttribute(attribute);
      if (!value) continue;
      const translated = translate(value);
      if (translated && translated !== value) element.setAttribute(attribute, translated);
    }
  }

  document.documentElement.lang = language;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("id");

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem("berseri-language");
    if (savedLanguage === "en" || savedLanguage === "id") {
      startTransition(() => setLanguageState(savedLanguage));
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("berseri-language", language);
    translateDocument(language);

    const observer = new MutationObserver(() => translateDocument(language));
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["aria-label", "placeholder", "title"],
    });
    return () => observer.disconnect();
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage: setLanguageState }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

import { Transaction, Product } from './types';
import { formatCurrency } from './store';

export function getAIResponse(userMessage: string, transactions: Transaction[], products: Product[]): string {
  const msg = userMessage.toLowerCase();

  // Greeting
  if (msg.match(/^(halo|hai|hi|hello|selamat)/)) {
    return `Halo! 👋 Saya adalah AI Assistant kasir Anda. Saya bisa membantu Anda dengan:\n\n• 📊 **Analisis penjualan** - Tanya tentang performa penjualan\n• 📦 **Stok produk** - Cek stok dan rekomendasi restock\n• 💡 **Tips kasir** - Saran untuk meningkatkan penjualan\n• 📈 **Prediksi** - Perkiraan penjualan ke depan\n• 🔍 **Laporan** - Ringkasan transaksi dan laporan\n\nSilakan tanyakan apa saja! 😊`;
  }

  // Sales analysis
  if (msg.match(/(penjualan|sales|omset|pendapatan|revenue)/)) {
    const today = new Date().toDateString();
    const todayTx = transactions.filter(t => new Date(t.date).toDateString() === today);
    const todayTotal = todayTx.reduce((sum, t) => sum + t.total, 0);
    
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekTx = transactions.filter(t => new Date(t.date) >= weekAgo);
    const weekTotal = weekTx.reduce((sum, t) => sum + t.total, 0);
    
    const avgPerDay = weekTx.length > 0 ? weekTotal / 7 : 0;

    return `📊 **Analisis Penjualan**\n\n` +
      `📅 **Hari ini:**\n` +
      `• Total transaksi: ${todayTx.length} transaksi\n` +
      `• Pendapatan: ${formatCurrency(todayTotal)}\n\n` +
      `📅 **7 hari terakhir:**\n` +
      `• Total transaksi: ${weekTx.length} transaksi\n` +
      `• Total pendapatan: ${formatCurrency(weekTotal)}\n` +
      `• Rata-rata per hari: ${formatCurrency(avgPerDay)}\n\n` +
      `💡 **Insight:** ${todayTotal > avgPerDay ? 'Penjualan hari ini di atas rata-rata! Pertahankan!' : 'Penjualan hari ini di bawah rata-rata. Pertimbangkan promo untuk meningkatkan penjualan.'}`;
  }

  // Top products
  if (msg.match(/(terlaris|terbanyak|top|favorit|populer)/)) {
    const productSales: Record<string, { name: string; qty: number; revenue: number }> = {};
    
    transactions.forEach(t => {
      t.items.forEach(item => {
        if (!productSales[item.product.id]) {
          productSales[item.product.id] = { name: item.product.name, qty: 0, revenue: 0 };
        }
        productSales[item.product.id].qty += item.quantity;
        productSales[item.product.id].revenue += item.product.price * item.quantity;
      });
    });

    const sorted = Object.values(productSales).sort((a, b) => b.qty - a.qty).slice(0, 5);
    
    if (sorted.length === 0) return '📦 Belum ada data penjualan. Mulai transaksi terlebih dahulu!';

    let response = '🏆 **Produk Terlaris**\n\n';
    sorted.forEach((p, i) => {
      const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
      response += `${medals[i]} **${p.name}**\n   Terjual: ${p.qty}x | Revenue: ${formatCurrency(p.revenue)}\n\n`;
    });
    
    response += `💡 **Saran:** Pastikan stok ${sorted[0].name} selalu tersedia karena ini produk paling diminati!`;
    return response;
  }

  // Stock
  if (msg.match(/(stok|stock|sisa|gudang|inventory)/)) {
    const lowStock = products.filter(p => p.stock < 15);
    const outOfStock = products.filter(p => p.stock === 0);
    
    let response = '📦 **Status Stok Produk**\n\n';
    
    if (outOfStock.length > 0) {
      response += `🚨 **Stok Habis (${outOfStock.length} produk):**\n`;
      outOfStock.forEach(p => { response += `• ${p.name}\n`; });
      response += '\n';
    }
    
    if (lowStock.length > 0) {
      response += `⚠️ **Stok Menipis (<15 unit):**\n`;
      lowStock.forEach(p => { response += `• ${p.name} (sisa: ${p.stock})\n`; });
      response += '\n';
    }
    
    if (lowStock.length === 0 && outOfStock.length === 0) {
      response += '✅ Semua stok dalam kondisi aman!\n\n';
    }
    
    response += `💡 **Rekomendasi:** ${lowStock.length > 0 ? 'Segera restock produk yang stoknya menipis untuk menghindari kehabisan.' : 'Stok aman, pertahankan manajemen stok yang baik!'}`;
    return response;
  }

  // Tips
  if (msg.match(/(tips|saran|suggestion|sarana|cara|bagaimana|how)/)) {
    const tips = [
      '💡 Tawarkan produk tambahan (upselling) saat pelanggan memesan makanan utama. Contoh: "Mau tambah minum, Kak?"',
      '💡 Buat paket bundling untuk meningkatkan nilai transaksi. Contoh: Paket Nasi + Minuman dengan harga spesial.',
      '💡 Catat jam sibuk untuk mengoptimalkan jadwal kerja dan persiapan stok.',
      '💡 Berikan diskon kecil untuk pembelian dalam jumlah besar untuk mendorong repeat order.',
      '💡 Pastikan tampilan produk menarik dan harga terlihat jelas untuk mempercepat keputusan pelanggan.',
      '💡 Evaluasi produk yang kurang laku dan pertimbangkan untuk mengganti atau mempromosikannya.',
    ];
    
    const randomTip = tips[Math.floor(Math.random() * tips.length)];
    return `🌟 **Tips untuk Kasir**\n\n${randomTip}\n\nMau tips lainnya? Tanya lagi ya! 😊`;
  }

  // Payment method analysis
  if (msg.match(/(pembayaran|payment|metode|bayar)/)) {
    const cashCount = transactions.filter(t => t.paymentMethod === 'cash').length;
    const cardCount = transactions.filter(t => t.paymentMethod === 'card').length;
    const ewalletCount = transactions.filter(t => t.paymentMethod === 'ewallet').length;
    const total = transactions.length;
    
    if (total === 0) return '📊 Belum ada data transaksi.';
    
    return `💳 **Analisis Metode Pembayaran**\n\n` +
      `• 💵 Tunai: ${cashCount} transaksi (${Math.round(cashCount/total*100)}%)\n` +
      `• 💳 Kartu: ${cardCount} transaksi (${Math.round(cardCount/total*100)}%)\n` +
      `• 📱 E-Wallet: ${ewalletCount} transaksi (${Math.round(ewalletCount/total*100)}%)\n\n` +
      `💡 **Saran:** ${cashCount > cardCount + ewalletCount ? 'Mayoritas pelanggan membayar tunai. Pastikan uang kembalian selalu tersedia.' : 'Metode pembayaran digital semakin populer. Pertimbangkan untuk menambah opsi pembayaran.'}`;
  }

  // Help
  if (msg.match(/(bantuan|help|bisa apa|fitur|kemampuan)/)) {
    return `🤖 **Saya bisa membantu Anda dengan:**\n\n` +
      `1. 📊 **Analisis Penjualan** - "Bagaimana penjualan hari ini?"\n` +
      `2. 🏆 **Produk Terlaris** - "Produk apa yang paling laris?"\n` +
      `3. 📦 **Cek Stok** - "Bagaimana status stok?"\n` +
      `4. 💳 **Metode Pembayaran** - "Analisis metode pembayaran"\n` +
      `5. 💡 **Tips Kasir** - "Beri saya tips"\n` +
      `6. 📈 **Prediksi** - "Prediksi penjualan besok"\n` +
      `7. 📝 **Ringkasan** - "Buatkan ringkasan hari ini"\n\n` +
      `Cukup ketik pertanyaan Anda dalam bahasa sehari-hari! 😊`;
  }

  // Prediction
  if (msg.match(/(prediksi|ramalan|forecast|perkiraan|besok)/)) {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekTx = transactions.filter(t => new Date(t.date) >= weekAgo);
    const weekTotal = weekTx.reduce((sum, t) => sum + t.total, 0);
    const avgPerDay = weekTx.length > 0 ? weekTotal / 7 : 0;
    const predicted = avgPerDay * (0.9 + Math.random() * 0.3);
    
    return `📈 **Prediksi Penjualan**\n\n` +
      `Berdasarkan data 7 hari terakhir:\n\n` +
      `• Rata-rata harian: ${formatCurrency(avgPerDay)}\n` +
      `• Prediksi besok: ${formatCurrency(predicted)}\n` +
      `• Estimasi transaksi: ${Math.round(avgPerDay > 0 ? (predicted / (weekTotal / weekTx.length)) * (weekTx.length / 7) : 0)} transaksi\n\n` +
      `💡 **Catatan:** Prediksi ini berdasarkan tren historis. Hasil aktual bisa berbeda tergantung faktor eksternal (cuaca, hari libur, event, dll).`;
  }

  // Summary
  if (msg.match(/(ringkasan|summary|rekap|laporan hari)/)) {
    const today = new Date().toDateString();
    const todayTx = transactions.filter(t => new Date(t.date).toDateString() === today);
    const todayTotal = todayTx.reduce((sum, t) => sum + t.total, 0);
    const totalItems = todayTx.reduce((sum, t) => sum + t.items.reduce((s, i) => s + i.quantity, 0), 0);
    
    return `📝 **Ringkasan Hari Ini**\n\n` +
      `📅 ${new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}\n\n` +
      `• Jumlah transaksi: **${todayTx.length}**\n` +
      `• Total item terjual: **${totalItems}**\n` +
      `• Total pendapatan: **${formatCurrency(todayTotal)}**\n` +
      `• Rata-rata per transaksi: **${formatCurrency(todayTx.length > 0 ? todayTotal / todayTx.length : 0)}**\n\n` +
      `${todayTx.length > 0 ? '✅ Hari yang produktif! Terus semangat!' : '📋 Belum ada transaksi hari ini. Yuk mulai melayani pelanggan!'}`;
  }

  // Default response
  return `🤔 Saya belum memahami pertanyaan Anda. Coba tanyakan tentang:\n\n` +
    `• "Bagaimana penjualan hari ini?"\n` +
    `• "Produk apa yang paling laris?"\n` +
    `• "Bagaimana status stok?"\n` +
    `• "Beri saya tips kasir"\n` +
    `• "Buatkan ringkasan hari ini"\n\n` +
    `Ketik **"bantuan"** untuk melihat semua fitur saya! 😊`;
}

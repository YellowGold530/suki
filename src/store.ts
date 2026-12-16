import { Product, Transaction } from './types';
import { v4 as uuidv4 } from 'uuid';

const PRODUCTS_KEY = 'pos_products';
const TRANSACTIONS_KEY = 'pos_transactions';
const SETTINGS_KEY = 'pos_settings';

export const defaultProducts: Product[] = [
  { id: uuidv4(), name: 'Nasi Goreng', price: 15000, stock: 50, category: 'Makanan' },
  { id: uuidv4(), name: 'Mie Goreng', price: 13000, stock: 40, category: 'Makanan' },
  { id: uuidv4(), name: 'Ayam Goreng', price: 18000, stock: 30, category: 'Makanan' },
  { id: uuidv4(), name: 'Es Teh Manis', price: 5000, stock: 100, category: 'Minuman' },
  { id: uuidv4(), name: 'Es Jeruk', price: 7000, stock: 80, category: 'Minuman' },
  { id: uuidv4(), name: 'Kopi Hitam', price: 8000, stock: 60, category: 'Minuman' },
  { id: uuidv4(), name: 'Roti Bakar', price: 10000, stock: 25, category: 'Snack' },
  { id: uuidv4(), name: 'Kentang Goreng', price: 12000, stock: 35, category: 'Snack' },
  { id: uuidv4(), name: 'Jus Alpukat', price: 12000, stock: 45, category: 'Minuman' },
  { id: uuidv4(), name: 'Sate Ayam (10 tusuk)', price: 20000, stock: 20, category: 'Makanan' },
  { id: uuidv4(), name: 'Gado-Gado', price: 12000, stock: 30, category: 'Makanan' },
  { id: uuidv4(), name: 'Air Mineral', price: 4000, stock: 200, category: 'Minuman' },
];

export function getProducts(): Product[] {
  const data = localStorage.getItem(PRODUCTS_KEY);
  if (!data) {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(defaultProducts));
    return defaultProducts;
  }
  return JSON.parse(data);
}

export function saveProducts(products: Product[]) {
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}

export function getTransactions(): Transaction[] {
  const data = localStorage.getItem(TRANSACTIONS_KEY);
  if (!data) return [];
  return JSON.parse(data);
}

export function saveTransaction(transaction: Transaction) {
  const transactions = getTransactions();
  transactions.push(transaction);
  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
}

export function getSettings() {
  const data = localStorage.getItem(SETTINGS_KEY);
  const defaults = {
    storeName: 'Warung Bahagia',
    taxRate: 10,
    cashierName: 'Kasir 1',
    receiptFooter: 'Terima kasih atas kunjungan Anda!',
  };
  if (!data) return defaults;
  return JSON.parse(data);
}

export function saveSettings(settings: any) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
}

export function generateDemoTransactions() {
  const products = getProducts();
  const transactions: Transaction[] = [];
  const now = new Date();

  for (let day = 0; day < 7; day++) {
    const numTransactions = Math.floor(Math.random() * 8) + 5;
    for (let t = 0; t < numTransactions; t++) {
      const numItems = Math.floor(Math.random() * 4) + 1;
      const items = [];
      let subtotal = 0;

      for (let i = 0; i < numItems; i++) {
        const product = products[Math.floor(Math.random() * products.length)];
        const qty = Math.floor(Math.random() * 3) + 1;
        items.push({ product, quantity: qty, discount: 0 });
        subtotal += product.price * qty;
      }

      const discount = Math.random() > 0.7 ? Math.floor(subtotal * 0.05) : 0;
      const tax = Math.floor((subtotal - discount) * 0.1);
      const total = subtotal - discount + tax;
      const paymentMethods: ('cash' | 'card' | 'ewallet')[] = ['cash', 'card', 'ewallet'];
      const paymentMethod = paymentMethods[Math.floor(Math.random() * 3)];

      const date = new Date(now);
      date.setDate(date.getDate() - day);
      date.setHours(Math.floor(Math.random() * 12) + 8, Math.floor(Math.random() * 60));

      transactions.push({
        id: uuidv4(),
        items,
        subtotal,
        discount,
        tax,
        total,
        paymentMethod,
        amountPaid: paymentMethod === 'cash' ? Math.ceil(total / 10000) * 10000 : total,
        change: paymentMethod === 'cash' ? Math.ceil(total / 10000) * 10000 - total : 0,
        date: date.toISOString(),
        cashierName: 'Kasir 1',
      });
    }
  }

  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
  return transactions;
}

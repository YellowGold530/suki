export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  barcode?: string;
  image?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  discount: number;
}

export interface Transaction {
  id: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMethod: 'cash' | 'card' | 'ewallet';
  amountPaid: number;
  change: number;
  date: string;
  cashierName: string;
}

export interface DailyReport {
  date: string;
  totalSales: number;
  totalTransactions: number;
  totalItems: number;
  topProducts: { name: string; qty: number; revenue: number }[];
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export type Page = 'dashboard' | 'pos' | 'products' | 'reports' | 'ai-assistant' | 'settings';

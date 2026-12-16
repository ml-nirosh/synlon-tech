export type Role = "CUSTOMER" | "ADMIN";

export type OrderStatus =
  | "PENDING"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  productCount?: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  stock: number;
  images: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  unitPriceCentsSnap: number;
  product: {
    id: string;
    sku: string;
    name: string;
    slug: string;
    images: string[];
  };
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  totalCents: number;
  paymentProvider: string | null;
  paymentRef: string | null;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  createdAt: string;
  updatedAt: string;
  user?: { id: string; name: string; email: string };
  items: OrderItem[];
}

export interface AdminStats {
  totalRevenueCents: number;
  paidOrdersCount: number;
  totalOrders: number;
  pendingOrders: number;
  lowStockCount: number;
  totalProducts: number;
}
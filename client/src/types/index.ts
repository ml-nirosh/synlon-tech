// Shared TypeScript interfaces matching the backend API responses
// (User, Product, Category, Order, Promotion, CardOffer, StoreSetting, Message, Review).

export type Role = "CUSTOMER" | "ADMIN";
export type CurrencyCode = "LKR" | "USD";
export type CardType = "CREDIT" | "DEBIT" | "BOTH";
export type DeliveryZone = "KANDY_FREE" | "OTHER_AREAS" | "STORE_PICKUP";
export type PaymentMethod = "COD" | "CREDIT_CARD" | "DEBIT_CARD" | "KOKO";

export type OrderStatus =
  | "PENDING"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type DiscountType = "PERCENTAGE" | "FIXED";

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
  compareAtPriceCents: number | null;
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

export interface Promotion {
  id: string;
  code: string;
  title: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderCents: number;
  maxDiscountCents: number | null;
  maxUses: number | null;
  usedCount: number;
  startsAt: string;
  expiresAt: string | null;
  isActive: boolean;
  showOnBanner: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CardOffer {
  id: string;
  title: string;
  bankName: string;
  cardType: CardType;
  discountType: DiscountType;
  discountValue: number;
  minOrderCents: number;
  maxDiscountCents: number | null;
  isActive: boolean;
  showOnBanner: boolean;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSetting {
  id: string;
  storeName: string;
  logoUrl: string | null;
  address: string;
  phone: string;
  email: string;
  whatsappNumber: string | null;
  openingHours: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  usdExchangeRate: number;
  kandyDeliveryFeeCents: number;
  otherAreaDeliveryFeeCents: number;
  freeDeliveryAreas: string;
  codFeeCents: number;
  creditCardFeePercent: number;
  debitCardFeePercent: number;
  kokoFeePercent: number;
  updatedAt?: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  isRead: boolean;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  rating: number;
  title: string | null;
  comment: string;
  adminReply: string | null;
  repliedAt: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email?: string;
  };
  product?: {
    id: string;
    name: string;
    slug: string;
    sku: string;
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
  subtotalCents: number;
  discountCents: number;
  cardOfferDiscountCents: number;
  deliveryZone: DeliveryZone;
  deliveryFeeCents: number;
  paymentMethod: PaymentMethod;
  paymentFeeCents: number;
  totalCents: number;
  promoCode: string | null;
  cardOfferTitle: string | null;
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
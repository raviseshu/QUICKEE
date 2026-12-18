export type Category = "Footwear" | "Accessories" | "Home" | "Prints";

export interface Variant {
  id: string;
  label: string;
  priceDelta: number;
}

export interface Product {
  id: string;
  brand: string;
  name: string;
  category: Category;
  price: number;
  mrp: number;
  image: string;
  alt: string;
  variantType: string;
  variants: Variant[];
  description: string;
  badge?: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  qty: number;
}

export interface Address {
  id: string;
  name: string;
  line: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
}

export type PaymentMethodId = "upi" | "card" | "netbanking" | "cod";

export interface OrderItem {
  productId: string;
  productName: string;
  brand: string;
  variantLabel: string;
  image: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  createdAt: string;
  paymentMethodId: PaymentMethodId;
  paymentLabel: string;
  amount: number;
  address: Address;
  deliverySlot: string;
  estimatedDelivery: string;
  items: OrderItem[];
  subtotal: number;
  merchandiseDiscount: number;
  couponCode: string | null;
  couponDiscount: number;
  deliveryFee: number;
  total: number;
}

export interface CartItemSnapshot {
  item: CartItem;
  product: Product;
  variant: Variant;
}
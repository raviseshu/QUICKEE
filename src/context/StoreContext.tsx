import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { products } from "../data/products";
import {
  calculateCart,
  resolveCoupon,
  type CouponIssue,
  type CouponOffer,
} from "../lib/pricing";
import type {
  Address,
  CartItem,
  Order,
  PaymentMethodId,
} from "../types";

const CART_KEY = "quikee.cart.v1";
const WISHLIST_KEY = "quikee.wishlist.v1";
const ADDRESS_KEY = "quikee.addresses.v1";
const ORDER_KEY = "quikee.last-order.v1";
const PREF_KEY = "quikee.prefs.v1";

const defaultAddress: Address = {
  id: "address-saved",
  name: "Riya Sharma",
  line: "House 12, Sai Nagar, Koramangala",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560034",
  landmark: "Near Astra Arena",
};

interface StoredCart {
  items: CartItem[];
  couponCode: string | null;
}

interface StoredAddresses {
  addresses: Address[];
  selectedAddressId: string;
}

interface StoredPrefs {
  paymentPreference: PaymentMethodId;
}

type CouponApplyResult =
  | { ok: true; offer: CouponOffer }
  | { ok: false; issue: CouponIssue };

interface StoreContextValue {
  items: CartItem[];
  couponCode: string | null;
  totals: ReturnType<typeof calculateCart>;
  wishlist: string[];
  lastOrder: Order | null;
  addresses: Address[];
  selectedAddress: Address;
  paymentPreference: PaymentMethodId;
  notice: { code: string; message: string } | null;
  addItem: (productId: string, variantId: string, qty?: number) => void;
  setQty: (productId: string, variantId: string, qty: number) => void;
  removeItem: (productId: string, variantId: string) => void;
  updateVariant: (productId: string, fromVariantId: string, toVariantId: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => CouponApplyResult;
  removeCoupon: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  completeOrder: (order: Order) => void;
  saveAddress: (input: Omit<Address, "id">, id?: string) => string;
  selectAddress: (id: string) => void;
  setPaymentPreference: (method: PaymentMethodId) => void;
  dismissNotice: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private mode; the app still works in memory.
  }
}

function sanitizeCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];

  const merged = new Map<string, CartItem>();

  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Partial<CartItem>;
    const product = products.find((entry) => entry.id === item.productId);
    const variant = product?.variants.find((entry) => entry.id === item.variantId);
    const qty = Math.floor(Number(item.qty));

    if (!product || !variant || !Number.isFinite(qty) || qty <= 0) continue;

    const key = `${product.id}::${variant.id}`;
    const existing = merged.get(key);
    merged.set(key, {
      productId: product.id,
      variantId: variant.id,
      qty: Math.min(99, existing ? existing.qty + qty : qty),
    });
  }

  return [...merged.values()];
}

function sanitizeWishlist(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set(
    value
      .filter((entry): entry is string => typeof entry === "string")
      .filter((id) => products.some((product) => product.id === id))
  );
  return [...ids];
}

function sanitizeAddresses(value: unknown): StoredAddresses {
  if (!value || typeof value !== "object") {
    return { addresses: [defaultAddress], selectedAddressId: defaultAddress.id };
  }

  const candidate = value as Partial<StoredAddresses>;
  const addresses = Array.isArray(candidate.addresses)
    ? candidate.addresses.filter(
        (entry): entry is Address =>
          Boolean(entry) &&
          typeof entry.id === "string" &&
          typeof entry.name === "string" &&
          typeof entry.line === "string" &&
          typeof entry.city === "string" &&
          typeof entry.state === "string" &&
          typeof entry.pincode === "string" &&
          /^\d{6}$/.test(entry.pincode)
      )
    : [];

  if (addresses.length === 0) {
    return { addresses: [defaultAddress], selectedAddressId: defaultAddress.id };
  }

  const selectedAddressId =
    candidate.selectedAddressId && addresses.some((entry) => entry.id === candidate.selectedAddressId)
      ? candidate.selectedAddressId
      : addresses[0].id;

  return { addresses, selectedAddressId };
}

function sanitizePrefs(value: unknown): StoredPrefs {
  if (!value || typeof value !== "object") return { paymentPreference: "upi" };
  const method = (value as Partial<StoredPrefs>).paymentPreference;
  return method === "card" || method === "netbanking" || method === "cod" || method === "upi"
    ? { paymentPreference: method }
    : { paymentPreference: "upi" };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() =>
    sanitizeCart(readStorage<StoredCart>(CART_KEY, { items: [], couponCode: null }).items)
  );
  const [couponCode, setCouponCode] = useState<string | null>(() =>
    readStorage<StoredCart>(CART_KEY, { items: [], couponCode: null }).couponCode
  );
  const [wishlist, setWishlist] = useState<string[]>(() => sanitizeWishlist(readStorage<unknown>(WISHLIST_KEY, [])));
  const [lastOrder, setLastOrder] = useState<Order | null>(() => readStorage<Order | null>(ORDER_KEY, null));
  const [addresses, setAddresses] = useState<Address[]>(() =>
    sanitizeAddresses(readStorage<unknown>(ADDRESS_KEY, null)).addresses
  );
  const [selectedAddressId, setSelectedAddressId] = useState<string>(() =>
    sanitizeAddresses(readStorage<unknown>(ADDRESS_KEY, null)).selectedAddressId
  );
  const [paymentPreference, setPaymentPreferenceState] = useState<PaymentMethodId>(() =>
    sanitizePrefs(readStorage<unknown>(PREF_KEY, { paymentPreference: "upi" })).paymentPreference
  );
  const [notice, setNotice] = useState<{ code: string; message: string } | null>(null);

  const totals = useMemo(() => calculateCart(items, couponCode), [items, couponCode]);
  const selectedAddress =
    addresses.find((address) => address.id === selectedAddressId) ?? addresses[0] ?? defaultAddress;

  useEffect(() => {
    writeStorage(CART_KEY, { items, couponCode });
  }, [items, couponCode]);

  useEffect(() => {
    writeStorage(WISHLIST_KEY, wishlist);
  }, [wishlist]);

  useEffect(() => {
    writeStorage(ADDRESS_KEY, { addresses, selectedAddressId });
  }, [addresses, selectedAddressId]);

  useEffect(() => {
    writeStorage(ORDER_KEY, lastOrder);
  }, [lastOrder]);

  useEffect(() => {
    writeStorage(PREF_KEY, { paymentPreference });
  }, [paymentPreference]);

  useEffect(() => {
    if (!totals.couponIssue) return;
    setCouponCode(null);
    setNotice({ code: totals.couponIssue.code, message: totals.couponIssue.message });
  }, [totals.couponIssue]);

  const addItem = useCallback((productId: string, variantId: string, qty = 1) => {
    setItems((current) => {
      const existing = current.find(
        (item) => item.productId === productId && item.variantId === variantId
      );
      if (existing) {
        return current.map((item) =>
          item === existing
            ? { ...item, qty: Math.min(99, item.qty + Math.max(1, qty)) }
            : item
        );
      }
      return [...current, { productId, variantId, qty: Math.max(1, qty) }];
    });
  }, []);

  const setQty = useCallback((productId: string, variantId: string, qty: number) => {
    setItems((current) =>
      current
        .map((item) =>
          item.productId === productId && item.variantId === variantId
            ? { ...item, qty: Math.min(99, Math.max(1, Math.floor(qty))) }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  }, []);

  const removeItem = useCallback((productId: string, variantId: string) => {
    setItems((current) =>
      current.filter(
        (item) => !(item.productId === productId && item.variantId === variantId)
      )
    );
  }, []);

  const updateVariant = useCallback(
    (productId: string, fromVariantId: string, toVariantId: string) => {
      setItems((current) => {
        const existing = current.find(
          (item) => item.productId === productId && item.variantId === fromVariantId
        );
        if (!existing) return current;
        const duplicate = current.find(
          (item) => item.productId === productId && item.variantId === toVariantId
        );
        if (duplicate) {
          return current
            .filter((item) => item !== existing && item !== duplicate)
            .concat({
              productId,
              variantId: toVariantId,
              qty: Math.min(99, duplicate.qty + existing.qty),
            });
        }
        return current.map((item) =>
          item === existing ? { ...item, variantId: toVariantId } : item
        );
      });
    },
    []
  );

  const clearCart = useCallback(() => {
    setItems([]);
    setCouponCode(null);
    setNotice(null);
  }, []);

  const applyCoupon = useCallback(
    (code: string): CouponApplyResult => {
      const normalized = code.trim().toUpperCase();
      const result = resolveCoupon(normalized, totals.subtotal);
      if (result.offer) {
        setCouponCode(normalized);
        setNotice(null);
        return { ok: true, offer: result.offer };
      }
      return {
        ok: false,
        issue:
          result.issue ?? {
            code: normalized,
            message: "This coupon is not available for your bag.",
          },
      };
    },
    [totals.subtotal]
  );

  const removeCoupon = useCallback(() => {
    setCouponCode(null);
    setNotice(null);
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId]
    );
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist]
  );

  const completeOrder = useCallback((order: Order) => {
    setLastOrder(order);
    setItems([]);
    setCouponCode(null);
    setNotice(null);
    setPaymentPreferenceState(order.paymentMethodId);
  }, []);

  const saveAddress = useCallback(
    (input: Omit<Address, "id">, id?: string) => {
      const clean: Omit<Address, "id"> = {
        name: input.name.trim(),
        line: input.line.trim(),
        city: input.city.trim(),
        state: input.state.trim(),
        pincode: input.pincode.trim(),
        landmark: input.landmark?.trim() || undefined,
      };

      if (id) {
        setAddresses((current) =>
          current.map((address) => (address.id === id ? { ...address, ...clean } : address))
        );
        setSelectedAddressId(id);
        return id;
      }

      const created: Address = { ...clean, id: `address-${Date.now()}` };
      setAddresses((current) => [...current, created]);
      setSelectedAddressId(created.id);
      return created.id;
    },
    []
  );

  const selectAddress = useCallback((id: string) => {
    setSelectedAddressId(id);
  }, []);

  const setPaymentPreference = useCallback((method: PaymentMethodId) => {
    setPaymentPreferenceState(method);
  }, []);

  const dismissNotice = useCallback(() => setNotice(null), []);

  const value = useMemo<StoreContextValue>(
    () => ({
      items,
      couponCode,
      totals,
      wishlist,
      lastOrder,
      addresses,
      selectedAddress,
      paymentPreference,
      notice,
      addItem,
      setQty,
      removeItem,
      updateVariant,
      clearCart,
      applyCoupon,
      removeCoupon,
      toggleWishlist,
      isWishlisted,
      completeOrder,
      saveAddress,
      selectAddress,
      setPaymentPreference,
      dismissNotice,
    }),
    [
      items,
      couponCode,
      totals,
      wishlist,
      lastOrder,
      addresses,
      selectedAddress,
      paymentPreference,
      notice,
      addItem,
      setQty,
      removeItem,
      updateVariant,
      clearCart,
      applyCoupon,
      removeCoupon,
      toggleWishlist,
      isWishlisted,
      completeOrder,
      saveAddress,
      selectAddress,
      setPaymentPreference,
      dismissNotice,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used within a StoreProvider");
  return context;
}
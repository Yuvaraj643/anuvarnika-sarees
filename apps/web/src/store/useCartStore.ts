import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ProductVariantDTO, ProductDTO, HamperDTO, HamperVariantDTO } from '@anuvarnika/shared';
import { api } from '../lib/api.js';

export interface ShippingConfig {
  giftHampersEnabled: boolean;
  shippingFeeEnabled: boolean;
  defaultShippingChargePaise: number;
  freeShippingThresholdPaise: number;
}

export interface CartItem {
  variantId: string;
  productId: string;
  itemType?: 'saree' | 'hamper';
  hamperId?: string;
  bangleSize?: string;
  giftMessage?: string;
  dispatchDays?: string;
  title: string;
  colorName: string;
  colorHex: string;
  sku: string;
  pricePaise: number;
  mrpPaise: number;
  quantity: number;
  imageUrl: string;
  availableStock: number;
}

interface CartState {
  items: CartItem[];
  isDrawerOpen: boolean;
  couponCode: string | null;
  couponDiscountPaise: number;
  shippingConfig: ShippingConfig;
  loadShippingConfig: () => Promise<void>;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: ProductDTO, variant: ProductVariantDTO, quantity?: number) => void;
  addHamperItem: (
    hamper: HamperDTO,
    variant: HamperVariantDTO,
    bangleSize?: string,
    giftMessage?: string,
    quantity?: number
  ) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  setCoupon: (code: string | null, discountPaise: number) => void;
  clearCart: () => void;
  getSubtotalPaise: () => number;
  getShippingFeePaise: () => number;
  getTotalPaise: (shippingFeePaise?: number) => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isDrawerOpen: false,
      couponCode: null,
      couponDiscountPaise: 0,
      shippingConfig: {
        giftHampersEnabled: false,
        shippingFeeEnabled: true,
        defaultShippingChargePaise: 15000,
        freeShippingThresholdPaise: 299900,
      },

      loadShippingConfig: async () => {
        try {
          const cfg = await api.getPublicSettings();
          set({
            shippingConfig: {
              giftHampersEnabled: cfg.giftHampersEnabled === true,
              shippingFeeEnabled: cfg.shippingFeeEnabled !== false,
              defaultShippingChargePaise: cfg.defaultShippingChargePaise ?? 15000,
              freeShippingThresholdPaise: cfg.freeShippingThresholdPaise ?? 299900,
            },
          });
        } catch {
          // Keep defaults if offline
        }
      },

      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),

      addItem: (product, variant, quantity = 1) => {
        const primaryImg =
          product.images.find((img) => img.variantId === variant.id) ||
          product.images.find((img) => img.isPrimary) ||
          product.images[0];

        const existing = get().items.find((i) => i.variantId === variant.id);

        if (existing) {
          const newQty = Math.min(existing.quantity + quantity, variant.availableStock);
          set({
            items: get().items.map((i) =>
              i.variantId === variant.id ? { ...i, quantity: newQty } : i
            ),
            isDrawerOpen: true,
          });
        } else {
          set({
            items: [
              ...get().items,
              {
                variantId: variant.id,
                productId: product.id,
                title: product.title,
                colorName: variant.colorName,
                colorHex: variant.colorHex,
                sku: variant.sku,
                pricePaise: variant.pricePaise,
                mrpPaise: variant.mrpPaise,
                quantity: Math.min(quantity, variant.availableStock),
                imageUrl: primaryImg?.imageUrl || '',
                availableStock: variant.availableStock,
              },
            ],
            isDrawerOpen: true,
          });
        }
      },

      addHamperItem: (hamper, variant, bangleSize, giftMessage, quantity = 1) => {
        const cartKey = `${variant.id}__${bangleSize || 'std'}`;
        const existing = get().items.find((i) => i.variantId === cartKey);
        const maxStock = Math.min(hamper.availableStock, variant.stockQty || hamper.availableStock);

        if (existing) {
          const newQty = Math.min(existing.quantity + quantity, maxStock);
          set({
            items: get().items.map((i) =>
              i.variantId === cartKey
                ? { ...i, quantity: newQty, giftMessage: giftMessage ?? i.giftMessage }
                : i
            ),
            isDrawerOpen: true,
          });
        } else {
          set({
            items: [
              ...get().items,
              {
                variantId: cartKey,
                productId: hamper.id,
                itemType: 'hamper',
                hamperId: hamper.id,
                bangleSize: bangleSize || undefined,
                giftMessage: giftMessage?.trim() || undefined,
                dispatchDays: hamper.dispatchDays,
                title: hamper.title,
                colorName: `${variant.colorName}${bangleSize ? ` • Bangle ${bangleSize}` : ''}`,
                colorHex: variant.colorHex,
                sku: variant.sku,
                pricePaise: variant.pricePaise,
                mrpPaise: hamper.mrpPaise,
                quantity: Math.min(quantity, Math.max(1, maxStock)),
                imageUrl: hamper.images?.[0]?.imageUrl || '',
                availableStock: Math.max(1, maxStock),
              },
            ],
            isDrawerOpen: true,
          });
        }
      },

      updateQuantity: (variantId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(variantId);
          return;
        }
        set({
          items: get().items.map((i) =>
            i.variantId === variantId
              ? { ...i, quantity: Math.min(quantity, i.availableStock) }
              : i
          ),
        });
      },

      removeItem: (variantId) => {
        set({
          items: get().items.filter((i) => i.variantId !== variantId),
        });
      },

      setCoupon: (code, discountPaise) => {
        set({ couponCode: code, couponDiscountPaise: discountPaise });
      },

      clearCart: () => {
        set({ items: [], couponCode: null, couponDiscountPaise: 0 });
      },

      getSubtotalPaise: () => {
        return get().items.reduce((sum, item) => sum + item.pricePaise * item.quantity, 0);
      },

      getShippingFeePaise: () => {
        const subtotal = get().getSubtotalPaise();
        const cfg = get().shippingConfig;
        if (!cfg.shippingFeeEnabled || subtotal === 0) return 0;
        if (subtotal >= cfg.freeShippingThresholdPaise) return 0;
        return cfg.defaultShippingChargePaise;
      },

      getTotalPaise: (shippingFeePaise = 0) => {
        const subtotal = get().getSubtotalPaise();
        const discount = get().couponDiscountPaise;
        return Math.max(0, subtotal - discount + shippingFeePaise);
      },
    }),
    {
      name: 'anuvarnika_cart_v1',
      partialize: (state) => ({
        items: state.items,
        couponCode: state.couponCode,
        couponDiscountPaise: state.couponDiscountPaise,
      }),
    }
  )
);

import React, { Suspense } from 'react';
import { HomeView } from './views/HomeView.js';
import { ShopView } from './views/ShopView.js';
import { ProductDetailView } from './views/ProductDetailView.js';
import { CheckoutView } from './views/CheckoutView.js';
import { OrderTrackingView } from './views/OrderTrackingView.js';
import { MyOrdersView } from './views/MyOrdersView.js';
import { WishlistView } from './views/WishlistView.js';
import { AboutUsView } from './views/AboutUsView.js';
import { ContactUsView } from './views/ContactUsView.js';
import { HampersView } from './views/HampersView.js';
import { HamperDetailView } from './views/HamperDetailView.js';
import { CustomizeHamperView } from './views/CustomizeHamperView.js';
import { useCartStore } from './store/useCartStore.js';
import { ProductDTO, CategoryDTO, FilterGroupDTO, HamperDTO, HamperCollection } from '@anuvarnika/shared';

const AdminDashboardView = React.lazy(() => import('./views/AdminDashboardView.js').then((module) => ({ default: module.AdminDashboardView })));

export type AppView = 'home' | 'shop' | 'product-detail' | 'hampers' | 'hamper-detail' | 'hamper-customize' | 'checkout' | 'tracking' | 'orders' | 'wishlist' | 'about' | 'contact' | 'admin' | 'admin-login';
export interface RoutePayload { category?: string; search?: string; newArrivals?: boolean; collection?: HamperCollection | 'all'; hamperId?: string; layoutMode?: 'grid' | 'row'; orderNumber?: string; deepLinkOrderId?: string; deepLinkAction?: string; redirect?: string }
export interface RoutesProps {
  currentView: AppView; payload: RoutePayload; product: ProductDTO | null; hamper: HamperDTO | null; products: ProductDTO[];
  categories: CategoryDTO[]; filterGroups: FilterGroupDTO[]; visitorCount: number | null;
  userRole?: string; isAuthLoading: boolean; navigate: (view: string, payload?: any) => void;
  selectProduct: (product: ProductDTO) => void; selectHamper: (hamper: HamperDTO) => void; login: (callback: () => void) => void; reloadCatalog: () => void;
}

/** Central view map for the History API router. URL parsing and URL generation live beside App state. */
export const Routes: React.FC<RoutesProps> = ({ currentView, payload, product, hamper, products, categories, filterGroups, visitorCount, userRole, isAuthLoading, navigate, selectProduct, selectHamper, login, reloadCatalog }) => {
  const giftHampersEnabled = useCartStore((s) => s.shippingConfig.giftHampersEnabled);
  const hampersUnavailableFallback = (
    <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
      <h2 className="font-serif text-3xl font-semibold text-primary">Gift Hampers Coming Soon</h2>
      <p className="text-sm text-ink-muted">Our curated Gift Hampers collection is currently being prepared. Explore our handcrafted sarees in the meantime!</p>
      <button onClick={() => navigate('shop')} className="bg-primary text-canvas px-6 py-2.5 rounded-full text-xs font-semibold hover:bg-primary-hover shadow">Explore Sarees</button>
    </div>
  );

  switch (currentView) {
    case 'home': return <HomeView categories={categories} products={products} visitorCount={visitorCount} onSelectProduct={selectProduct} onNavigate={navigate} />;
    case 'shop': return <ShopView products={products} categories={categories} filterGroups={filterGroups} initialCategory={payload.category} initialSearch={payload.search} initialLayoutMode={payload.layoutMode || 'grid'} onSelectProduct={selectProduct} />;
    case 'product-detail': return product ? <ProductDetailView product={product} onBack={() => navigate('shop')} onProceedToCheckout={() => navigate('checkout')} /> : <div className="max-w-7xl mx-auto px-4 py-20 text-center text-ink-muted" role="status">Loading saree details…</div>;
    case 'hampers': return giftHampersEnabled ? <HampersView initialCollection={payload.collection || 'all'} onSelectHamper={selectHamper} onNavigateCollection={(col) => navigate('hampers', { collection: col })} onCustomize={() => navigate('hamper-customize')} /> : hampersUnavailableFallback;
    case 'hamper-detail': return giftHampersEnabled ? (hamper ? <HamperDetailView hamper={hamper} onBack={() => navigate('hampers')} onProceedToCheckout={() => navigate('checkout')} /> : <div className="max-w-7xl mx-auto px-4 py-20 text-center text-ink-muted" role="status">Loading gift hamper details…</div>) : hampersUnavailableFallback;
    case 'hamper-customize': return giftHampersEnabled ? <CustomizeHamperView onBack={() => navigate('hampers')} /> : hampersUnavailableFallback;
    case 'checkout': return <CheckoutView onOrderCompleted={(orderNumber) => navigate('tracking', { orderNumber })} onBackToShop={() => navigate('shop')} />;
    case 'tracking': return <OrderTrackingView orderNumber={payload.orderNumber || ''} onBack={() => navigate('orders')} />;
    case 'orders': return <MyOrdersView onTrackOrder={(orderNumber) => navigate('tracking', { orderNumber })} onExplore={() => navigate('shop')} />;
    case 'wishlist': return <WishlistView products={products} onSelectProduct={selectProduct} onExplore={() => navigate('shop')} />;
    case 'about': return <AboutUsView onExplore={() => navigate('shop')} onContact={() => navigate('contact')} />;
    case 'contact': return <ContactUsView />;
    case 'admin-login': return userRole === 'admin' ? <div className="max-w-md mx-auto px-4 py-20 text-center text-xs text-ink-muted">Redirecting to order verification…</div> : <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4"><h2 className="font-serif text-2xl font-semibold text-primary">Owner Sign In Required</h2><p className="text-xs text-ink-muted">Sign in with your authorized store owner email (<code className="font-bold">anuvarnika.sarees@gmail.com</code>) to open and verify this order.</p><button onClick={() => login(() => { const target = payload.redirect || '/admin'; window.history.replaceState({}, '', target); window.dispatchEvent(new PopStateEvent('popstate')); })} className="bg-primary text-canvas px-6 py-2.5 rounded-lg text-xs font-semibold hover:bg-primary-hover shadow">Sign In with Owner OTP</button></div>;
    case 'admin': return isAuthLoading ? <div className="max-w-md mx-auto px-4 py-20 text-center space-y-3"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" /><p className="text-xs text-ink-muted">Restoring your session…</p></div> : userRole === 'admin' ? <Suspense fallback={<div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-ink-muted" role="status">Loading admin dashboard…</div>}><AdminDashboardView onSelectProduct={selectProduct} onCatalogChanged={reloadCatalog} deepLinkOrderId={payload.deepLinkOrderId} deepLinkAction={payload.deepLinkAction} /></Suspense> : <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4"><h2 className="font-serif text-2xl font-semibold text-primary">Admin Sign In Required</h2><button onClick={() => login(() => navigate('admin', payload))} className="bg-primary text-canvas px-6 py-2.5 rounded-lg text-xs font-semibold hover:bg-primary-hover shadow">Sign In with Admin OTP</button></div>;
    default: return null;
  }
};

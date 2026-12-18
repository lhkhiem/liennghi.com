'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ShoppingCart, Search, Menu, X, Phone, Mail, Clock,
  ChevronDown, ArrowRightLeft, Tag, Headphones, LayoutGrid, ArrowRight
} from 'lucide-react';
import { Navigation } from './Navigation';
import { MobileMenu } from './MobileMenu';
import { useCart } from '@/context/CartContext';
import { CartDrawer } from './CartDrawer';
import { useCompare } from '@/context/CompareContext';
import { slugify, productSlug } from '@/lib/utils';
import { useSettings } from '@/context/SettingsContext';
import { CategoryIcon } from './CategoryIcon';
import { BRAND } from '@/lib/brand';

// ──────────────────────────────────────────
// Inline SearchBar (full-width, with category select)
// ──────────────────────────────────────────
function InlineSearchBar({ categories = [] }: { categories?: any[] }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [isFocused, setIsFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [catOpen, setCatOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const catList = ['Tất cả', ...categories.map(c => c.name)];

  const handleSearchSubmit = () => {
    if (query.trim()) {
      setIsFocused(false);
      router.push(`/tim-kiem?q=${encodeURIComponent(query.trim())}`);
    }
  };

  useEffect(() => {
    if (query.trim() === '') { setResults([]); return; }

    const fetchResults = async () => {
      try {
        const res = await fetch(`/api/products?search=${encodeURIComponent(query)}${selectedCategory !== 'Tất cả' ? `&categoryName=${encodeURIComponent(selectedCategory)}` : ''}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.slice(0, 6));
        }
      } catch (err) { }
    }

    // Simple debounce
    const timeout = setTimeout(fetchResults, 300);
    return () => clearTimeout(timeout);
  }, [query, selectedCategory]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsFocused(false); setCatOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative w-full md:flex-1 md:max-w-2xl">
      <div className={`flex items-stretch border rounded-lg overflow-hidden transition-all duration-200 bg-white ${isFocused ? 'ring-2 ring-primary/40 border-primary' : 'border-gray-300'}`}>
        {/* Category selector */}
        <div className="relative hidden sm:block">
          <button
            onClick={() => setCatOpen(!catOpen)}
            className="flex items-center gap-1 px-3 py-2.5 bg-gray-50 border-r border-gray-300 text-sm text-gray-700 hover:bg-gray-100 transition-colors whitespace-nowrap"
          >
            <span className="hidden sm:inline max-w-[90px] truncate">{selectedCategory}</span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          </button>
          {catOpen && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-xl z-[100] py-1">
              {catList.map(cat => (
                <button
                  key={cat}
                  onClick={() => { setSelectedCategory(cat); setCatOpen(false); }}
                  className={`w-full text-left px-4 py-2 text-sm transition-colors ${selectedCategory === cat ? 'text-primary font-semibold bg-primary/5' : 'text-gray-700 hover:bg-gray-50'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Input */}
        <input
          type="text"
          placeholder="Tìm sản phẩm, giải pháp..."
          className="flex-1 px-3 py-2.5 text-sm outline-none text-gray-800 placeholder-gray-400 min-w-0"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              handleSearchSubmit();
            }
          }}
        />
        {query && (
          <button onClick={() => setQuery('')} className="px-2 text-gray-400 hover:text-gray-600">
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={handleSearchSubmit}
          className="px-3 sm:px-4 bg-primary hover:bg-primary/90 text-white transition-colors flex items-center gap-1.5 text-sm font-medium"
        >
          <Search className="w-4 h-4" />
          <span className="hidden sm:inline">Tìm</span>
        </button>
      </div>

      {/* Dropdown */}
      {isFocused && query.trim() !== '' && (
        <div className="absolute top-full mt-1.5 left-0 right-0 bg-white rounded-xl border border-gray-200 shadow-2xl z-[100] overflow-hidden">
          {results.length > 0 ? (
            <>
              <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Gợi ý sản phẩm
              </div>
              {results.map(p => (
                <Link
                  key={p.id}
                  href={`/san-pham/${p.slug || productSlug(p.name, p.id)}`}
                  onClick={() => setIsFocused(false)}
                  className="flex items-center gap-3 px-4 py-2.5 hover:bg-primary/5 transition-colors group"
                >
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                    <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate group-hover:text-primary">{p.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-primary font-bold">
                        {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p.price)}
                      </span>
                      {p.originalPrice && (
                        <span className="text-xs text-gray-400 line-through">
                          {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p.originalPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
              <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50 text-center">
                <Link
                  href={`/tim-kiem?q=${encodeURIComponent(query)}`}
                  onClick={() => setIsFocused(false)}
                  className="text-xs text-primary font-semibold hover:underline"
                >
                  Xem tất cả kết quả cho &ldquo;{query}&rdquo; →
                </Link>
              </div>
            </>
          ) : (
            <div className="px-4 py-8 text-center text-sm text-gray-500">
              Không tìm thấy sản phẩm phù hợp
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────
// Compact Category Dropdown (kiểu CellphoneS, xuất hiện dưới nút)
// ──────────────────────────────────────────
function CompactCategoryMenu({ categories = [] }: { categories?: any[] }) {
  const [open, setOpen] = useState(false);
  const [activeSide, setActiveSide] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  // Click outside để đóng
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveSide(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => { setOpen(!open); setActiveSide(null); }}
        className="flex items-center gap-2 px-3 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg text-sm font-bold uppercase tracking-wide transition-colors whitespace-nowrap"
      >
        <LayoutGrid className="w-4 h-4" />
        <span className="hidden lg:inline">Danh Mục</span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-2 z-[999] flex pointer-events-auto" onMouseLeave={() => setActiveSide(null)}>
          {/* Main category list */}
          <div className="w-[240px] bg-white border border-gray-200 shadow-xl rounded-lg overflow-hidden flex flex-col max-h-[80vh]">
            <div className="overflow-y-auto py-2">
              {categories.length > 0 ? (
                categories.map((cat: any, idx: number) => (
                  <div
                    key={cat.id ?? cat.slug ?? cat.name}
                    className="relative"
                    onMouseEnter={() => setActiveSide(idx)}
                  >
                    <Link
                      href={`/danh-muc/${cat.slug ?? encodeURIComponent(cat.name)}`}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-3 px-4 py-2 text-[13px] font-medium transition-all ${activeSide === idx
                          ? 'bg-gray-50 text-primary'
                          : 'text-gray-700 hover:bg-gray-50 hover:text-primary'
                        }`}
                    >
                      <CategoryIcon
                        icon={cat.icon}
                        name={cat.name}
                        color={cat.color}
                        className="w-5 h-5 text-primary shrink-0"
                        fallbackSize="sm"
                      />
                      <span className="flex-1 truncate">{cat.name}</span>
                      {cat.children && cat.children.length > 0 && (
                        <ChevronDown className="w-3.5 h-3.5 -rotate-90 text-gray-400 shrink-0" />
                      )}
                    </Link>
                  </div>
                ))
              ) : (
                <Link
                  href="/san-pham"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-primary transition-all"
                >
                  <CategoryIcon name="Tất cả" className="w-5 h-5 text-primary shrink-0" fallbackSize="sm" />
                  Tất cả sản phẩm
                </Link>
              )}
            </div>
          </div>

          {/* Flyout submenu */}
          {activeSide !== null && categories[activeSide]?.children?.length > 0 && (
            (() => {
              const subCount = categories[activeSide].children.length;
              const flyoutWidth = subCount > 14 ? 'w-[660px]' : subCount > 5 ? 'w-[480px]' : 'w-[280px]';
              const gridCols = subCount > 14 ? 'grid-cols-3' : subCount > 5 ? 'grid-cols-2' : 'grid-cols-1';

              return (
                <div className={`ml-1 ${flyoutWidth} max-w-[calc(100vw-280px)] bg-white border border-gray-200 shadow-xl rounded-lg p-4 max-h-[80vh] overflow-y-auto`}>
                  <div className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-3 flex items-center gap-2 pb-2 border-b border-gray-100">
                    <CategoryIcon
                      icon={categories[activeSide].icon}
                      name={categories[activeSide].name}
                      color={categories[activeSide].color}
                      className="w-5 h-5 text-primary shrink-0"
                      fallbackSize="sm"
                    />
                    <span className="truncate">{categories[activeSide].name}</span>
                  </div>
                  <div className={`grid ${gridCols} gap-1`}>
                    {categories[activeSide].children.map((sub: any) => (
                      <Link
                        key={sub.slug ?? sub.name}
                        href={`/danh-muc/${sub.slug ?? encodeURIComponent(sub.name)}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-2 py-1.5 px-2 text-[13px] text-gray-600 hover:text-primary hover:bg-primary/5 rounded-md transition-colors group truncate"
                      >
                        <span className="w-1 h-1 rounded-full bg-gray-300 group-hover:bg-primary transition-colors shrink-0" />
                        <span className="truncate">{sub.name}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}
    </div>
  );
}


// ──────────────────────────────────────────
// Main Header
// ──────────────────────────────────────────
export function Header({ categories: initialCategories = [] }: { categories?: any[] }) {
  const [categories, setCategories] = useState<any[]>(initialCategories);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { cartCount, setIsOpen } = useCart();
  const { items: compareItems } = useCompare();
  const { getSetting } = useSettings();

  const hotline = getSetting('contact_phone', '0987.654.321');
  const email = getSetting('contact_email', 'support@mayvanphongxanh.com');
  const workTime = getSetting('work_time', '08:00 – 17:30 (Thứ 2 – Thứ 7)');
  const siteLogo = getSetting('site_logo', BRAND.logoPath);

  // Fetch categories nếu chưa có
  useEffect(() => {
    if (initialCategories && initialCategories.length > 0) {
      setCategories(initialCategories);
      return;
    }

    let isMounted = true;
    fetch('/api/categories')
      .then(res => res.json())
      .then(data => {
        if (isMounted && Array.isArray(data)) {
          setCategories(data);
        }
      })
      .catch(err => console.error('Lỗi fetch categories trong Header:', err));

    return () => {
      isMounted = false;
    };
  }, [initialCategories.length]);

  // Theo dõi scroll
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(prev => {
        if (window.scrollY > 200) return true;
        if (window.scrollY < 50) return false;
        return prev;
      });
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full shadow-md">
      {/* ── Tier 1: Topbar ── */}
      <div
        className={`bg-brand-navy text-white text-xs overflow-hidden transition-all duration-300 ease-in-out ${isScrolled ? 'max-h-0 py-0 opacity-0' : 'max-h-10 py-1.5 opacity-100'
          }`}
      >
        <div className="mx-auto max-w-7xl px-4 flex justify-between items-center">
          <div className="hidden sm:flex items-center gap-5">
            <a href={`mailto:${email}`} className="flex items-center gap-1.5 hover:text-brand-cyan transition-colors">
              <Mail className="w-3 h-3" />
              <span>{email}</span>
            </a>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3 h-3" />
              <span>{workTime}</span>
            </div>
          </div>
          <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
            <a href={`tel:${hotline.replace(/[\.\s]/g, '')}`} className="flex items-center gap-1.5 hover:text-brand-yellow transition-colors">
              <Phone className="w-3 h-3" />
              <span className="font-semibold">{hotline}</span>
            </a>
            <Link href="/lien-he" className="flex items-center gap-1.5 hover:text-brand-cyan transition-colors">
              <Headphones className="w-3 h-3" />
              <span>Hỗ trợ kỹ thuật</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── Tier 2: Main Header ── */}
      <div className="bg-white border-b border-gray-200">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3 md:py-0 md:h-[88px]">
            {/* Logo */}
            <Link href="/" className="shrink-0 flex items-center overflow-hidden w-36 md:w-52 h-[45px]" style={{ maxWidth: '208px', maxHeight: '45px', display: 'inline-flex' }}>
              <div className="relative w-full h-full mix-blend-multiply" style={{ width: '100%', height: '100%', position: 'relative' }}>
                <Image
                  src={siteLogo}
                  alt="Liên nghi"
                  fill
                  sizes="(max-width: 768px) 144px, 208px"
                  className="object-contain object-left"
                  style={{ objectFit: 'contain', objectPosition: 'left', maxWidth: '100%', maxHeight: '100%' }}
                  priority
                />
              </div>
            </Link>

            {/* Compact Category Menu - chỉ hiện khi đã scroll */}
            <div
              className={`hidden md:flex items-center shrink-0 transition-all duration-300 ease-in-out ${isScrolled
                ? 'opacity-100 w-auto pointer-events-auto'
                : 'opacity-0 w-0 overflow-hidden pointer-events-none'
                }`}
            >
              <CompactCategoryMenu categories={categories} />
            </div>

            {/* Mobile Icons */}
            <div className="flex items-center gap-1 md:hidden">
              <button
                type="button"
                onClick={() => setIsSearchOpen(!isSearchOpen)}
                className={`p-2 rounded-lg transition-colors ${isSearchOpen ? 'bg-primary/10 text-primary' : 'hover:bg-gray-100 text-gray-700'
                  }`}
                aria-label="Tìm kiếm"
              >
                <Search className="w-6 h-6" />
              </button>
              <button onClick={() => setIsOpen(true)} className="relative p-2 rounded-lg hover:bg-gray-100">
                <ShoppingCart className="w-6 h-6 text-gray-700" />
                {cartCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                    {cartCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="flex items-center justify-center p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>

            {/* Search bar */}
            <div className={`w-full md:w-auto md:flex-1 md:min-w-0 order-3 md:order-none ${isSearchOpen ? 'block' : 'hidden md:block'}`}>
              <InlineSearchBar categories={categories} />
            </div>

            {/* Right actions (Desktop only) */}
            <div className="hidden md:flex items-center gap-1 shrink-0">
              {/* Quote */}
              <Link
                href="/lien-he"
                className="hidden lg:flex flex-col items-center px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors text-center group"
              >
                <Tag className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
                <span className="text-xs font-semibold text-gray-700 mt-1 whitespace-nowrap">Báo giá nhanh</span>
              </Link>

              {/* Hotline widget */}
              <a
                href={`tel:${hotline.replace(/[\.\s]/g, '')}`}
                className="flex flex-col items-center px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors group"
              >
                <Phone className="w-5 h-5 text-primary group-hover:scale-110 transition-transform" />
                <span className="text-xs font-bold text-gray-900 mt-1 whitespace-nowrap">{hotline}</span>
              </a>

              {/* Compare */}
              <Link
                href="/so-sanh"
                className="relative flex flex-col items-center px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors group"
              >
                <ArrowRightLeft className="w-5 h-5 text-gray-600 group-hover:text-primary group-hover:scale-110 transition-all" />
                <span className="text-xs text-gray-700 mt-1 whitespace-nowrap">So sánh</span>
                {compareItems.length > 0 && (
                  <span className="absolute top-0.5 right-1.5 w-4 h-4 bg-primary text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                    {compareItems.length}
                  </span>
                )}
              </Link>

              {/* Cart */}
              <button
                onClick={() => setIsOpen(true)}
                className="relative flex flex-col items-center px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors group"
              >
                <ShoppingCart className="w-5 h-5 text-gray-600 group-hover:text-primary group-hover:scale-110 transition-all" />
                <span className="text-xs text-gray-700 mt-1 whitespace-nowrap">Giỏ hàng</span>
                {cartCount > 0 && (
                  <span className="absolute top-0.5 right-1.5 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Tier 3: Navbar ── */}
      <div
        className={`hidden lg:block bg-primary border-b-2 border-brand-gold transition-all duration-300 ease-in-out ${isScrolled ? 'max-h-0 opacity-0 overflow-hidden' : 'max-h-16 opacity-100 overflow-visible'
          }`}
      >
        <div className="mx-auto max-w-7xl px-4">
          <Navigation categories={categories} />
        </div>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <MobileMenu categories={categories} onClose={() => setIsMenuOpen(false)} />
      )}

      <CartDrawer />
    </header>
  );
}

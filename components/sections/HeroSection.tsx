'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { slugify, cleanUrl } from '@/lib/utils';
import { CategoryIcon } from '@/components/common/CategoryIcon';

// ─────────────────────────────────────────────────
// Trust bar items
// ─────────────────────────────────────────────────
const trustItems = [
  { icon: '✅', label: 'Chính hãng 100%' },
  { icon: '💰', label: 'Giá tốt doanh nghiệp' },
  { icon: '🚚', label: 'Giao hàng toàn quốc' },
  { icon: '🛠️', label: 'Hỗ trợ kỹ thuật' },
  { icon: '🧾', label: 'Xuất VAT đầy đủ' },
];

// ─────────────────────────────────────────────────
// Sidebar Category Item
// ─────────────────────────────────────────────────

export function HeroSection({ categories = [], sliders = [], banners = [] }: { categories?: any[], sliders?: any[], banners?: any[] }) {
  const [current, setCurrent] = useState(0);
  const [activeSide, setActiveSide] = useState<number | null>(null);

  const allCats = categories && categories.length > 0 ? categories : [
    { icon: '📦', name: 'Mặc định', slug: 'mac-dinh', children: [] }
  ];
  const MAX_CATS = 10;
  const visibleCats = allCats.slice(0, MAX_CATS);
  const hasMoreCats = allCats.length > MAX_CATS;

  useEffect(() => {
    if (sliders.length === 0) return;
    const t = setInterval(() => setCurrent(p => (p + 1) % sliders.length), 5000);
    return () => clearInterval(t);
  }, []);

  const hasBanners = banners && banners.length > 0;

  return (
    <div className="bg-background">
      {/* ── Main hero grid ── */}
      <div className="mx-auto max-w-7xl px-4 pt-3 pb-2">
        <div className="flex gap-2.5">

          {/* ── Left sidebar: Categories ── */}
          <div className="hidden lg:flex flex-col w-[220px] shrink-0 bg-white rounded-lg border border-gray-200 relative" onMouseLeave={() => setActiveSide(null)}>
            {/* Category list */}
            <div>
              {visibleCats.map((cat, idx, arr) => (
                <div
                  key={cat.slug}
                  className="relative group/cat"
                  onMouseEnter={() => setActiveSide(idx)}
                >
                  <Link
                    href={`/danh-muc/${cat.slug}`}
                    className={`flex items-center gap-2.5 px-3 py-2.5 text-sm transition-colors border-l-[3px] ${
                      activeSide === idx
                        ? 'bg-primary/5 border-primary text-primary font-semibold'
                        : 'border-transparent text-gray-700 hover:bg-gray-50 hover:text-primary'
                    } ${idx !== arr.length - 1 ? 'border-b border-gray-100' : ''}`}
                  >
                    <CategoryIcon
                      icon={cat.icon}
                      name={cat.name}
                      color={cat.color}
                      className="w-5 h-5 text-primary shrink-0"
                      fallbackSize="sm"
                    />
                    <span className="flex-1 truncate">{cat.name}</span>
                    <ChevronRight className={`w-3.5 h-3.5 text-gray-400 transition-transform ${activeSide === idx ? 'translate-x-0.5' : ''}`} />
                  </Link>
                </div>
              ))}
            </div>

            {/* Xem thêm – pinned to bottom when categories exceed MAX */}
            {hasMoreCats && (
              <Link
                href="/danh-muc"
                className="mt-auto flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-primary border-t border-gray-100 hover:bg-primary/5 transition-colors"
              >
                Xem tất cả danh mục <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            )}

            {/* Sub-Categories Mega Menu Flyout */}
            {activeSide !== null && categories && categories[activeSide] && (
              (() => {
                const activeCat = categories[activeSide];
                const subCats = activeCat.children || [];
                const subCount = subCats.length;
                const hasPromo = activeCat.hasPromo;

                let gridColsClass = 'grid-cols-1';
                let flyoutWidthClass = 'w-[280px]';

                if (subCount <= 5) {
                  gridColsClass = 'grid-cols-1';
                  flyoutWidthClass = hasPromo ? 'w-[480px]' : 'w-[280px]';
                } else if (subCount <= 14) {
                  gridColsClass = 'grid-cols-2';
                  flyoutWidthClass = hasPromo ? 'w-[680px]' : 'w-[480px]';
                } else {
                  gridColsClass = 'grid-cols-3';
                  flyoutWidthClass = hasPromo ? 'w-[860px]' : 'w-[660px]';
                }

                return (
                  <div className={`absolute top-0 left-full ml-1 ${flyoutWidthClass} max-w-[calc(100vw-260px)] bg-white border border-gray-200 shadow-2xl rounded-lg z-40 p-5 pointer-events-auto flex transition-all duration-200`}>
                    {/* Left: subcategories */}
                    <div className={`flex-1 min-w-0 ${hasPromo ? 'pr-5 border-r border-gray-100' : ''}`}>
                      <div className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <CategoryIcon
                          icon={activeCat.icon}
                          name={activeCat.name}
                          color={activeCat.color}
                          className="w-5 h-5 text-primary shrink-0"
                          fallbackSize="sm"
                        />
                        <span className="truncate">{activeCat.name}</span>
                      </div>
                      <div className={`grid ${gridColsClass} gap-y-3 gap-x-5`}>
                        {subCount > 0 ? (
                          subCats.map((sub: any) => (
                            <Link
                              key={sub.slug ?? sub.name}
                              href={`/danh-muc/${sub.slug ?? encodeURIComponent(sub.name)}`}
                              className="text-[14px] text-gray-600 hover:text-primary transition-colors flex items-center gap-2 group/link truncate"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-gray-300 group-hover/link:bg-primary transition-colors shrink-0" />
                              <span className="truncate">{sub.name}</span>
                            </Link>
                          ))
                        ) : (
                          <span className="text-[13px] text-gray-500 italic">Đang cập nhật danh mục con...</span>
                        )}
                      </div>
                      <div className="mt-5">
                        <Link href={`/danh-muc/${activeCat.slug ?? ''}`} className="inline-flex items-center gap-1.5 text-[13px] text-white bg-primary font-semibold px-4 py-2 rounded-md hover:bg-primary/90 transition-colors shadow-sm hover:shadow-md">
                          Xem tất cả <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>

                    {/* Right: promo block */}
                    {hasPromo && (
                      <div className="w-[210px] pl-5 flex flex-col shrink-0">
                        <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl p-4 flex-1 flex flex-col relative overflow-hidden group/promo border border-primary/20 hover:border-primary/40 transition-colors shadow-sm">
                          {activeCat.promoImageUrl ? (
                            <div className="mb-3 -mx-1 -mt-1 rounded-lg overflow-hidden shrink-0">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img 
                                src={activeCat.promoImageUrl} 
                                alt={activeCat.promoTitle || ''}
                                className="w-full h-24 object-cover group-hover/promo:scale-105 transition-transform duration-500 bg-white"
                              />
                            </div>
                          ) : (
                            <div className="absolute -top-6 -right-6 p-2 opacity-10 group-hover/promo:scale-110 group-hover/promo:rotate-12 transition-all duration-700 pointer-events-none">
                              <CategoryIcon
                                icon={activeCat.icon}
                                name={activeCat.name}
                                color={activeCat.color}
                                className="w-32 h-32 text-primary"
                                fallbackSize="xl"
                              />
                            </div>
                          )}
                          <div className="relative z-10 flex-1 flex flex-col justify-end">
                            <span 
                              className="inline-block text-[11px] font-bold text-white px-2 py-0.5 rounded w-fit mb-2 uppercase tracking-wide shadow-sm"
                              style={{ backgroundColor: activeCat.promoBadgeColor || '#ef4444' }}
                            >
                              {activeCat.promoBadgeText || 'Ưu đãi đặc biệt'}
                            </span>
                            <h4 className="text-[14px] font-bold text-gray-900 mt-1 leading-snug">
                              {activeCat.promoTitle || `Sắm ${activeCat.name.toLowerCase()}`}
                            </h4>
                            <p className="text-[12px] text-gray-600 mt-1.5 mb-3 leading-relaxed line-clamp-2">
                              {activeCat.promoDescription || 'Đang cập nhật ưu đãi...'}
                            </p>
                            <Link href={activeCat.promoTargetUrl || `/danh-muc/${activeCat.slug}`} className="text-[13px] font-bold text-primary hover:text-primary/80 flex items-center gap-1 group-hover/promo:gap-2 transition-all">
                              Xem chi tiết <ArrowRight className="w-4 h-4" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </div>

          {/* ── Center: Carousel ── */}
          <div className="w-full lg:flex-1 min-w-0 flex flex-col gap-2">
            {/* Carousel */}
            <div className={`relative rounded-lg overflow-hidden bg-gray-900 group transition-all duration-300 ${hasBanners ? 'h-48 sm:h-80 lg:h-[380px] shrink-0' : 'h-48 sm:h-80 lg:h-full flex-1 min-h-[380px]'}`}>
              {sliders.length === 0 ? (
                <div className="absolute inset-0 flex items-center justify-center text-gray-400 bg-gray-800 text-xs sm:text-base">
                  Chưa có Slider nào
                </div>
              ) : sliders.map((slide, i) => (
                <div
                  key={slide.id}
                  className={`absolute inset-0 transition-opacity duration-700 ${i === current ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
                >
                  <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: `url(${slide.image})` }}
                  />
                  <div className="absolute inset-0 bg-brand-navy/15 mix-blend-multiply pointer-events-none" />

                  {/* Localized gradient strictly behind text area */}
                  {(slide.title || slide.description || slide.badge || slide.btnPrimaryLabel || slide.btnSecondaryLabel) && (
                    <div className="absolute inset-y-0 left-0 w-full sm:w-1/2 md:w-5/12 lg:w-[42%] bg-gradient-to-r from-black/80 via-black/50 to-transparent pointer-events-none" />
                  )}

                  <div className="relative h-full flex flex-col justify-center px-3.5 sm:px-8 max-w-[85%] sm:max-w-[45%] md:max-w-[38%] lg:max-w-[35%]">
                    {slide.badge && (
                      <span className="inline-block text-[10px] sm:text-xs font-semibold text-brand-gold bg-brand-gold/15 border border-brand-gold/30 rounded-full px-2 py-0.5 sm:px-3 sm:py-1 mb-1 sm:mb-3 w-fit backdrop-blur-sm shadow-sm">
                        {slide.badge}
                      </span>
                    )}
                    {slide.title && (
                      <h1 className="text-sm sm:text-2xl md:text-3xl font-bold text-white leading-tight mb-1 sm:mb-3 line-clamp-2 [text-shadow:_0_2px_8px_rgba(0,0,0,0.85)]">
                        {slide.title.split('\n').map((line: string, j: number) => (
                          <span key={j}>{line}{j === 0 && <br className="hidden sm:inline" />}</span>
                        ))}
                      </h1>
                    )}
                    {slide.description && (
                      <p className="text-white/90 text-[11px] sm:text-sm mb-2 sm:mb-5 line-clamp-1 sm:line-clamp-2 [text-shadow:_0_1px_4px_rgba(0,0,0,0.8)]">{slide.description}</p>
                    )}
                    <div className="flex gap-1.5 sm:gap-2 flex-wrap">
                      {slide.btnPrimaryLabel && (
                        <Link
                          href={slide.btnPrimaryUrl || '#'}
                          className="px-2.5 py-1 sm:px-5 sm:py-2 bg-primary text-white rounded-md sm:rounded-lg text-[11px] sm:text-sm font-semibold hover:bg-primary/90 transition-colors shadow-md"
                        >
                          {slide.btnPrimaryLabel}
                        </Link>
                      )}
                      {slide.btnSecondaryLabel && (
                        <Link
                          href={slide.btnSecondaryUrl || '#'}
                          className="px-2.5 py-1 sm:px-5 sm:py-2 border border-white/70 text-white rounded-md sm:rounded-lg text-[11px] sm:text-sm font-semibold hover:bg-white hover:text-primary transition-colors backdrop-blur-sm shadow-sm"
                        >
                          {slide.btnSecondaryLabel}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {/* Arrows */}
              {sliders.length > 1 && (
                <>
                  <button
                    onClick={() => setCurrent(p => (p - 1 + sliders.length) % sliders.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/30 text-white hover:bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all backdrop-blur-sm"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setCurrent(p => (p + 1) % sliders.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/30 text-white hover:bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all backdrop-blur-sm"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}

              {/* Dots */}
              {sliders.length > 1 && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
                  {sliders.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrent(i)}
                      className={`rounded-full transition-all duration-300 ${i === current ? 'w-6 h-2 bg-white' : 'w-2 h-2 bg-white/50 hover:bg-white/80'}`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Bottom 3 tiles */}
            {hasBanners && (
              <div className="flex overflow-x-auto sm:overflow-hidden sm:grid sm:grid-cols-3 gap-2 flex-1 min-h-[110px] pb-1 sm:pb-0 scrollbar-hide snap-x">
                {banners.map((tile, idx) => {
                  const isImage = tile.icon?.startsWith('http') || tile.icon?.startsWith('/');
                  return (
                    <Link
                      key={tile.id || idx}
                      href={tile.url || '#'}
                      className={`relative shrink-0 w-[150px] sm:w-auto h-full rounded-lg overflow-hidden p-3 flex flex-col justify-between hover:opacity-90 hover:scale-[1.02] transition-all duration-200 group snap-start`}
                      style={{
                        backgroundImage: tile.image ? `url(${tile.image})` : 'none',
                        backgroundColor: tile.image ? 'transparent' : '#374151',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                      }}
                    >
                      {/* Dark overlay for readability if using image */}
                      {tile.image && <div className="absolute inset-0 bg-black/40 z-0"></div>}
                      <div className="relative z-10">
                        {isImage ? (
                          <div className="w-6 h-6 mb-1">
                            <img src={tile.icon} alt={tile.title} className="w-full h-full object-contain" />
                          </div>
                        ) : (
                          <div className="text-xl mb-0.5">{tile.icon}</div>
                        )}
                        <p className="text-white font-bold text-xs leading-tight">{tile.title}</p>
                        {tile.subTitle && (
                          <p className="text-white/70 text-[10px] mt-0.5 line-clamp-1">{tile.subTitle}</p>
                        )}
                      </div>
                      <div className="relative z-10 flex items-center gap-1 text-white/80 text-[10px] font-medium mt-2">
                        <span>Xem ngay</span>
                        <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>


        </div>
      </div>

      {/* ── Trust bar ── */}
      <div className="bg-white border-t border-b border-gray-200 mt-2">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex items-center justify-around py-2.5">
            {trustItems.map((item, i) => (
              <div key={i} className="flex items-center gap-2 text-sm font-semibold text-gray-700 px-2">
                <span className="text-base">{item.icon}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, EmptyState, SearchBar, Tabs } from '@/components/ui/primitives';
import { formatNumber, formatVnd } from '@/lib/utils';
import { Flame, ShoppingCart, Sparkles, Star, Tag } from 'lucide-react';

export interface ShopProduct {
  id: string;
  slug: string;
  title: string;
  summary: string;
  productType: string;
  categoryName: string;
  priceVnd: number;
  salePriceVnd: number | null;
  creditGrant: number;
  soldCount: number;
  ratingAvg: number;
  isFlashSale: boolean;
}

export function ShopClient({
  products,
  isLoggedIn,
  cartCount,
}: {
  products: ShopProduct[];
  isLoggedIn: boolean;
  cartCount: number;
}) {
  const router = useRouter();
  const { toast } = useApp();
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [addingId, setAddingId] = useState<string | null>(null);
  const [liveCartCount, setLiveCartCount] = useState(cartCount);

  const filtered = products.filter((p) => {
    const matchType = filter === 'ALL' || p.productType === filter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.summary.toLowerCase().includes(q) ||
      p.categoryName.toLowerCase().includes(q);
    return matchType && matchQ;
  });

  const addToCart = async (product: ShopProduct, goCheckout = false) => {
    if (!isLoggedIn) {
      toast({ title: 'Vui lòng đăng nhập', description: 'Đăng nhập để thêm sản phẩm vào giỏ hàng.', variant: 'warning' });
      router.push('/login');
      return;
    }
    setAddingId(product.id);
    try {
      const res = await fetch('/api/v1/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Không thể thêm vào giỏ', description: json.error?.message, variant: 'error' });
        return;
      }
      setLiveCartCount((c) => c + 1);
      toast({ title: 'Đã thêm vào giỏ hàng', description: product.title, variant: 'success' });
      if (goCheckout) router.push('/checkout');
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Cart CTA */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="accent">
            <Flame className="h-3 w-3" /> Flash Sale & Mã giảm giá EDUSPACE20 / GIAOVIEN50K
          </Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            Cửa hàng Học liệu Số, Gói Thành viên & AI Credit
          </h1>
          <p className="mt-1 text-sm text-muted">
            Thanh toán xác minh 100% ở phía máy chủ — tự động cấp giấy phép tải học liệu, nâng gói và cộng AI Credit tức thì.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/orders">
            <Button variant="outline" size="sm">Đơn hàng & Thư viện đã mua</Button>
          </Link>
          <Link href="/checkout">
            <Button size="sm">
              <ShoppingCart className="h-4 w-4" /> Giỏ hàng ({liveCartCount})
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Tabs
          activeKey={filter}
          onChange={setFilter}
          items={[
            { key: 'ALL', label: 'Tất cả' },
            { key: 'DIGITAL', label: 'Học liệu số' },
            { key: 'BUNDLE', label: 'Combo' },
            { key: 'PLAN', label: 'Gói thành viên' },
            { key: 'CREDIT_PACK', label: 'AI Credit' },
          ]}
        />
        <SearchBar value={search} onChange={setSearch} placeholder="Tìm học liệu, gói Pro, AI Credit..." className="w-full md:w-80" />
      </div>

      {/* Products Grid */}
      {filtered.length === 0 ? (
        <EmptyState title="Không tìm thấy sản phẩm phù hợp" description="Hãy thử từ khóa hoặc bộ lọc khác." />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const effective = p.salePriceVnd ?? p.priceVnd;
            return (
              <Card key={p.id} className="flex flex-col justify-between">
                <div>
                  <div className="mb-3 flex flex-wrap items-center gap-1.5">
                    <Badge variant="primary">{p.categoryName}</Badge>
                    {p.isFlashSale && (
                      <Badge variant="danger">
                        <Flame className="h-3 w-3" /> Flash Sale
                      </Badge>
                    )}
                    {p.creditGrant > 0 && (
                      <Badge variant="secondary">
                        <Sparkles className="h-3 w-3" /> +{formatNumber(p.creditGrant)} AI Credit
                      </Badge>
                    )}
                  </div>

                  <h2 className="font-display text-lg font-bold text-ink">{p.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{p.summary}</p>
                </div>

                <div className="mt-5 space-y-3 border-t border-border pt-4">
                  <div className="flex items-end justify-between">
                    <div>
                      {p.salePriceVnd !== null && p.salePriceVnd < p.priceVnd && (
                        <p className="text-xs text-muted line-through">{formatVnd(p.priceVnd)}</p>
                      )}
                      <p className="font-display text-2xl font-extrabold text-primary">{formatVnd(effective)}</p>
                    </div>
                    <div className="text-right text-xs text-muted">
                      <p className="inline-flex items-center gap-1 font-semibold text-accent">
                        <Star className="h-3.5 w-3.5 fill-current" /> {p.ratingAvg.toFixed(1)}
                      </p>
                      <p>{formatNumber(p.soldCount)} lượt mua</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      loading={addingId === p.id}
                      onClick={() => addToCart(p, false)}
                    >
                      <Tag className="h-3.5 w-3.5" /> Thêm giỏ
                    </Button>
                    <Button
                      size="sm"
                      loading={addingId === p.id}
                      onClick={() => addToCart(p, true)}
                    >
                      Mua ngay
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

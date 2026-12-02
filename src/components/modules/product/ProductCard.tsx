"use client";

import React from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Product } from "@/types/ecommerce";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import { useWishlist, ACCOUNT_QUERY_KEYS } from "@/hooks/use-account";
import { useIsClient } from "@/hooks/use-is-client";
import { accountService } from "@/services/account.service";
import { extractApiError } from "@/lib/axios";
import { Star, Rocket, Check, Heart } from "lucide-react";
import { formatPrice, calculateDiscount } from "@/lib/utils";
import { useT } from "@/hooks/use-t";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const t = useT();
  const queryClient = useQueryClient();
  const { addToCart, isInCart } = useCart();
  const { user } = useAuth();
  const { data: wishlist = [] } = useWishlist();
  const isClient = useIsClient();
  const isAdded = isClient && isInCart(product.id);
  const isWishlisted = wishlist.some((w) => w.productId === product.id);
  const detailsHref = `/products/${product.slug || product.id}`;
  const outOfStock = product.stock <= 0 || Boolean(product.isOutOfStockManual);

  const discountPercent = calculateDiscount(product.price, product.originalPrice);

  const isLightning =
    product.discountType === "lightning" ||
    (!product.discountType &&
      product.id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) % 2 === 1);

  const handleToggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.info("Please sign in to save items to your wishlist.");
      return;
    }
    try {
      if (isWishlisted) {
        const msg = await accountService.removeFromWishlist(product.id);
        toast.success(msg);
      } else {
        const msg = await accountService.addToWishlist(product.id);
        toast.success(msg);
      }
      await queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY_KEYS.wishlist });
    } catch (error) {
      toast.error(extractApiError(error, "Could not update wishlist."));
    }
  };

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-3.5 sm:p-4 shadow-2xs hover:shadow-lg transition-all duration-300">
      <Link
        href={detailsHref}
        className="absolute inset-0 z-10 rounded-2xl"
        aria-label={`View ${product.name}`}
      />

      <button
        type="button"
        onClick={handleToggleWishlist}
        aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
        className={`absolute top-3 right-3 z-20 flex h-8 w-8 items-center justify-center rounded-full border transition cursor-pointer ${
          isWishlisted
            ? "border-rose-200 bg-rose-50 text-rose-500"
            : "border-[#E5E7EB] bg-white/90 text-zinc-400 hover:text-rose-500"
        }`}
      >
        <Heart className={`h-4 w-4 ${isWishlisted ? "fill-rose-500" : ""}`} />
      </button>

      {discountPercent > 0 && (
        <>
          {isLightning ? (
            <div className="absolute top-0 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
              <div
                className="bg-[#E53E3E] text-white px-3 py-1 text-xs font-black tracking-wide flex items-center gap-1 shadow-xs"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 95% 100%, 50% 88%, 5% 100%)",
                }}
              >
                <span className="text-amber-300 text-xs">⚡</span>
                <span className="text-[11px] uppercase font-black">
                  {discountPercent}% OFF
                </span>
              </div>
            </div>
          ) : (
            <div
              className="absolute top-0 left-3 z-20 w-9 bg-[#1865F2] text-white pt-1.5 pb-2.5 px-1 text-center shadow-xs pointer-events-none"
              style={{
                clipPath:
                  "polygon(0 0, 100% 0, 100% 86%, 87.5% 100%, 75% 86%, 62.5% 100%, 50% 86%, 37.5% 100%, 25% 86%, 12.5% 100%, 0 86%)",
              }}
            >
              <div className="text-[11px] font-black leading-tight tracking-tighter">
                {discountPercent}%
              </div>
              <div className="text-[9px] font-black tracking-wider leading-none mt-0.5">
                OFF
              </div>
            </div>
          )}
        </>
      )}

      <div className="relative aspect-square w-full bg-white flex items-center justify-center p-2 overflow-hidden mb-3 pointer-events-none">
        <img
          src={product.images[0] || "/images/logo.png"}
          alt={product.name}
          className="w-full h-full object-contain object-center group-hover:scale-105 transition-transform duration-300"
        />
      </div>

      <div className="relative flex-1 flex flex-col justify-between space-y-2.5 pointer-events-none">
        <div className="space-y-2">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#ECEFF3] text-[#1E293B] text-[11px] font-bold tracking-wide">
              <div className="w-4 h-4 rounded-full bg-[#1E293B] flex items-center justify-center text-amber-400 flex-shrink-0">
                <Rocket className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
              </div>
              <span>{outOfStock ? "OUT OF STOCK" : product.deliveryTime || "12-24 HOURS"}</span>
            </div>
          </div>

          <h3 className="font-bold text-[#1E293B] text-sm sm:text-[15px] leading-snug line-clamp-2 group-hover:text-[#082F6B] transition-colors">
            {product.name}
          </h3>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-3.5 h-3.5 ${
                    star <= Math.round(product.rating)
                      ? "text-amber-400 fill-amber-400"
                      : "text-zinc-200 fill-zinc-200"
                  }`}
                />
              ))}
            </div>
            <span className="text-xs text-zinc-400 font-medium">
              ({product.reviewCount})
            </span>
          </div>
        </div>

        <div className="flex items-end justify-between pt-2">
          <div>
            {product.originalPrice && product.originalPrice > product.price && (
              <div className="text-xs text-zinc-400 line-through font-medium">
                {formatPrice(product.originalPrice)}
              </div>
            )}
            <div className="text-lg sm:text-xl font-black text-[#1E293B] leading-tight">
              {formatPrice(product.price)}
            </div>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              addToCart(product, 1);
            }}
            aria-label={isAdded ? `${product.name} added — add one more` : `Add ${product.name} to cart`}
            className={`relative z-20 pointer-events-auto inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg border-2 border-[#082F6B] font-bold text-xs sm:text-sm tracking-wider uppercase transition active:scale-95 cursor-pointer shadow-2xs disabled:opacity-45 disabled:cursor-not-allowed ${
              isAdded
                ? "bg-[#082F6B] text-white hover:bg-[#062452]"
                : "text-[#082F6B] hover:bg-[#082F6B]/10"
            }`}
          >
            {isAdded && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
            {outOfStock ? "SOLD OUT" : isAdded ? t("products.added") : t("products.add")}
          </button>
        </div>
      </div>
    </div>
  );
}

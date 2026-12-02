"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, MoreHorizontal, PackageCheck, PackageX, Pencil, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { ADMIN_ROUTES } from "@/lib/auth/auth-store";
import { extractApiError } from "@/lib/axios";
import { productService } from "@/services/product.service";
import type { Product } from "@/types/ecommerce";

const MENU_HEIGHT = 168;
const MENU_WIDTH = 192;
const GAP = 4;

export default function ProductRowActions({ product }: { product: Product }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{ top?: number; bottom?: number; right: number } | null>(
    null
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setCoords(null);
      return;
    }

    const place = () => {
      const rect = triggerRef.current!.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < MENU_HEIGHT + GAP;
      setCoords({
        right: Math.max(8, window.innerWidth - rect.right),
        ...(openUp
          ? { bottom: window.innerHeight - rect.top + GAP }
          : { top: rect.bottom + GAP }),
      });
    };

    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["products"] });

  const handleToggleStock = async () => {
    const nextManual = !Boolean(product.isOutOfStockManual);
    try {
      await productService.toggleOutOfStock(product.id, nextManual);
      await refresh();
      toast.success(
        nextManual
          ? `${product.name} marked out of stock.`
          : `${product.name} marked in stock.`
      );
      setOpen(false);
    } catch (error) {
      toast.error(extractApiError(error, "Could not update stock status."));
    }
  };

  const handleDelete = async () => {
    setOpen(false);
    const result = await Swal.fire({
      title: "Delete product?",
      text: `Delete “${product.name}”? This cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#FF6B00",
      cancelButtonColor: "#082F6B",
      reverseButtons: true,
      focusCancel: true,
    });
    if (!result.isConfirmed) return;
    try {
      await productService.deleteProduct(product.id);
      await refresh();
      toast.success("Product deleted.");
    } catch (error) {
      toast.error(extractApiError(error, "Could not delete product."));
    }
  };

  const menu =
    open && coords && mounted
      ? createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{
              position: "fixed",
              top: coords.top,
              bottom: coords.bottom,
              right: coords.right,
              width: MENU_WIDTH,
              zIndex: 80,
            }}
            className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white py-1 shadow-lg"
          >
            <Link
              href={ADMIN_ROUTES.productDetail(product.id)}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-[#1F2937] hover:bg-[#F3F7FC]"
            >
              <Eye className="h-4 w-4 text-zinc-500" />
              View
            </Link>
            <Link
              href={ADMIN_ROUTES.productEdit(product.id)}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-[#1F2937] hover:bg-[#F3F7FC]"
            >
              <Pencil className="h-4 w-4 text-zinc-500" />
              Edit
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={handleToggleStock}
              className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm text-[#1F2937] hover:bg-[#F3F7FC]"
            >
              {product.isOutOfStockManual ? (
                <>
                  <PackageCheck className="h-4 w-4 text-emerald-600" />
                  Mark in stock
                </>
              ) : (
                <>
                  <PackageX className="h-4 w-4 text-zinc-500" />
                  Mark out of stock
                </>
              )}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleDelete}
              className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="relative inline-flex justify-end">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${product.name}`}
        className="rounded-lg p-2 text-zinc-500 transition hover:bg-[#F3F7FC] hover:text-[#082F6B] cursor-pointer"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {menu}
    </div>
  );
}

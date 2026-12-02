"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, ShoppingBag, Loader2 } from "lucide-react";
import PageLayout from "@/components/layout/PageLayout";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { extractApiError } from "@/lib/axios";
import { orderService } from "@/services/order.service";
import { ORDER_QUERY_KEYS } from "@/hooks/use-orders";
import { useQueryClient } from "@tanstack/react-query";
import { refreshCurrentUser } from "@/lib/auth/auth-store";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const orderId = searchParams.get("orderId") || "";
  const sessionId = searchParams.get("session_id") || "";

  const [status, setStatus] = useState<"confirming" | "ok" | "error">("confirming");
  const [message, setMessage] = useState("Confirming your Stripe payment…");

  useEffect(() => {
    let cancelled = false;

    async function confirm() {
      if (!orderId || !sessionId) {
        if (!cancelled) {
          setStatus("error");
          setMessage("Missing order or session id from Stripe redirect.");
        }
        return;
      }
      try {
        const result = await orderService.confirmStripePayment(orderId, sessionId);
        if (cancelled) return;
        setStatus("ok");
        setMessage(result.message || "Payment confirmed. Your order is paid.");
        await Promise.all([
          refreshCurrentUser(),
          queryClient.invalidateQueries({ queryKey: ORDER_QUERY_KEYS.myOrders }),
          queryClient.invalidateQueries({
            queryKey: ORDER_QUERY_KEYS.detail(orderId),
          }),
        ]);
      } catch (error) {
        if (cancelled) return;
        setStatus("error");
        setMessage(
          extractApiError(
            error,
            "Could not confirm payment. If money was deducted, contact support with your order id."
          )
        );
      }
    }

    void confirm();
    return () => {
      cancelled = true;
    };
  }, [orderId, sessionId, queryClient]);

  return (
    <div className="max-w-lg w-full bg-white rounded-3xl border border-[#E5E7EB] p-8 sm:p-10 text-center shadow-lg space-y-6">
      <div
        className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full ${
          status === "error"
            ? "bg-rose-50 text-rose-600"
            : status === "confirming"
              ? "bg-[#F3F7FC] text-[#082F6B]"
              : "bg-emerald-50 text-emerald-600"
        }`}
      >
        {status === "confirming" ? (
          <Loader2 className="h-10 w-10 animate-spin" />
        ) : (
          <CheckCircle2 className="h-12 w-12" />
        )}
      </div>

      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
          {status === "confirming"
            ? "Processing"
            : status === "ok"
              ? "Payment Successful"
              : "Payment Issue"}
        </span>
        <h1 className="text-3xl font-black text-[#1F2937]">
          {status === "ok" ? "Thank you!" : status === "confirming" ? "Almost done…" : "We hit a snag"}
        </h1>
        <p className="text-sm text-zinc-500">{message}</p>
      </div>

      {(orderId || sessionId) && (
        <div className="space-y-1 rounded-2xl border border-[#E5E7EB] bg-[#F3F7FC] p-4 text-xs">
          {orderId && (
            <div className="flex justify-between gap-3">
              <span className="text-zinc-500">Order ID</span>
              <span className="font-mono font-bold text-[#082F6B]">{orderId}</span>
            </div>
          )}
          {sessionId && (
            <div className="flex justify-between gap-3">
              <span className="text-zinc-500">Session</span>
              <span className="truncate font-mono text-[10px] text-zinc-600">
                {sessionId}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
        <Link
          href={orderId ? `/orders/${encodeURIComponent(orderId)}` : "/orders"}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#082F6B] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#062452]"
        >
          View Order
        </Link>
        <Link
          href="/products"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] px-6 py-3 text-sm font-semibold text-[#1F2937] hover:bg-[#F3F7FC]"
        >
          <ShoppingBag className="h-4 w-4" />
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <PageLayout>
      <main className="container mx-auto flex flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <Suspense fallback={<LoadingSpinner label="Loading payment status..." />}>
          <PaymentSuccessContent />
        </Suspense>
      </main>
    </PageLayout>
  );
}

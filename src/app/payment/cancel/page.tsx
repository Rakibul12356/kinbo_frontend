"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { XCircle, CreditCard, ArrowLeft } from "lucide-react";
import { toast } from "react-toastify";
import PageLayout from "@/components/layout/PageLayout";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import Button from "@/components/ui/button";
import { extractApiError } from "@/lib/axios";
import { orderService } from "@/services/order.service";

function PaymentCancelContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "";
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    if (!orderId) {
      toast.error("Missing order id. Open the order from My Orders to retry.");
      return;
    }
    setRetrying(true);
    try {
      const payment = await orderService.payOrderWithStripe(orderId);
      if (payment.checkoutUrl) {
        window.location.href = payment.checkoutUrl;
        return;
      }
      toast.error("Could not create a new Stripe checkout session.");
    } catch (error) {
      toast.error(extractApiError(error, "Could not restart Stripe payment."));
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="w-full max-w-lg space-y-6 rounded-3xl border border-[#E5E7EB] bg-white p-8 text-center shadow-lg sm:p-10">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-rose-50 text-rose-600">
        <XCircle className="h-12 w-12" />
      </div>

      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
          Payment Canceled
        </span>
        <h1 className="text-3xl font-black text-[#1F2937]">Payment was not completed</h1>
        <p className="text-sm text-zinc-500">
          Your order is still unpaid. You can retry card payment or keep it as a pending Stripe
          order until you pay.
        </p>
      </div>

      {orderId && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#F3F7FC] px-4 py-3 text-xs">
          <div className="flex justify-between gap-3">
            <span className="text-zinc-500">Order ID</span>
            <span className="font-mono font-bold text-[#082F6B]">{orderId}</span>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-center">
        <Button
          type="button"
          isLoading={retrying}
          onClick={handleRetry}
          className="inline-flex items-center justify-center gap-2"
        >
          <CreditCard className="h-4 w-4" />
          Retry Card Payment
        </Button>
        <Link
          href={orderId ? `/orders/${encodeURIComponent(orderId)}` : "/orders"}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] px-6 py-3 text-sm font-semibold text-[#1F2937] hover:bg-[#F3F7FC]"
        >
          <ArrowLeft className="h-4 w-4" />
          View Order
        </Link>
      </div>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <PageLayout>
      <main className="container mx-auto flex flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <Suspense fallback={<LoadingSpinner label="Loading…" />}>
          <PaymentCancelContent />
        </Suspense>
      </main>
    </PageLayout>
  );
}

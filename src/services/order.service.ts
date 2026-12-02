import apiClient, { resolveAssetUrl } from "@/lib/axios";
import type {
  ApiResponse,
  CheckoutSummary,
  DeliveryArea,
  OrderDetail,
  OrderStatus,
  OrderSummary,
} from "@/types/ecommerce";

export interface CheckoutSummaryPayload {
  deliveryArea: DeliveryArea;
  items: Array<{ productId: string; quantity: number }>;
}

export type PaymentMethodOption = "COD" | "STRIPE";

export interface PlaceOrderPayload {
  addressId?: string;
  customerName: string;
  phone: string;
  streetAddress: string;
  city: string;
  deliveryArea: DeliveryArea;
  items: Array<{ productId: string; quantity: number }>;
  paymentMethod?: PaymentMethodOption;
}

export interface OrderPaymentInfo {
  method: PaymentMethodOption | string;
  requiresPayment: boolean;
  checkoutUrl: string | null;
  sessionId: string | null;
}

export interface PlacedOrderResult {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  totalProductPrice: number;
  discountAmount: number;
  regularDeliveryCharge: number;
  deliveryDiscount: number;
  finalDeliveryCharge: number;
  isFirstOrderFreeDelivery: boolean;
  finalOrderAmount: number;
  createdAt: string;
  payment?: OrderPaymentInfo;
}

function num(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeCheckoutSummary(raw: unknown): CheckoutSummary {
  const root =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  // Backend may expose amounts on data.* and/or data.pricing.*
  const pricing =
    root.pricing && typeof root.pricing === "object" && !Array.isArray(root.pricing)
      ? (root.pricing as Record<string, unknown>)
      : {};
  const nested =
    root.summary && typeof root.summary === "object" && !Array.isArray(root.summary)
      ? (root.summary as Record<string, unknown>)
      : root.checkoutSummary &&
          typeof root.checkoutSummary === "object" &&
          !Array.isArray(root.checkoutSummary)
        ? (root.checkoutSummary as Record<string, unknown>)
        : {};

  const pick = (...keys: string[]) => {
    for (const key of keys) {
      if (root[key] !== undefined && root[key] !== null && root[key] !== "") {
        return root[key];
      }
      if (pricing[key] !== undefined && pricing[key] !== null && pricing[key] !== "") {
        return pricing[key];
      }
      if (nested[key] !== undefined && nested[key] !== null && nested[key] !== "") {
        return nested[key];
      }
    }
    return undefined;
  };

  return {
    totalProductPrice: num(
      pick("totalProductPrice", "total_product_price", "productsTotal")
    ),
    discountAmount: num(pick("discountAmount", "discount_amount", "discount")),
    subtotal: num(pick("subtotal", "cartSubtotal", "itemsTotal")),
    regularDeliveryCharge: num(
      pick("regularDeliveryCharge", "regular_delivery_charge", "deliveryCharge")
    ),
    deliveryDiscount: num(pick("deliveryDiscount", "delivery_discount")),
    finalDeliveryCharge: num(
      pick("finalDeliveryCharge", "final_delivery_charge", "shippingFee")
    ),
    isFirstOrderFreeDelivery: Boolean(
      pick("isFirstOrderFreeDelivery", "is_first_order_free_delivery")
    ),
    finalOrderAmount: num(
      pick("finalOrderAmount", "final_order_amount", "total", "grandTotal")
    ),
  };
}

function normalizePaymentInfo(raw: unknown): OrderPaymentInfo | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const p = raw as Record<string, unknown>;
  return {
    method: String(p.method ?? "COD"),
    requiresPayment: Boolean(p.requiresPayment ?? p.requires_payment),
    checkoutUrl: (p.checkoutUrl ?? p.checkout_url ?? null) as string | null,
    sessionId: (p.sessionId ?? p.session_id ?? null) as string | null,
  };
}

function normalizeOrderDetail(raw: unknown): OrderDetail {
  const record = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const nestedShipping =
    (record.shippingAddress && typeof record.shippingAddress === "object"
      ? (record.shippingAddress as Record<string, unknown>)
      : null) ??
    (record.address && typeof record.address === "object"
      ? (record.address as Record<string, unknown>)
      : null);
  const nestedUser =
    record.user && typeof record.user === "object"
      ? (record.user as Record<string, unknown>)
      : null;

  const shippingAddress = {
    customerName: String(
      nestedShipping?.customerName ??
        record.customerName ??
        nestedUser?.name ??
        ""
    ),
    phone: String(
      nestedShipping?.phone ?? record.phone ?? nestedUser?.phone ?? ""
    ),
    streetAddress: String(
      nestedShipping?.streetAddress ?? record.streetAddress ?? ""
    ),
    city: String(nestedShipping?.city ?? record.city ?? ""),
    deliveryArea:
      ((nestedShipping?.deliveryArea ?? record.deliveryArea) as DeliveryArea) ||
      "INSIDE_DHAKA",
  };

  const rawItems = Array.isArray(record.items)
    ? record.items
    : Array.isArray(record.orderItems)
      ? record.orderItems
      : [];

  const items = rawItems.map((entry, idx) => {
    const itemRecord = (entry && typeof entry === "object" ? entry : {}) as Record<
      string,
      unknown
    >;
    const nestedProduct =
      itemRecord.product && typeof itemRecord.product === "object"
        ? (itemRecord.product as { name?: string; images?: string[] })
        : undefined;
    const rawImage =
      itemRecord.productImage ??
      itemRecord.image ??
      itemRecord.thumbnail ??
      (Array.isArray(nestedProduct?.images) ? nestedProduct.images[0] : undefined);
    const quantity = Number(itemRecord.quantity ?? 1);
    const unitPrice = Number(itemRecord.unitPrice ?? itemRecord.price ?? 0);
    const finalUnitPrice = Number(
      itemRecord.finalUnitPrice ?? itemRecord.unitPrice ?? itemRecord.price ?? 0
    );
    return {
      id: String(itemRecord.id ?? itemRecord.productId ?? `item-${idx}`),
      productId:
        typeof itemRecord.productId === "string" ? itemRecord.productId : undefined,
      productName:
        (typeof itemRecord.productName === "string" && itemRecord.productName) ||
        nestedProduct?.name ||
        "Product",
      productImage: rawImage ? resolveAssetUrl(rawImage) : undefined,
      quantity,
      unitPrice,
      discountPercent: Number(itemRecord.discountPercent ?? 0),
      finalUnitPrice,
      totalPrice: Number(itemRecord.totalPrice ?? finalUnitPrice * quantity),
    };
  });

  const rawHistory = Array.isArray(record.statusHistory)
    ? record.statusHistory
    : Array.isArray(record.history)
      ? record.history
      : [];

  return {
    id: String(record.id ?? record.orderId ?? ""),
    orderNumber: String(record.orderNumber ?? record.id ?? record.orderId ?? ""),
    status: (record.status as OrderStatus) || "PENDING",
    paymentMethod: String(record.paymentMethod ?? "COD"),
    paymentStatus: String(record.paymentStatus ?? "UNPAID"),
    totalProductPrice:
      record.totalProductPrice != null ? Number(record.totalProductPrice) : undefined,
    discountAmount:
      record.discountAmount != null ? Number(record.discountAmount) : undefined,
    regularDeliveryCharge:
      record.regularDeliveryCharge != null
        ? Number(record.regularDeliveryCharge)
        : undefined,
    deliveryDiscount:
      record.deliveryDiscount != null ? Number(record.deliveryDiscount) : undefined,
    finalDeliveryCharge:
      record.finalDeliveryCharge != null ? Number(record.finalDeliveryCharge) : undefined,
    isFirstOrderFreeDelivery:
      typeof record.isFirstOrderFreeDelivery === "boolean"
        ? record.isFirstOrderFreeDelivery
        : undefined,
    finalOrderAmount: Number(
      record.finalOrderAmount ?? record.totalAmount ?? record.total ?? 0
    ),
    shippingAddress,
    items,
    statusHistory: rawHistory as OrderDetail["statusHistory"],
    createdAt:
      typeof record.createdAt === "string" ? record.createdAt : undefined,
    deliveredAt:
      typeof record.deliveredAt === "string"
        ? record.deliveredAt
        : record.deliveredAt === null
          ? null
          : undefined,
    returnRequest:
      record.returnRequest && typeof record.returnRequest === "object"
        ? (() => {
            const rr = record.returnRequest as Record<string, unknown>;
            return {
              id: String(rr.id ?? ""),
              orderId: String(rr.orderId ?? record.id ?? ""),
              userId: String(rr.userId ?? ""),
              reason: String(rr.reason ?? ""),
              status: String(rr.status ?? "PENDING") as NonNullable<
                OrderDetail["returnRequest"]
              >["status"],
              adminNote: (rr.adminNote as string | null | undefined) ?? null,
              refundAmount:
                rr.refundAmount != null ? Number(rr.refundAmount) : null,
              createdAt: String(rr.createdAt ?? ""),
              updatedAt: String(rr.updatedAt ?? ""),
            };
          })()
        : null,
  };
}

function unwrapOrderPayload(payload: unknown): unknown {
  if (!payload || typeof payload !== "object") return null;
  const body = payload as Record<string, unknown>;

  if ("data" in body) {
    const rawData = body.data;
    if (!rawData) return null;
    if (Array.isArray(rawData)) {
      return rawData[0] ?? null;
    }
    if (typeof rawData === "object") {
      const dataObj = rawData as Record<string, unknown>;
      if (dataObj.order && typeof dataObj.order === "object") {
        return { ...dataObj, ...(dataObj.order as Record<string, unknown>) };
      }
      return Object.keys(dataObj).length > 0 ? dataObj : null;
    }
    return null;
  }

  if (body.order && typeof body.order === "object") {
    return { ...body, ...(body.order as Record<string, unknown>) };
  }
  if ("id" in body || "orderId" in body || "orderNumber" in body || "status" in body) {
    return body;
  }
  return null;
}

async function fetchOrderDetailWithFallback(
  endpoint: string,
  fallbackList: () => Promise<OrderSummary[]>,
  id: string
): Promise<OrderDetail> {
  let originalError: unknown = null;
  try {
    const response = await apiClient.get<ApiResponse<OrderDetail>>(endpoint);
    const unwrapped = unwrapOrderPayload(response.data);
    if (unwrapped) {
      return normalizeOrderDetail(unwrapped);
    }
  } catch (error) {
    originalError = error;
  }

  const orders = await fallbackList().catch(() => [] as OrderSummary[]);
  const matched = orders.find((o) => o.id === id || o.orderNumber === id);
  if (matched) {
    return normalizeOrderDetail(matched);
  }
  if (originalError) {
    throw originalError;
  }
  throw new Error("Order details not found.");
}

export const orderService = {
  async calculateSummary(
    payload: CheckoutSummaryPayload
  ): Promise<CheckoutSummary> {
    const response = await apiClient.post<ApiResponse<unknown>>(
      "/checkout/calculate-summary",
      payload
    );
    return normalizeCheckoutSummary(response.data.data);
  },

  async placeOrder(payload: PlaceOrderPayload): Promise<PlacedOrderResult> {
    const response = await apiClient.post<
      ApiResponse<PlacedOrderResult> & { payment?: OrderPaymentInfo }
    >("/orders", {
      ...payload,
      paymentMethod: payload.paymentMethod ?? "COD",
    });
    const data = response.data.data;
    const payment =
      normalizePaymentInfo(response.data.payment) ??
      normalizePaymentInfo((data as { payment?: unknown })?.payment);
    return { ...data, payment };
  },

  async payOrderWithStripe(orderId: string): Promise<OrderPaymentInfo> {
    const response = await apiClient.post<
      ApiResponse<unknown> & { payment?: OrderPaymentInfo }
    >(`/orders/${encodeURIComponent(orderId)}/pay/stripe`);
    const payment =
      normalizePaymentInfo(response.data.payment) ??
      normalizePaymentInfo(response.data.data);
    if (!payment) {
      throw new Error("Stripe payment session was not created.");
    }
    return payment;
  },

  async confirmStripePayment(
    orderId: string,
    sessionId: string
  ): Promise<{ message: string; order?: unknown }> {
    const response = await apiClient.post<ApiResponse<unknown>>(
      `/orders/${encodeURIComponent(orderId)}/stripe/confirm`,
      { sessionId }
    );
    return {
      message: response.data.message || "Payment confirmed successfully",
      order: response.data.data,
    };
  },

  async getMyOrders(): Promise<OrderSummary[]> {
    const response = await apiClient.get<ApiResponse<OrderSummary[]>>(
      "/orders/my-orders"
    );
    return Array.isArray(response.data.data) ? response.data.data : [];
  },

  async getOrderById(id: string): Promise<OrderDetail> {
    return fetchOrderDetailWithFallback(
      `/orders/${encodeURIComponent(id)}`,
      () => this.getMyOrders(),
      id
    );
  },

  async getAdminOrderById(id: string): Promise<OrderDetail> {
    return fetchOrderDetailWithFallback(
      `/admin/orders/${encodeURIComponent(id)}`,
      () => this.getAdminOrders(),
      id
    );
  },

  async cancelOrder(id: string, reason: string): Promise<string> {
    const response = await apiClient.post<ApiResponse<null>>(
      `/orders/${encodeURIComponent(id)}/cancel`,
      { reason }
    );
    return response.data.message || "Order cancelled successfully";
  },

  async returnOrder(id: string, reason: string): Promise<string> {
    const response = await apiClient.post<ApiResponse<null>>(
      `/orders/${encodeURIComponent(id)}/return`,
      { reason }
    );
    return (
      response.data.message ||
      "Return request submitted. Admin will review your request shortly."
    );
  },

  async advanceOrderStatus(
    id: string,
    payload: { status: OrderStatus; note?: string }
  ): Promise<string> {
    const response = await apiClient.patch<ApiResponse<null>>(
      `/admin/orders/${encodeURIComponent(id)}/status`,
      payload
    );
    return response.data.message || `Order status updated to ${payload.status}`;
  },

  async getAdminOrders(): Promise<OrderSummary[]> {
    try {
      const response = await apiClient.get<ApiResponse<OrderSummary[]>>("/admin/orders");
      if (Array.isArray(response.data.data)) return response.data.data;
    } catch {
      // Fallback to overview recentOrders + recentReturnRequests if dedicated list route is absent
    }
    const overview = await apiClient.get<
      ApiResponse<{ recentOrders?: OrderSummary[]; recentReturnRequests?: OrderSummary[] }>
    >("/admin/analytics/overview");
    const recent = overview.data.data?.recentOrders ?? [];
    const returns = overview.data.data?.recentReturnRequests ?? [];
    const map = new Map<string, OrderSummary>();
    for (const o of [...recent, ...returns]) {
      map.set(o.id, o);
    }
    return [...map.values()];
  },
};

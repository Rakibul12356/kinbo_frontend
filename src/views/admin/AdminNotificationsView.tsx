"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Package,
} from "lucide-react";
import { toast } from "react-toastify";
import AdminShell from "@/views/admin/AdminShell";
import RouteGuard from "@/components/auth/RouteGuard";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { useNotifications, NOTIFICATION_QUERY_KEY } from "@/hooks/use-notifications";
import { ADMIN_ROUTES } from "@/lib/auth/auth-store";
import { notificationService } from "@/services/notification.service";

const PAGE_SIZE = 10;

export default function AdminNotificationsView() {
  const queryClient = useQueryClient();
  const { notifications, unreadCount, isLoading } = useNotifications();
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(notifications.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = notifications.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );
  const rangeStart =
    notifications.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, notifications.length);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const handleMarkRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      await queryClient.invalidateQueries({ queryKey: NOTIFICATION_QUERY_KEY });
    } catch {
      toast.error("Could not mark notification as read.");
    }
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    if (unread.length === 0) return;
    try {
      await Promise.all(unread.map((n) => notificationService.markAsRead(n.id)));
      await queryClient.invalidateQueries({ queryKey: NOTIFICATION_QUERY_KEY });
      toast.success("All notifications marked as read.");
    } catch {
      toast.error("Could not update notifications.");
    }
  };

  return (
    <RouteGuard step="admin">
      <AdminShell
        title="Notifications"
        description="Order alerts and store activity in one place."
        actions={
          unreadCount > 0 ? (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#082F6B] hover:bg-[#F3F7FC]"
            >
              <CheckCheck className="h-4 w-4" />
              Mark all read
            </button>
          ) : undefined
        }
      >
        <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs">
          <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#FF6B00]" />
              <h2 className="text-sm font-bold text-[#1F2937]">All notifications</h2>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#FF6B00] px-2 py-0.5 text-[10px] font-bold text-white">
                  {unreadCount} unread
                </span>
              )}
            </div>
            <Link
              href={ADMIN_ROUTES.orders}
              className="text-xs font-semibold text-[#082F6B] hover:underline"
            >
              Open orders
            </Link>
          </div>

          <div className="divide-y divide-[#E5E7EB]">
            {isLoading ? (
              <LoadingSpinner label="Loading notifications..." />
            ) : notifications.length === 0 ? (
              <div className="px-4 py-12 text-center sm:px-5">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3F7FC] text-[#082F6B]">
                  <Package className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-[#1F2937]">No notifications yet</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Order alerts and updates will appear here.
                </p>
              </div>
            ) : (
              paged.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => !n.isRead && handleMarkRead(n.id)}
                  className={`flex w-full cursor-pointer items-start gap-3 px-4 py-4 text-left transition hover:bg-[#F8FAFC] sm:px-5 ${
                    n.isRead ? "opacity-70" : "bg-[#FFF7F0]"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      n.isRead ? "bg-zinc-100 text-zinc-500" : "bg-[#FF6B00]/10 text-[#FF6B00]"
                    }`}
                  >
                    <Bell className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-[#1F2937]">{n.title}</p>
                      <span className="shrink-0 text-[10px] text-zinc-400">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500">{n.message}</p>
                    {n.entityId && (
                      <Link
                        href={ADMIN_ROUTES.orderDetail(n.entityId)}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-2 inline-flex text-xs font-semibold text-[#082F6B] hover:underline"
                      >
                        View order
                      </Link>
                    )}
                  </div>
                  {!n.isRead && (
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#FF6B00]" aria-label="Unread" />
                  )}
                </button>
              ))
            )}
          </div>

          {!isLoading && notifications.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] px-4 py-3 sm:px-5">
              <p className="text-xs text-zinc-500">
                Showing {rangeStart}–{rangeEnd} of {notifications.length}
              </p>
              {notifications.length > PAGE_SIZE && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPage(1)}
                    disabled={currentPage <= 1}
                    aria-label="First page"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#082F6B] transition enabled:hover:bg-[#F3F7FC] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage <= 1}
                    aria-label="Previous page"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#082F6B] transition enabled:hover:bg-[#F3F7FC] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  {Array.from({ length: totalPages }).map((_, i) => {
                    const pageNumber = i + 1;
                    const active = pageNumber === currentPage;
                    return (
                      <button
                        key={pageNumber}
                        type="button"
                        onClick={() => setPage(pageNumber)}
                        aria-current={active ? "page" : undefined}
                        className={`inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-2.5 text-sm font-semibold transition cursor-pointer ${
                          active
                            ? "bg-[#082F6B] text-white"
                            : "border border-[#E5E7EB] bg-white text-[#1F2937] hover:bg-[#F3F7FC]"
                        }`}
                      >
                        {pageNumber}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage >= totalPages}
                    aria-label="Next page"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#082F6B] transition enabled:hover:bg-[#F3F7FC] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage(totalPages)}
                    disabled={currentPage >= totalPages}
                    aria-label="Last page"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#082F6B] transition enabled:hover:bg-[#F3F7FC] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </AdminShell>
    </RouteGuard>
  );
}

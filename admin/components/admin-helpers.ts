import { apiRequest } from "@/lib/api";
import type { Order } from "@/lib/types";
import type { AdminNotification } from "./admin-notifications";
import { humanize } from "./admin-ui";

/**
 * Compares incoming orders against the previous status map and builds
 * notifications for newly created orders or order status transitions.
 */
export function diffOrders(
  previousStatuses: Map<string, string> | null,
  orders: Order[]
): AdminNotification[] {
  if (!previousStatuses) return [];

  const changes: AdminNotification[] = [];

  for (const order of orders) {
    const shortOrderId = order.id.slice(-8).toUpperCase();
    const customerName = order.customer?.name || order.user?.name || "A customer";
    const previousStatus = previousStatuses.get(order.id);

    if (!previousStatus) {
      changes.push({
        id: `order_created:${order.id}:${order.status}`,
        type: "order_created",
        orderId: order.id,
        status: order.status,
        title: "New order received",
        message: `${customerName} placed order #${shortOrderId}.`,
        createdAt: order.createdAt,
        read: false,
      });
    } else if (previousStatus !== order.status) {
      changes.push({
        id: `order_status_changed:${order.id}:${order.status}`,
        type: "order_status_changed",
        orderId: order.id,
        status: order.status,
        title: "Order status updated",
        message: `Order #${shortOrderId} is now ${humanize(order.status).toLowerCase()}.`,
        createdAt: order.createdAt,
        read: false,
      });
    }
  }

  return changes;
}

/**
 * Prepends new notifications ahead of current ones, removes duplicates by ID,
 * and keeps at most 30 notifications.
 */
export function mergeNotifications(
  current: AdminNotification[],
  incoming: AdminNotification[]
): AdminNotification[] {
  const seen = new Set(current.map((notification) => notification.id));
  const uniqueIncoming = incoming.filter((notification) => {
    if (seen.has(notification.id)) return false;
    seen.add(notification.id);
    return true;
  });

  return [...uniqueIncoming, ...current].slice(0, 30);
}

/**
 * Uploads an image file to `/foods/upload` and returns its hosted URL.
 */
export async function uploadImageFile(
  file: File | null,
  token: string
): Promise<string | undefined> {
  if (!file) return undefined;

  const form = new FormData();
  form.append("image", file);

  const result = await apiRequest<{ imageUrl?: string; url?: string }>(
    "/foods/upload",
    token,
    { method: "POST", body: form }
  );

  const imageUrl = result.imageUrl || result.url;
  if (!imageUrl) {
    throw new Error("The image upload response did not include a URL.");
  }

  return imageUrl;
}
const { z } = require("zod");
const { prisma } = require("../lib/prisma");
const { sendPush } = require("../utils/notifications");

// ═══════════════════════════════════════════
// VALIDATION SCHEMAS
// ═══════════════════════════════════════════

const createSchema = z.object({
  items: z
    .array(
      z.object({
        foodId: z.string().min(1),
        quantity: z.number().int().positive(),
      })
    )
    .min(1, "At least one item is required"),
  paymentMethod: z.string().optional(),
  notes: z.string().optional(),
  deliveryAddress: z.any().optional(),
  deliveryLat: z.number().optional(),
  deliveryLng: z.number().optional(),
  deliveryAddr: z.string().optional(),
  deliveryCampus: z.string().optional(),
  deliveryRegionId: z.string().min(1).optional(),
  totalAmount: z.number().positive().optional(),
});

const statusSchema = z.object({
  status: z.enum([
    "pending", "approved", "rejected", "preparing", "ready_for_pickup", "picked_up", "on_the_way", "delivered", "cancelled",
    "PENDING", "APPROVED", "REJECTED", "PREPARING", "READY_FOR_PICKUP", "PICKED_UP", "ON_THE_WAY", "DELIVERED", "CANCELLED",
  ]),
});

const VALID_STATUSES = [
  "pending", "approved", "rejected", "preparing", "ready_for_pickup",
  "picked_up", "on_the_way", "delivered", "cancelled",
];
const STATUS_MESSAGES = {
  pending: "Order received",
  approved: "Your order was approved",
  rejected: "Your order was rejected",
  preparing: "Your order is being prepared",
  ready_for_pickup: "Your order is ready for pickup",
  picked_up: "Your order has been picked up",
  on_the_way: "Your order is on the way",
  delivered: "Your order was delivered",
  cancelled: "Your order was cancelled",
};

function notifyAdmins(req, notification) {
  req.app.get("io")?.of("/admin").emit("admin:notification", {
    id: `${notification.type}:${notification.orderId}:${notification.status}`,
    ...notification,
    createdAt: new Date().toISOString(),
  });
}

// ═══════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════

async function enrichItems(rawItems) {
  const items = Array.isArray(rawItems) ? rawItems : [];
  if (items.length === 0) return [];
  const foodIds = items.map((i) => i.foodId).filter(Boolean);
  if (foodIds.length === 0) return items;

  const foods = await prisma.menuItem.findMany({
    where: { id: { in: foodIds } },
    select: { id: true, name: true, price: true, imageUrl: true },
  });
  const map = new Map(foods.map((f) => [f.id, f]));

  return items.map((i) => {
    const food = map.get(i.foodId);
    const price = food ? Number(food.price) : 0;
    const quantity = Number(i.quantity) || 0;
    return {
      foodId: i.foodId,
      quantity,
      name: food?.name || i.name || "Item",
      price,
      imageUrl: food?.imageUrl || i.imageUrl || null,
      lineTotal: price * quantity,
    };
  });
}

const transformOrder = (o, enrichedItems) => ({
  id: o.id,
  _id: o.id,
  customerId: o.customerId,
  courierId: o.courierId,
  sellerId: o.sellerId || o.seller?.id || undefined,
  sellerName: o.sellerName || o.seller?.businessName || undefined,
  campus: o.deliveryCampus || o.seller?.campus || o.customer?.campus || undefined,
  deliveryRegionId: o.deliveryRegionId || undefined,
  dormBlock: o.customer?.dormBlock || undefined,
  dormRoom: o.customer?.dormRoom || undefined,
  deliveryFee: Number(o.deliveryFee ?? o.seller?.deliveryFee ?? 15),
  courier: o.courier || null,
  customer: o.customer || null,
  user: o.customer || null,
  restaurant: o.restaurant || null,
  status: (o.status || "pending").toLowerCase(),
  items: enrichedItems || o.items || [],
  total: o.totalAmount,
  totalAmount: o.totalAmount,
  paymentMethod: o.paymentMethod || "cash",
  paymentStatus: o.paymentStatus || "pending",
  txRef: o.txRef || null,
  paidAt: o.paidAt || null,
  notes: o.notes || null,
  deliveryAddr: o.deliveryAddr,
  deliveryLat: o.deliveryLat,
  deliveryLng: o.deliveryLng,
  createdAt: o.createdAt,
  updatedAt: o.updatedAt,
});

// ═══════════════════════════════════════════
// CREATE
// ═══════════════════════════════════════════
exports.create = async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  try {
    const { items, paymentMethod, notes, deliveryAddress } = parsed.data;
    const foodIds = items.map((i) => i.foodId);
    const foods = await prisma.menuItem.findMany({
      where: { id: { in: foodIds } },
      include: { seller: true },
    });

    if (foods.length !== new Set(foodIds).size) {
      return res.status(400).json({ error: "One or more selected foods were not found" });
    }

    const foodMap = new Map(foods.map((f) => [f.id, f]));
    const sellerIds = new Set(foods.map((food) => food.sellerId).filter(Boolean));
    if (foods.some((food) => !food.sellerId) || sellerIds.size !== 1) {
      return res.status(400).json({
        error: "An order can only contain available items from one seller.",
      });
    }

    for (const item of items) {
      const food = foodMap.get(item.foodId);
      if (food.isAvailable === false) {
        return res.status(400).json({ error: `${food.name} is currently unavailable` });
      }
    }

    const primaryFood = foodMap.get(items[0].foodId);
    const seller = primaryFood.seller;
    if (
      !seller ||
      !seller.isApproved ||
      !seller.isOpen ||
      seller.subscriptionExpiry <= new Date()
    ) {
      return res.status(400).json({ error: "This seller is currently unavailable." });
    }

    const sellerId = primaryFood?.sellerId || null;
    const sellerName = primaryFood?.seller?.businessName || null;
    let deliveryRegion = null;
    if (parsed.data.deliveryRegionId) {
      deliveryRegion = await prisma.deliveryRegion.findFirst({
        where: {
          id: parsed.data.deliveryRegionId,
          sellerId,
          isActive: true,
        },
      });
      if (!deliveryRegion) {
        return res.status(400).json({ error: "Select an active delivery place for this seller." });
      }
    }
    const deliveryFee = Number(deliveryRegion?.deliveryFee ?? seller.deliveryFee ?? 15);
    const deliveryCampus =
      deliveryRegion?.name || parsed.data.deliveryCampus || primaryFood?.seller?.campus || null;

    const itemsSubtotal = items.reduce((sum, item) => {
      const food = foodMap.get(item.foodId);
      return sum + (food ? Number(food.price) * item.quantity : 0);
    }, 0);
    const totalAmount = itemsSubtotal + deliveryFee;

    const deliveryLat = parsed.data.deliveryLat ?? deliveryAddress?.lat ?? 12.603;
    const deliveryLng = parsed.data.deliveryLng ?? deliveryAddress?.lng ?? 37.4521;
    const deliveryAddr =
      parsed.data.deliveryAddr ??
      deliveryAddress?.address ??
      deliveryAddress?.addr ??
      "";

    const itemsSnapshot = items.map((i) => {
      const food = foodMap.get(i.foodId);
      return {
        foodId: i.foodId,
        quantity: i.quantity,
        name: food.name,
        price: Number(food.price),
        imageUrl: food.imageUrl || null,
      };
    });

    const order = await prisma.order.create({
      data: {
        customerId: req.user.id,
        sellerId,
        ...(deliveryRegion && { deliveryRegionId: deliveryRegion.id }),
        sellerName,
        deliveryCampus,
        deliveryFee,
        items: itemsSnapshot,
        totalAmount,
        deliveryLat,
        deliveryLng,
        deliveryAddr,
        status: "pending",
        paymentMethod: paymentMethod || "cash",
        paymentStatus: "pending",
        notes: notes ?? null,
      },
      include: { courier: true, customer: true, seller: true },
    });

    notifyAdmins(req, {
      type: "order_created",
      orderId: order.id,
      status: order.status,
      title: "New order received",
      message: `${order.customer?.name || "A customer"} placed an order${order.sellerName ? ` for ${order.sellerName}` : ""}.`,
    });

    const enrichedItems = await enrichItems(order.items);
    return res.json({
      success: true,
      data: transformOrder(order, enrichedItems),
    });
  } catch (e) {
    console.error("createOrder error:", e);
    return res.status(500).json({ error: "Failed to create order" });
  }
};

// ═══════════════════════════════════════════
// LIST MINE
// ═══════════════════════════════════════════
exports.listMine = async (req, res) => {
  try {
    const role = (req.user.role || "").toLowerCase();
    const isDelivery = role === "courier" || role === "rider";
    const where = isDelivery
      ? { courierId: req.user.id }
      : { customerId: req.user.id };

    const orders = await prisma.order.findMany({
      where,
      include: { courier: true, customer: true, seller: true },
      orderBy: { createdAt: "desc" },
    });

    const data = await Promise.all(
      orders.map(async (o) => transformOrder(o, await enrichItems(o.items)))
    );
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    console.error("listMine error:", e);
    res.status(500).json({ success: false, message: "Failed to load orders" });
  }
};

// ═══════════════════════════════════════════
// LIST SELLER ORDERS
// ═══════════════════════════════════════════
exports.listSellerOrders = async (req, res) => {
  try {
    const sellerProfile = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!sellerProfile) {
      return res.json({ success: true, count: 0, data: [] });
    }

    const orders = await prisma.order.findMany({
      where: { sellerId: sellerProfile.id },
      include: { courier: true, customer: true, seller: true },
      orderBy: { createdAt: "desc" },
    });

    const data = await Promise.all(
      orders.map(async (o) => transformOrder(o, await enrichItems(o.items)))
    );
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    console.error("listSellerOrders error:", e);
    res.status(500).json({ success: false, message: "Failed to load seller orders" });
  }
};

// ═══════════════════════════════════════════
// LIST PENDING
// ═══════════════════════════════════════════
exports.listPending = async (_req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        courierId: null,
        status: { in: ["approved", "preparing", "ready_for_pickup"] },
      },
      include: { customer: true, seller: true },
      orderBy: { createdAt: "desc" },
    });

    const data = await Promise.all(
      orders.map(async (o) => transformOrder(o, await enrichItems(o.items)))
    );
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    console.error("listPending error:", e);
    res.status(500).json({ success: false, message: "Failed to load pending orders" });
  }
};

// ═══════════════════════════════════════════
// LIST ALL
// ═══════════════════════════════════════════
exports.listAll = async (req, res) => {
  try {
    const { status } = req.query;
    const where = {};
    if (status) {
      const s = String(status).toLowerCase();
      if (!VALID_STATUSES.includes(s)) {
        return res.status(400).json({ success: false, message: "Invalid status filter" });
      }
      where.status = s;
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        courier: { select: { id: true, name: true, phone: true } },
        customer: { select: { id: true, name: true, email: true, phone: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const data = await Promise.all(
      orders.map(async (o) => transformOrder(o, await enrichItems(o.items)))
    );
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    console.error("listAll error:", e);
    res.status(500).json({ success: false, message: e.message });
  }
};

// ═══════════════════════════════════════════
// STATS
// ═══════════════════════════════════════════
exports.getStats = async (_req, res) => {
  try {
    const todayStart = new Date(new Date().setHours(0, 0, 0, 0));

    const [
      totalOrders, pending, approved, rejected, preparing, pickedUp, onTheWay,
      delivered, cancelled, revenueAgg, todayOrders, todayRevenueAgg,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: "pending" } }),
      prisma.order.count({ where: { status: "approved" } }),
      prisma.order.count({ where: { status: "rejected" } }),
      prisma.order.count({ where: { status: "preparing" } }),
      prisma.order.count({ where: { status: "picked_up" } }),
      prisma.order.count({ where: { status: "on_the_way" } }),
      prisma.order.count({ where: { status: "delivered" } }),
      prisma.order.count({ where: { status: "cancelled" } }),
      prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { status: { in: ["approved", "preparing", "picked_up", "on_the_way", "delivered"] } },
      }),
      prisma.order.count({ where: { createdAt: { gte: todayStart } } }),
      prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: {
          createdAt: { gte: todayStart },
          status: { in: ["approved", "preparing", "picked_up", "on_the_way", "delivered"] },
        },
      }),
    ]);

    res.json({
      success: true,
      data: {
        totalOrders, pending, approved, rejected, preparing, pickedUp, onTheWay, delivered, cancelled,
        revenue: revenueAgg._sum.totalAmount || 0,
        todayOrders,
        todayRevenue: todayRevenueAgg._sum.totalAmount || 0,
      },
    });
  } catch (e) {
    console.error("getStats error:", e);
    res.status(500).json({ error: "Failed to load stats" });
  }
};

// ═══════════════════════════════════════════
// GET BY ID
// ═══════════════════════════════════════════
exports.getById = async (req, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { courier: true, customer: true },
    });
    if (!order) return res.status(404).json({ error: "Not found" });

    const role = (req.user.role || "").toLowerCase();
    const isOwner = order.customerId === req.user.id;
    const isCourier = order.courierId === req.user.id;
    const isSeller = role === "seller" &&
      (await prisma.sellerProfile.findUnique({ where: { userId: req.user.id }, select: { id: true } }))
        ?.id === order.sellerId;
    const isAdmin = role === "admin";

    if (!isOwner && !isCourier && !isSeller && !isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const enrichedItems = await enrichItems(order.items);
    res.json({ success: true, data: transformOrder(order, enrichedItems) });
  } catch (e) {
    console.error("getById error:", e);
    res.status(500).json({ error: "Failed to load order" });
  }
};

// ═══════════════════════════════════════════
// ACCEPT
// ═══════════════════════════════════════════
exports.accept = async (req, res) => {
  const role = (req.user.role || "").toLowerCase();
  if (role !== "courier" && role !== "rider") {
    return res.status(403).json({ error: "Couriers/riders only" });
  }
  try {
    const existing = await prisma.order.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) return res.status(404).json({ error: "Not found" });

    if (!["approved", "preparing", "ready_for_pickup"].includes(existing.status)) {
      return res.status(400).json({ error: "Only approved or ready orders can be accepted" });
    }
    if (existing.courierId && existing.courierId !== req.user.id) {
      return res.status(409).json({ error: "Order already taken" });
    }

    if (!existing.courierId) {
      const claimed = await prisma.order.updateMany({
        where: {
          id: req.params.id,
          courierId: null,
          status: { in: ["approved", "preparing", "ready_for_pickup"] },
        },
        data: { courierId: req.user.id, status: "picked_up" },
      });
      if (claimed.count === 0) {
        const current = await prisma.order.findUnique({
          where: { id: req.params.id },
          select: { courierId: true },
        });
        if (!current || current.courierId !== req.user.id) {
          return res.status(409).json({ error: "Order was accepted by another courier" });
        }
      }
    } else {
      await prisma.order.update({
        where: { id: req.params.id },
        data: { status: "picked_up" },
      });
    }

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { courier: true, customer: true, seller: true },
    });

    const enrichedItems = await enrichItems(order.items);
    res.json({ success: true, data: transformOrder(order, enrichedItems) });
  } catch (e) {
    console.error("accept error:", e);
    res.status(500).json({ error: "Failed to accept order" });
  }
};

// ═══════════════════════════════════════════
// UPDATE STATUS
// ═══════════════════════════════════════════
exports.updateStatus = async (req, res) => {
  const role = (req.user.role || "").toLowerCase();
  const isDelivery = role === "courier" || role === "rider";
  const isSeller = role === "seller";
  if (role !== "admin" && !isDelivery && !isSeller) {
    return res.status(403).json({ error: "Admin, seller, courier, or rider only" });
  }

  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid status",
      allowed: VALID_STATUSES,
    });
  }

  const newStatus = parsed.data.status.toLowerCase();

  try {
    const existing = await prisma.order.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) return res.status(404).json({ error: "Not found" });

    if (isSeller) {
      const sellerProfile = await prisma.sellerProfile.findUnique({
        where: { userId: req.user.id },
      });
      if (!sellerProfile || existing.sellerId !== sellerProfile.id) {
        return res.status(403).json({ error: "Not your store order" });
      }
      const sellerAllowed = ["approved", "preparing", "ready_for_pickup", "rejected", "cancelled"];
      if (!sellerAllowed.includes(newStatus)) {
        return res.status(403).json({
          error: `Sellers can only set: ${sellerAllowed.join(", ")}`,
        });
      }
    } else if (isDelivery) {
      if (existing.courierId && existing.courierId !== req.user.id) {
        return res.status(403).json({ error: "Not assigned to this order" });
      }
      if (!existing.courierId) {
        return res.status(409).json({ error: "Accept the order before updating its delivery status" });
      }
      const courierAllowed = ["picked_up", "on_the_way", "delivered"];
      if (!courierAllowed.includes(newStatus)) {
        return res.status(403).json({
          error: `Couriers can only set: ${courierAllowed.join(", ")}`,
        });
      }
    }

    if (existing.status === newStatus) {
      return res.status(400).json({ error: `Order is already ${newStatus}` });
    }

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: {
        status: newStatus,
      },
      include: { courier: true, customer: true, seller: true },
    });

    notifyAdmins(req, {
      type: "order_status_changed",
      orderId: order.id,
      status: order.status,
      title: "Order status updated",
      message: `Order #${order.id.slice(-8).toUpperCase()} is now ${newStatus.replaceAll("_", " ")}.`,
    });

    req.app.get("io")?.to(`order_${order.id}`).emit("order_status_changed", {
      order_id: order.id,
      status: order.status,
      timestamp: Date.now(),
    });

    const statusMessage = STATUS_MESSAGES[order.status] ||
      `Your order is now ${order.status.replaceAll("_", " ")}.`;
    await sendPush(order.customerId, "Order Update", statusMessage, {
      order_id: order.id,
      status: order.status,
    });

    const enrichedItems = await enrichItems(order.items);
    res.json({ success: true, data: transformOrder(order, enrichedItems) });
  } catch (e) {
    console.error("updateStatus error:", e);
    res.status(500).json({ error: "Failed to update status" });
  }
};

// ═══════════════════════════════════════════
// DELETE ORDER (UPDATED)
// ═══════════════════════════════════════════
exports.deleteOrder = async (req, res) => {
  try {
    const existing = await prisma.order.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) return res.status(404).json({ error: "Not found" });

    const role = (req.user.role || "").toLowerCase();
    const isAdmin = role === "admin";
    const isOwner = existing.customerId === req.user.id;

    // ✅ ALLOW ADMIN OR OWNER (IF PENDING)
    if (!isAdmin) {
      if (!isOwner) {
        return res.status(403).json({ error: "Unauthorized" });
      }
      if (existing.status !== "pending") {
        return res.status(400).json({ error: "You can only cancel pending orders." });
      }
    }

    await prisma.order.delete({ where: { id: req.params.id } });

    res.json({ success: true, message: "Order deleted successfully" });
  } catch (e) {
    console.error("deleteOrder error:", e);
    res.status(500).json({ error: "Failed to delete order" });
  }
};
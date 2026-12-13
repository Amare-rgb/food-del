const { z } = require("zod");
const { prisma } = require("../lib/prisma");

const deliveryAddressSchema = z.object({
  address: z.string().max(500).optional(),
  addr: z.string().max(500).optional(),
  campus: z.string().max(100).optional(),
  dormBlock: z.string().max(100).optional(),
  dormRoom: z.string().max(100).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
}).optional();

// ═══════════════════════════════════════════
// VALIDATION SCHEMAS
// ═══════════════════════════════════════════

const createSchema = z.object({
  items: z
    .array(
      z.object({
        foodId: z.string().min(1),
        quantity: z.number().int().positive().max(100),
      })
    )
    .min(1, "At least one item is required")
    .max(50),
  paymentMethod: z.string().trim().max(30).optional(),
  notes: z.string().max(2000).optional(),
  deliveryAddress: deliveryAddressSchema,
  deliveryLat: z.number().min(-90).max(90).optional(),
  deliveryLng: z.number().min(-180).max(180).optional(),
  deliveryAddr: z.string().max(500).optional(),
  totalAmount: z.number().positive().optional(),
  campus: z.string().max(100).optional(),
  dormBlock: z.string().max(100).optional(),
  dormRoom: z.string().max(100).optional(),
}).superRefine((data, ctx) => {
  const lat = data.deliveryLat ?? data.deliveryAddress?.lat;
  const lng = data.deliveryLng ?? data.deliveryAddress?.lng;
  if ((lat === undefined) !== (lng === undefined)) {
    ctx.addIssue({
      code: "custom",
      message: "Delivery latitude and longitude must be provided together",
      path: ["deliveryAddress"],
    });
  }
});

const statusSchema = z.object({
  status: z.enum([
    "pending", "approved", "rejected", "preparing", "ready_for_pickup", "picked_up", "on_the_way", "out_for_delivery", "delivered", "cancelled",
    "PENDING", "APPROVED", "REJECTED", "PREPARING", "READY_FOR_PICKUP", "PICKED_UP", "ON_THE_WAY", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED",
  ]),
});

const VALID_STATUSES = [
  "pending", "approved", "rejected", "preparing", "ready_for_pickup", "picked_up", "on_the_way", "out_for_delivery", "delivered", "cancelled",
];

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
    const storedPrice = Number(i.price);
    const price = Number.isFinite(storedPrice)
      ? storedPrice
      : food
        ? Number(food.price)
        : 0;
    const quantity = Number(i.quantity) || 0;
    return {
      foodId: i.foodId,
      quantity,
      name: i.name || food?.name || "Item",
      price,
      imageUrl: i.imageUrl || food?.imageUrl || null,
      lineTotal: price * quantity,
    };
  });
}

const transformOrder = (o, enrichedItems) => ({
  id: o.id,
  _id: o.id,
  customerId: o.customerId,
  courierId: o.courierId,
  courier: o.courier || null,
  customer: o.customer || null,
  user: o.customer || null,
  sellerId: o.sellerId || null,
  sellerName: o.seller?.businessName || null,
  seller: o.seller || null,
  campus: o.campus || o.seller?.campus || null,
  dormBlock: o.dormBlock || null,
  dormRoom: o.dormRoom || null,
  deliveryFee: Number(o.deliveryFee || 0),
  cashToCollect: Number(o.totalAmount || 0) + Number(o.deliveryFee || 0),
  amountDue: Number(o.totalAmount || 0) + Number(o.deliveryFee || 0),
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
    const deliveryLat = parsed.data.deliveryLat ?? deliveryAddress?.lat ?? null;
    const deliveryLng = parsed.data.deliveryLng ?? deliveryAddress?.lng ?? null;
    if ((deliveryLat === null) !== (deliveryLng === null)) {
      return res.status(400).json({
        success: false,
        message: "Delivery latitude and longitude must be provided together",
      });
    }
    const foodIds = items.map((i) => i.foodId);
    const foods = await prisma.menuItem.findMany({
      where: { id: { in: foodIds } },
    });

    if (foods.length === 0) {
      return res.status(400).json({ error: "No valid food items found" });
    }

    const foodMap = new Map(foods.map((f) => [f.id, f]));
    const sellerIds = [...new Set(foods.map((food) => food.sellerId).filter(Boolean))];
    if (sellerIds.length > 1) {
      return res.status(400).json({
        success: false,
        message: "Please place separate orders for products from different sellers",
      });
    }
    if (sellerIds.length && foods.some((food) => !food.sellerId)) {
      return res.status(400).json({
        success: false,
        message: "Please place separate orders for products from different sellers",
      });
    }
    const seller = sellerIds.length
      ? await prisma.sellerProfile.findUnique({ where: { id: sellerIds[0] } })
      : null;
    if (sellerIds.length && (
      !seller ||
      !seller.isApproved ||
      !seller.isOpen ||
      seller.subscriptionExpiry <= new Date()
    )) {
      return res.status(409).json({
        success: false,
        message: "This seller is not currently accepting orders",
      });
    }
    for (const item of items) {
      const food = foodMap.get(item.foodId);
      if (!food) {
        return res.status(400).json({ error: `Food ${item.foodId} not found` });
      }
      if (food.isAvailable === false) {
        return res.status(400).json({ error: `${food.name} is currently unavailable` });
      }
      if (food.inStock === false) {
        return res.status(400).json({ error: `${food.name} is out of stock` });
      }
    }

    const totalAmount = items.reduce((sum, item) => {
      const food = foodMap.get(item.foodId);
      return sum + (food ? Number(food.price) * item.quantity : 0);
    }, 0);

    const deliveryAddr =
      parsed.data.deliveryAddr ??
      deliveryAddress?.address ??
      deliveryAddress?.addr ??
      "";
    const campus = parsed.data.campus ?? deliveryAddress?.campus ?? seller?.campus ?? null;
    const dormBlock = parsed.data.dormBlock ?? deliveryAddress?.dormBlock ?? null;
    const dormRoom = parsed.data.dormRoom ?? deliveryAddress?.dormRoom ?? null;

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
        sellerId: seller?.id || null,
        items: itemsSnapshot,
        orderItems: {
          create: itemsSnapshot.map((item) => ({
            menuItemId: item.foodId,
            quantity: item.quantity,
            price: item.price,
            name: item.name,
            imageUrl: item.imageUrl,
          })),
        },
        totalAmount,
        deliveryFee: Number(seller?.deliveryFee || 0),
        deliveryLat,
        deliveryLng,
        deliveryAddr,
        campus,
        dormBlock,
        dormRoom,
        status: "pending",
        paymentMethod: paymentMethod || "cash",
        paymentStatus: "pending",
        notes: notes ?? null,
      },
      include: { courier: true, customer: true, seller: true },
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
// LIST PENDING
// ═══════════════════════════════════════════
exports.listPending = async (req, res) => {
  try {
    const role = String(req.user.role || "").toLowerCase();
    const rider = role === "admin"
      ? null
      : await prisma.user.findUnique({
          where: { id: req.user.id },
          select: { campus: true },
        });
    const campus = rider?.campus;
    const campusFilter = campus && role !== "admin"
      ? {
          OR: [
            { campus },
            { campus: null, seller: { is: { campus } } },
          ],
        }
      : {};
    const orders = await prisma.order.findMany({
      where: {
        courierId: null,
        status: "ready_for_pickup",
        ...campusFilter,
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
        seller: { select: { id: true, businessName: true, campus: true } },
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
      include: { courier: true, customer: true, seller: true },
    });
    if (!order) return res.status(404).json({ error: "Not found" });

    const role = (req.user.role || "").toLowerCase();
    const isOwner = order.customerId === req.user.id;
    const isCourier = order.courierId === req.user.id;
    const isAdmin = role === "admin";
    const sellerProfile = role === "seller"
      ? await prisma.sellerProfile.findUnique({ where: { userId: req.user.id }, select: { id: true } })
      : null;
    const isSeller = Boolean(sellerProfile && order.sellerId === sellerProfile.id);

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

    if (existing.status !== "ready_for_pickup") {
      return res.status(400).json({ error: "Only orders ready for pickup can be accepted" });
    }
    const claimed = await prisma.order.updateMany({
      where: { id: req.params.id, courierId: null, status: "ready_for_pickup" },
      data: {
        courierId: req.user.id,
        status: "picked_up",
      },
    });
    if (claimed.count !== 1) {
      return res.status(409).json({ error: "Order is no longer available for pickup" });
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
      const seller = await prisma.sellerProfile.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      });
      if (!seller || existing.sellerId !== seller.id) {
        return res.status(403).json({ error: "Not assigned to this seller" });
      }
      if (!["preparing", "ready_for_pickup", "rejected"].includes(newStatus)) {
        return res.status(403).json({ error: "Sellers can only prepare, ready, or reject orders" });
      }
    }

    if (isDelivery) {
      if (existing.courierId !== req.user.id) {
        return res.status(403).json({ error: "Not assigned to this order" });
      }
      const courierAllowed = ["on_the_way", "out_for_delivery", "delivered"];
      if (!courierAllowed.includes(newStatus)) {
        return res.status(403).json({
          error: `Couriers can only set: ${courierAllowed.join(", ")}`,
        });
      }
    }

    if (existing.status === newStatus) {
      return res.status(400).json({ error: `Order is already ${newStatus}` });
    }
    if (newStatus === "cancelled" && existing.paymentStatus === "paid") {
      return res.status(409).json({ error: "Paid orders cannot be cancelled automatically" });
    }
    if (
      newStatus === "cancelled" &&
      existing.paymentMethod === "chapa" &&
      existing.txRef &&
      existing.paymentStatus === "pending"
    ) {
      return res.status(409).json({ error: "Payment is still processing; verify the payment before cancelling" });
    }

    const allowedTransitions = {
      pending: ["approved", "preparing", "rejected", "cancelled"],
      approved: ["preparing", "rejected", "cancelled"],
      preparing: ["ready_for_pickup", "rejected", "cancelled"],
      ready_for_pickup: ["picked_up", "cancelled"],
      picked_up: ["on_the_way", "out_for_delivery", "delivered"],
      on_the_way: ["out_for_delivery", "delivered"],
      out_for_delivery: ["delivered"],
      rejected: [],
      delivered: [],
      cancelled: [],
    };
    if (!allowedTransitions[existing.status]?.includes(newStatus)) {
      return res.status(409).json({
        error: `Cannot transition order from ${existing.status} to ${newStatus}`,
      });
    }

    const statusFilter = { id: req.params.id, status: existing.status };
    if (newStatus === "cancelled") {
      statusFilter.OR = [
        { paymentStatus: null },
        { paymentStatus: { not: "paid" } },
      ];
      statusFilter.AND = [{
        OR: [
          { txRef: null },
          { paymentStatus: "failed" },
        ],
      }];
    }
    const updated = await prisma.order.updateMany({
      where: statusFilter,
      data: { status: newStatus },
    });
    if (updated.count !== 1) {
      return res.status(409).json({ error: "Order status changed; reload and try again" });
    }

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { courier: true, customer: true, seller: true },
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

    // Customers may cancel only their own pending orders; admins may cancel active orders.
    if (!isAdmin) {
      if (!isOwner) {
        return res.status(403).json({ error: "Unauthorized" });
      }
      if (existing.status !== "pending") {
        return res.status(400).json({ error: "You can only cancel pending orders." });
      }
    }

    if (existing.paymentStatus === "paid") {
      return res.status(409).json({
        success: false,
        error: "Paid orders cannot be cancelled automatically",
      });
    }
    if (
      existing.paymentMethod === "chapa" &&
      existing.txRef &&
      existing.paymentStatus === "pending"
    ) {
      return res.status(409).json({
        success: false,
        error: "Payment is still processing; verify the payment before cancelling",
      });
    }
    if (existing.status === "delivered" || existing.status === "rejected" || existing.status === "cancelled") {
      return res.status(409).json({
        success: false,
        error: `A ${existing.status} order cannot be cancelled`,
      });
    }

    const cancelled = await prisma.order.updateMany({
      where: {
        id: req.params.id,
        status: existing.status,
        OR: [
          { paymentStatus: null },
          { paymentStatus: { not: "paid" } },
        ],
        AND: [
          {
            OR: [
              { txRef: null },
              { paymentStatus: "failed" },
            ],
          },
        ],
      },
      data: { status: "cancelled" },
    });
    if (cancelled.count !== 1) {
      return res.status(409).json({ success: false, error: "Order status changed; reload and try again" });
    }

    res.json({ success: true, message: "Order cancelled successfully" });
  } catch (e) {
    console.error("deleteOrder error:", e);
    res.status(500).json({ error: "Failed to delete order" });
  }
};
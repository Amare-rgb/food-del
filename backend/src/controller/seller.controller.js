const bcrypt = require("bcryptjs");
const { z } = require("zod");
const { prisma } = require("../lib/prisma");

const createSellerSchema = z.object({
  ownerName: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6),
  businessName: z.string().min(2).max(100),
  category: z.string().min(2).max(50),
  campus: z.string().min(2).max(50),
  landmark: z.string().optional(),
  operatingHours: z.string().optional(),
  phone: z.string().min(9),
  payoutPhone: z.string().optional(),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  bannerUrl: z.string().optional(),
  deliveryTime: z.string().optional(),
  deliveryFee: z.number().nonnegative().optional(),
  subscriptionDays: z.number().int().positive().optional(),
  isApproved: z.boolean().optional(),
});

const sanitizeSeller = (s) => ({
  id: s.id,
  _id: s.id,
  userId: s.userId,
  ownerName: s.ownerName || s.user?.name || undefined,
  ownerEmail: s.user?.email || undefined,
  businessName: s.businessName,
  category: s.category,
  campus: s.campus,
  landmark: s.landmark || undefined,
  operatingHours: s.operatingHours || "07:30 AM - 09:30 PM",
  phone: s.phone,
  payoutPhone: s.payoutPhone || s.phone,
  description: s.description || undefined,
  imageUrl: s.imageUrl || undefined,
  bannerUrl: s.bannerUrl || s.imageUrl || undefined,
  rating: Number(s.rating ?? 5.0),
  deliveryTime: s.deliveryTime || "15-20 mins",
  deliveryFee: Number(s.deliveryFee ?? 15),
  isOpen: Boolean(s.isOpen),
  isApproved: Boolean(s.isApproved),
  subscriptionPlan: s.subscriptionPlan || "Monthly",
  subscriptionExpiry:
    s.subscriptionExpiry instanceof Date
      ? s.subscriptionExpiry.toISOString()
      : s.subscriptionExpiry,
  createdAt: s.createdAt,
  updatedAt: s.updatedAt,
});

// Public: approved & unexpired sellers only
exports.listPublicSellers = async (_req, res) => {
  try {
    const sellers = await prisma.sellerProfile.findMany({
      where: {
        isApproved: true,
        subscriptionExpiry: { gt: new Date() },
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: sellers.map(sanitizeSeller) });
  } catch (e) {
    console.error("listPublicSellers error:", e);
    res.status(500).json({ success: false, message: "Failed to load sellers" });
  }
};

// Admin: all sellers regardless of approval or expiry
exports.listAllSellers = async (_req, res) => {
  try {
    const sellers = await prisma.sellerProfile.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: sellers.map(sanitizeSeller) });
  } catch (e) {
    console.error("listAllSellers error:", e);
    res.status(500).json({ success: false, message: "Failed to load sellers" });
  }
};

// Seller: current logged-in seller profile
exports.getMySellerProfile = async (req, res) => {
  try {
    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });
    if (!seller) {
      return res.status(404).json({ success: false, message: "Seller profile not found" });
    }
    res.json({ success: true, data: sanitizeSeller(seller) });
  } catch (e) {
    console.error("getMySellerProfile error:", e);
    res.status(500).json({ success: false, message: "Failed to load seller profile" });
  }
};

// Admin: create seller user + SellerProfile atomically
exports.createSeller = async (req, res) => {
  const parsed = createSellerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid seller details",
      errors: parsed.error.flatten(),
    });
  }

  const d = parsed.data;
  const normalizedEmail = d.email.toLowerCase().trim();
  const days = Math.max(1, d.subscriptionDays ?? 30);

  try {
    const exists = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (exists) {
      return res.status(409).json({ success: false, message: "Email already in use" });
    }

    const passwordHash = await bcrypt.hash(d.password, 10);
    const expiry = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: d.ownerName.trim(),
          email: normalizedEmail,
          password: passwordHash,
          phone: d.phone.trim(),
          role: "seller",
          campus: d.campus,
        },
      });

      const seller = await tx.sellerProfile.create({
        data: {
          userId: user.id,
          ownerName: d.ownerName.trim(),
          businessName: d.businessName.trim(),
          category: d.category,
          campus: d.campus,
          landmark: d.landmark?.trim() || null,
          operatingHours: d.operatingHours?.trim() || "07:30 AM - 09:30 PM",
          phone: d.phone.trim(),
          payoutPhone: d.payoutPhone?.trim() || d.phone.trim(),
          description: d.description?.trim() || null,
          imageUrl: d.imageUrl?.trim() || null,
          bannerUrl: d.bannerUrl?.trim() || d.imageUrl?.trim() || null,
          deliveryTime: d.deliveryTime || "15-20 mins",
          deliveryFee: d.deliveryFee ?? 15,
          isOpen: true,
          isApproved: d.isApproved ?? true,
          subscriptionPlan: days >= 90 ? "Quarterly" : "Monthly",
          subscriptionExpiry: expiry,
          deliveryRegions: {
            create: {
              name: d.campus.trim(),
              description: "Default delivery location",
              deliveryFee: d.deliveryFee ?? 15,
            },
          },
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      });

      return seller;
    });

    res.status(201).json({ success: true, data: sanitizeSeller(created) });
  } catch (e) {
    console.error("createSeller error:", e);
    res.status(500).json({ success: false, message: "Failed to create seller" });
  }
};

// Seller: update own store settings or renew subscription
exports.updateMySellerProfile = async (req, res) => {
  try {
    const existing = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Seller profile not found" });
    }

    const {
      isOpen,
      phone,
      payoutPhone,
      operatingHours,
      deliveryTime,
      deliveryFee,
      description,
      landmark,
      imageUrl,
      renewDays,
      subscriptionPlan,
    } = req.body || {};

    let nextExpiry;
    if (typeof renewDays === "number" && renewDays > 0) {
      const baseMs = Math.max(Date.now(), new Date(existing.subscriptionExpiry).getTime());
      nextExpiry = new Date(baseMs + renewDays * 24 * 60 * 60 * 1000);
    }

    const updated = await prisma.sellerProfile.update({
      where: { id: existing.id },
      data: {
        ...(typeof isOpen === "boolean" && { isOpen }),
        ...(phone !== undefined && { phone: String(phone).trim() }),
        ...(payoutPhone !== undefined && { payoutPhone: String(payoutPhone).trim() }),
        ...(operatingHours !== undefined && { operatingHours: String(operatingHours).trim() }),
        ...(deliveryTime !== undefined && { deliveryTime: String(deliveryTime).trim() }),
        ...(deliveryFee !== undefined && { deliveryFee: Number(deliveryFee) }),
        ...(description !== undefined && { description: description ? String(description).trim() : null }),
        ...(landmark !== undefined && { landmark: landmark ? String(landmark).trim() : null }),
        ...(imageUrl !== undefined && {
          imageUrl: imageUrl ? String(imageUrl).trim() : null,
          bannerUrl: imageUrl ? String(imageUrl).trim() : null,
        }),
        ...(subscriptionPlan !== undefined && { subscriptionPlan }),
        ...(nextExpiry && { subscriptionExpiry: nextExpiry }),
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    res.json({ success: true, data: sanitizeSeller(updated) });
  } catch (e) {
    console.error("updateMySellerProfile error:", e);
    res.status(500).json({ success: false, message: "Failed to update seller profile" });
  }
};

// Admin: approve or extend subscription / toggle seller
exports.updateSellerByAdmin = async (req, res) => {
  try {
    const existing = await prisma.sellerProfile.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Seller not found" });
    }

    const { isApproved, isOpen, extendDays, subscriptionPlan } = req.body || {};
    let nextExpiry;
    if (typeof extendDays === "number" && extendDays > 0) {
      const baseMs =
        !existing.isApproved && isApproved === true
          ? Date.now()
          : Math.max(Date.now(), new Date(existing.subscriptionExpiry).getTime());
      nextExpiry = new Date(baseMs + extendDays * 24 * 60 * 60 * 1000);
    }

    const updated = await prisma.sellerProfile.update({
      where: { id: existing.id },
      data: {
        ...(typeof isApproved === "boolean" && { isApproved }),
        ...(typeof isOpen === "boolean" && { isOpen }),
        ...(subscriptionPlan !== undefined && { subscriptionPlan }),
        ...(nextExpiry && { subscriptionExpiry: nextExpiry }),
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    res.json({ success: true, data: sanitizeSeller(updated) });
  } catch (e) {
    console.error("updateSellerByAdmin error:", e);
    res.status(500).json({ success: false, message: "Failed to update seller" });
  }
};

// Admin: remove a seller profile while preserving the owner's account and order history.
exports.deleteSellerByAdmin = async (req, res) => {
  try {
    const existing = await prisma.sellerProfile.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Seller not found" });
    }

    await prisma.$transaction([
      prisma.menuItem.updateMany({
        where: { sellerId: existing.id },
        data: { sellerId: null, isAvailable: false },
      }),
      prisma.sellerProfile.delete({
        where: { id: existing.id },
      }),
      prisma.user.update({
        where: { id: existing.userId },
        data: { role: "customer" },
      }),
    ]);

    return res.json({
      success: true,
      message: "Seller removed; menu items were unpublished and the owner account was changed to customer.",
      id: existing.id,
    });
  } catch (error) {
    console.error("deleteSellerByAdmin error:", error);
    return res.status(500).json({ success: false, message: "Failed to remove seller" });
  }
};

const { z } = require("zod");
const { prisma } = require("../lib/prisma");

const regionSchema = z.object({
  sellerId: z.string().min(1).optional(),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(250).optional().nullable(),
  deliveryFee: z.number().finite().nonnegative(),
  isActive: z.boolean().optional(),
});

function serialize(region) {
  return {
    ...region,
    deliveryFee: Number(region.deliveryFee),
  };
}

exports.listPublic = async (req, res) => {
  const sellerId = String(req.query.sellerId || "");
  if (!sellerId) {
    return res.status(400).json({ success: false, message: "sellerId is required" });
  }
  try {
    const regions = await prisma.deliveryRegion.findMany({
      where: { sellerId, isActive: true, seller: { isApproved: true, isOpen: true, subscriptionExpiry: { gt: new Date() } } },
      orderBy: { name: "asc" },
    });
    return res.json({ success: true, data: regions.map(serialize) });
  } catch (error) {
    console.error("listPublicDeliveryRegions error:", error);
    return res.status(500).json({ success: false, message: "Failed to load delivery places" });
  }
};

exports.listMine = async (req, res) => {
  try {
    const seller = await prisma.sellerProfile.findUnique({ where: { userId: req.user.id }, select: { id: true } });
    if (!seller) {
      return res.status(404).json({ success: false, message: "Seller profile not found" });
    }
    const regions = await prisma.deliveryRegion.findMany({
      where: { sellerId: seller.id },
      orderBy: { name: "asc" },
    });
    return res.json({ success: true, data: regions.map(serialize) });
  } catch (error) {
    console.error("listMyDeliveryRegions error:", error);
    return res.status(500).json({ success: false, message: "Failed to load delivery places" });
  }
};

exports.listAll = async (_req, res) => {
  try {
    const regions = await prisma.deliveryRegion.findMany({
      include: { seller: { select: { id: true, businessName: true, campus: true } } },
      orderBy: [{ seller: { businessName: "asc" } }, { name: "asc" }],
    });
    return res.json({ success: true, data: regions.map(serialize) });
  } catch (error) {
    console.error("listAllDeliveryRegions error:", error);
    return res.status(500).json({ success: false, message: "Failed to load delivery places" });
  }
};

exports.create = async (req, res) => {
  const parsed = regionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Invalid delivery place", errors: parsed.error.flatten() });
  }
  try {
    let sellerId = parsed.data.sellerId;
    if (req.user.role === "seller") {
      const seller = await prisma.sellerProfile.findUnique({ where: { userId: req.user.id }, select: { id: true } });
      if (!seller) return res.status(404).json({ success: false, message: "Seller profile not found" });
      sellerId = seller.id;
    }
    if (!sellerId) {
      return res.status(400).json({ success: false, message: "sellerId is required" });
    }
    const region = await prisma.deliveryRegion.create({
      data: {
        sellerId,
        name: parsed.data.name,
        description: parsed.data.description || null,
        deliveryFee: parsed.data.deliveryFee,
        isActive: parsed.data.isActive ?? true,
      },
    });
    return res.status(201).json({ success: true, data: serialize(region) });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ success: false, message: "That delivery place already exists for this seller" });
    }
    if (error.code === "P2003" || error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Seller not found" });
    }
    console.error("createDeliveryRegion error:", error);
    return res.status(500).json({ success: false, message: "Failed to create delivery place" });
  }
};

exports.update = async (req, res) => {
  const parsed = regionSchema.omit({ sellerId: true }).partial().safeParse(req.body);
  if (!parsed.success || Object.keys(req.body || {}).length === 0) {
    return res.status(400).json({ success: false, message: "Invalid delivery place update" });
  }
  try {
    const existing = await prisma.deliveryRegion.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, message: "Delivery place not found" });
    if (req.user.role === "seller") {
      const seller = await prisma.sellerProfile.findUnique({ where: { userId: req.user.id }, select: { id: true } });
      if (!seller || existing.sellerId !== seller.id) {
        return res.status(403).json({ success: false, message: "You can only manage your own delivery places" });
      }
    }
    const region = await prisma.deliveryRegion.update({
      where: { id: existing.id },
      data: parsed.data,
    });
    return res.json({ success: true, data: serialize(region) });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ success: false, message: "That delivery place already exists for this seller" });
    }
    console.error("updateDeliveryRegion error:", error);
    return res.status(500).json({ success: false, message: "Failed to update delivery place" });
  }
};

exports.remove = async (req, res) => {
  try {
    const existing = await prisma.deliveryRegion.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, message: "Delivery place not found" });
    if (req.user.role === "seller") {
      const seller = await prisma.sellerProfile.findUnique({ where: { userId: req.user.id }, select: { id: true } });
      if (!seller || existing.sellerId !== seller.id) {
        return res.status(403).json({ success: false, message: "You can only manage your own delivery places" });
      }
    }
    await prisma.deliveryRegion.delete({ where: { id: existing.id } });
    return res.json({ success: true, id: existing.id });
  } catch (error) {
    console.error("deleteDeliveryRegion error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete delivery place" });
  }
};

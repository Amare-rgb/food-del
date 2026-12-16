const { prisma } = require("../lib/prisma");
const cloudinary = require("cloudinary").v2;

const isPublicImageUrl = (value) => {
  if (!value) return true;
  try {
    return new URL(String(value)).protocol === "https:";
  } catch {
    return false;
  }
};

const resolveCategoryId = async (categoryId, categoryName) => {
  if (categoryId) return categoryId;
  const cleanName = String(categoryName || "Lunch").trim();
  const existing = await prisma.category.findFirst({
    where: { name: { equals: cleanName, mode: "insensitive" } },
  });
  if (existing) return existing.id;
  const created = await prisma.category.create({
    data: { name: cleanName },
  });
  return created.id;
};

const formatFood = (f) => ({
  id: f.id,
  name: f.name,
  description: f.description || "",
  price: Number(f.price),
  imageUrl: f.imageUrl || "",
  rating: Number(f.rating ?? 4.5),
  isPopular: Boolean(f.isPopular ?? false),
  isNew: Boolean(f.isNew ?? false),
  isMostSold: Boolean(f.isMostSold ?? false),
  isAvailable: Boolean(f.isAvailable ?? true),
  inStock: Boolean(f.isAvailable ?? true),
  categoryId: f.categoryId,
  category: f.category ? f.category.name : "",
  sellerId: f.sellerId || undefined,
  sellerName: f.seller?.businessName || undefined,
  sellerCampus: f.seller?.campus || undefined,
  createdAt: f.createdAt,
  updatedAt: f.updatedAt,
});

// ─────────────────────────────────────────────────────────────
// GET /api/foods
// ─────────────────────────────────────────────────────────────
const listFoods = async (where) => {
  const foods = await prisma.menuItem.findMany({
    where,
    include: { category: true, seller: true },
    orderBy: { createdAt: "desc" },
  });
  return foods.map(formatFood);
};

exports.getFoods = async (_req, res) => {
  try {
    const foods = await listFoods({
      isAvailable: true,
      sellerId: { not: null },
      seller: {
        is: {
          isApproved: true,
          isOpen: true,
          subscriptionExpiry: { gt: new Date() },
        },
      },
    });
    res.set("Cache-Control", "no-store");
    return res.status(200).json(foods);
  } catch (error) {
    console.error("❌ getFoods error:", error);
    return res.status(500).json({ error: "Failed to fetch foods" });
  }
};

exports.getAllFoods = async (_req, res) => {
  try {
    const foods = await listFoods({});
    res.set("Cache-Control", "no-store");
    return res.status(200).json(foods);
  } catch (error) {
    console.error("❌ getAllFoods error:", error);
    return res.status(500).json({ error: "Failed to fetch foods" });
  }
};

exports.getMyFoods = async (req, res) => {
  try {
    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
      select: { id: true },
    });
    if (!seller) {
      return res.status(404).json({ error: "Seller profile not found" });
    }

    const foods = await listFoods({ sellerId: seller.id });
    res.set("Cache-Control", "no-store");
    return res.status(200).json(foods);
  } catch (error) {
    console.error("❌ getMyFoods error:", error);
    return res.status(500).json({ error: "Failed to fetch seller foods" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/foods
// ─────────────────────────────────────────────────────────────
exports.createFood = async (req, res) => {
  try {
    const {
      name, description, price, categoryId, category, sellerId,
      rating, isPopular, isNew, isMostSold, isAvailable, inStock, imageUrl, imagePublicId
    } = req.body;

    const finalImageUrl = req.file ? req.file.path : imageUrl;
    const finalPublicId = req.file ? req.file.filename : imagePublicId;

    if (!isPublicImageUrl(finalImageUrl)) {
      return res.status(400).json({ error: "Food images must use a public HTTPS URL." });
    }

    if (!name || price === undefined) {
      return res.status(400).json({
        error: "name and price are required",
      });
    }

    let resolvedSellerId = sellerId || null;
    if (req.user?.role === "seller") {
      const sellerProfile = await prisma.sellerProfile.findUnique({
        where: { userId: req.user.id },
      });
      if (!sellerProfile) {
        return res.status(404).json({ error: "Seller profile not found" });
      }
      resolvedSellerId = sellerProfile.id;
    }

    const resolvedCategoryId = await resolveCategoryId(categoryId, category);
    const availableFlag =
      inStock !== undefined
        ? !(inStock === "false" || inStock === false)
        : !(isAvailable === "false" || isAvailable === false);

    const food = await prisma.menuItem.create({
      data: {
        name: String(name).trim(),
        description: description || "",
        price: Number(price),
        imageUrl: finalImageUrl || null,
        imagePublicId: finalPublicId || null,
        category: { connect: { id: resolvedCategoryId } },
        ...(resolvedSellerId && { seller: { connect: { id: resolvedSellerId } } }),
        rating: Number(rating ?? 4.8),
        isPopular: isPopular === "true" || isPopular === true,
        isNew: isNew === "true" || isNew === true,
        isMostSold: isMostSold === "true" || isMostSold === true,
        isAvailable: availableFlag,
      },
      include: { category: true, seller: true },
    });

    return res.status(201).json(formatFood(food));
  } catch (error) {
    console.error("❌ createFood error:", error);
    return res.status(500).json({ error: "Failed to create food" });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/foods/:id
// ─────────────────────────────────────────────────────────────
exports.updateFood = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name, description, price, categoryId, category,
      rating, isPopular, isNew, isMostSold, isAvailable, inStock, imageUrl, imagePublicId
    } = req.body;

    const existing = await prisma.menuItem.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: "Food not found" });
    }

    if (!req.file && imageUrl !== undefined && !isPublicImageUrl(imageUrl)) {
      return res.status(400).json({ error: "Food images must use a public HTTPS URL." });
    }

    if (req.user?.role === "seller") {
      const sellerProfile = await prisma.sellerProfile.findUnique({
        where: { userId: req.user.id },
      });
      if (!sellerProfile || existing.sellerId !== sellerProfile.id) {
        return res.status(403).json({ error: "Forbidden" });
      }
    }

    if (req.file && existing.imagePublicId) {
      try {
        await cloudinary.uploader.destroy(existing.imagePublicId);
      } catch (clErr) {
        console.warn("⚠️ Cloudinary delete old image failed:", clErr.message);
      }
    }

    const resolvedCatId =
      categoryId !== undefined
        ? categoryId
        : category !== undefined
        ? await resolveCategoryId(undefined, category)
        : undefined;

    const availableUpdate =
      inStock !== undefined
        ? !(inStock === "false" || inStock === false)
        : isAvailable !== undefined
        ? !(isAvailable === "false" || isAvailable === false)
        : undefined;

    const data = {
      ...(name !== undefined && { name: String(name).trim() }),
      ...(description !== undefined && { description }),
      ...(price !== undefined && { price: Number(price) }),
      ...(resolvedCatId !== undefined && { category: { connect: { id: resolvedCatId } } }),
      ...(rating !== undefined && { rating: Number(rating) }),
      ...(isPopular !== undefined && { isPopular: isPopular === "true" || isPopular === true }),
      ...(isNew !== undefined && { isNew: isNew === "true" || isNew === true }),
      ...(isMostSold !== undefined && { isMostSold: isMostSold === "true" || isMostSold === true }),
      ...(availableUpdate !== undefined && { isAvailable: availableUpdate }),
    };

    if (req.file) {
      data.imageUrl = req.file.path;
      data.imagePublicId = req.file.filename;
    } else if (imageUrl !== undefined) {
      data.imageUrl = imageUrl || null;
      if (imagePublicId !== undefined) {
        data.imagePublicId = imagePublicId;
      }
    }

    const updated = await prisma.menuItem.update({
      where: { id },
      data,
      include: { category: true, seller: true },
    });

    return res.status(200).json(formatFood(updated));
  } catch (error) {
    console.error("❌ updateFood error:", error);
    return res.status(500).json({ error: "Failed to update food" });
  }
};

// ─────────────────────────────────────────────────────────────
// POST /api/foods/upload
// ─────────────────────────────────────────────────────────────
exports.uploadFoodImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image file uploaded" });
    }

    if (!isPublicImageUrl(req.file.path)) {
      return res.status(502).json({ error: "Image storage did not return a public HTTPS URL." });
    }

    return res.status(200).json({
      message: "Uploaded to Cloudinary",
      imageUrl: req.file.path,
      publicId: req.file.filename,
      size: req.file.size,
      format: req.file.format || req.file.mimetype?.split("/")[1],
    });
  } catch (error) {
    console.error("❌ uploadFoodImage error:", error);
    return res.status(500).json({ error: "Failed to upload image" });
  }
};

// ─────────────────────────────────────────────────────────────
// DELETE /api/foods/:id
// ─────────────────────────────────────────────────────────────
exports.deleteFood = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await prisma.menuItem.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: "Food not found" });
    }

    if (req.user?.role === "seller") {
      const sellerProfile = await prisma.sellerProfile.findUnique({
        where: { userId: req.user.id },
      });
      if (!sellerProfile || existing.sellerId !== sellerProfile.id) {
        return res.status(403).json({ error: "Forbidden" });
      }
    }

    await prisma.$transaction(async (tx) => {
      // Orders retain their item/name/price snapshots in Order.items.
      await tx.orderItem.deleteMany({ where: { menuItemId: id } });
      await tx.menuItem.delete({ where: { id } });
    });

    if (existing.imagePublicId) {
      try {
        await cloudinary.uploader.destroy(existing.imagePublicId);
      } catch (clErr) {
        console.warn("⚠️ Cloudinary delete failed:", clErr.message);
      }
    }

    return res.status(200).json({ message: "Food deleted", id });
  } catch (error) {
    console.error("❌ deleteFood error:", error);
    return res.status(500).json({ error: "Failed to delete food" });
  }
};
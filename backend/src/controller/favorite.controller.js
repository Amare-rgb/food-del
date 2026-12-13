const { z } = require("zod");
const { prisma } = require("../lib/prisma");

const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

exports.list = asyncRoute(async (req, res) => {
  const rows = await prisma.favorite.findMany({
    where: { userId: req.user.id },
    include: {
      menuItem: {
        include: { seller: { select: { id: true, businessName: true, campus: true, deliveryFee: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json({
    success: true,
    data: rows.map(({ menuItem }) => ({
      ...menuItem,
      foodId: menuItem.id,
      image: menuItem.imageUrl,
      sellerName: menuItem.seller?.businessName,
      sellerCampus: menuItem.seller?.campus,
      sellerDeliveryFee: Number(menuItem.seller?.deliveryFee || 0),
      category: menuItem.productCategory || "",
      quantity: 1,
    })),
  });
});

exports.add = asyncRoute(async (req, res) => {
  const parsed = z.object({ foodId: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "foodId is required" });
  }
  const item = await prisma.menuItem.findUnique({ where: { id: parsed.data.foodId } });
  if (!item) {
    return res.status(404).json({ success: false, message: "Product not found" });
  }
  await prisma.favorite.upsert({
    where: { userId_menuItemId: { userId: req.user.id, menuItemId: item.id } },
    create: { userId: req.user.id, menuItemId: item.id },
    update: {},
  });
  res.status(201).json({ success: true });
});

exports.remove = asyncRoute(async (req, res) => {
  await prisma.favorite.deleteMany({
    where: { userId: req.user.id, menuItemId: req.params.foodId },
  });
  res.json({ success: true });
});

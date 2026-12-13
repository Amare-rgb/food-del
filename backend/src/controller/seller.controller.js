const service = require("../services/seller.service");
const { prisma } = require("../lib/prisma");
const authController = require("./auth.controller");

const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

exports.listPublic = asyncRoute(async (req, res) => {
  const data = await service.listPublic({
    campus: req.query.campus,
    category: req.query.category,
  });
  res.json({ success: true, data });
});

exports.getPublic = asyncRoute(async (req, res) => {
  const seller = await service.getPublicById(req.params.id);
  res.json({ success: true, data: seller });
});

exports.register = asyncRoute(async (req, res) => {
  const files = req.files || {};
  const data = {
    ...req.body,
    ...(files.image?.[0]?.path ? { imageUrl: files.image[0].path } : {}),
    ...(files.license?.[0]?.path ? { licenseUrl: files.license[0].path } : {}),
  };
  const seller = await service.register({
    userId: req.user?.id,
    data,
  });
  const user = await prisma.user.findUnique({
    where: { id: seller.userId },
    include: { sellerProfile: true },
  });
  const tokens = await authController.issueSession(user);
  res.status(201).json({
    success: true,
    data: seller,
    user: authController.sanitizeUser(user),
    ...tokens,
  });
});

exports.mine = asyncRoute(async (req, res) => {
  res.json({ success: true, data: await service.getMine(req.user.id) });
});

exports.updateMine = asyncRoute(async (req, res) => {
  res.json({ success: true, data: await service.updateMine(req.user.id, req.body) });
});

exports.setOpen = asyncRoute(async (req, res) => {
  res.json({ success: true, data: await service.setOpen(req.user.id, req.body.isOpen) });
});

exports.listAdmin = asyncRoute(async (_req, res) => {
  res.json({ success: true, data: await service.listAdmin() });
});

exports.approve = asyncRoute(async (req, res) => {
  const { isApproved = true, days = 30, subscriptionPlan } = req.body;
  if (typeof isApproved !== "boolean" || !Number.isInteger(days) || days < 1 || days > 365 ||
    (subscriptionPlan !== undefined && !["Monthly", "Quarterly"].includes(subscriptionPlan))) {
    const error = new Error("isApproved must be boolean and days must be between 1 and 365");
    error.status = 400;
    throw error;
  }
  res.json({
    success: true,
    data: await service.setApproval(req.params.id, { isApproved, days, subscriptionPlan }),
  });
});

exports.listMarketplaceProducts = asyncRoute(async (req, res) => {
  res.json({
    success: true,
    data: await service.listMarketplaceProducts({
      campus: req.query.campus,
      sellerId: req.query.sellerId,
      category: req.query.category,
    }),
  });
});

exports.listMineProducts = asyncRoute(async (req, res) => {
  const seller = await service.getMine(req.user.id);
  res.json({ success: true, data: await service.listProducts({ sellerId: seller.id }) });
});

exports.createProduct = asyncRoute(async (req, res) => {
  const seller = await service.getMine(req.user.id);
  const data = { ...req.body };
  if (req.file) data.imageUrl = req.file.path;
  res.status(201).json({
    success: true,
    data: await service.saveProduct({ sellerId: seller.id, data }),
  });
});

exports.updateProduct = asyncRoute(async (req, res) => {
  const seller = await service.getMine(req.user.id);
  const data = { ...req.body };
  if (req.file) data.imageUrl = req.file.path;
  res.json({
    success: true,
    data: await service.saveProduct({ sellerId: seller.id, id: req.params.id, data }),
  });
});

exports.deleteProduct = asyncRoute(async (req, res) => {
  const seller = await service.getMine(req.user.id);
  await service.deleteProduct({ sellerId: seller.id, id: req.params.id });
  res.json({ success: true });
});

exports.listMyOrders = asyncRoute(async (req, res) => {
  const seller = await service.getMine(req.user.id);
  const orders = await service.listOrders(seller.id);
  const data = orders.map((order) => ({
    ...order,
    _id: order.id,
    total: order.totalAmount,
    totalAmount: order.totalAmount,
    deliveryFee: Number(order.deliveryFee || 0),
    amountDue: Number(order.totalAmount || 0) + Number(order.deliveryFee || 0),
    cashToCollect: Number(order.totalAmount || 0) + Number(order.deliveryFee || 0),
    status: String(order.status).toLowerCase(),
    sellerName: seller.businessName,
    user: order.customer,
  }));
  res.json({ success: true, count: data.length, data });
});

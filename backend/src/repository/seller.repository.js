const { prisma } = require("../lib/prisma");

const sellerInclude = {
  user: { select: { id: true, name: true, email: true, phone: true } },
};

const publicSellerSelect = {
  id: true,
  businessName: true,
  category: true,
  campus: true,
  landmark: true,
  operatingHours: true,
  phone: true,
  description: true,
  imageUrl: true,
  bannerUrl: true,
  rating: true,
  deliveryTime: true,
  deliveryFee: true,
  isOpen: true,
  isApproved: true,
  subscriptionPlan: true,
  subscriptionExpiry: true,
  createdAt: true,
  updatedAt: true,
};

exports.listPublic = ({ campus, category }) =>
  prisma.sellerProfile.findMany({
    where: {
      isApproved: true,
      isOpen: true,
      subscriptionExpiry: { gt: new Date() },
      ...(campus ? { campus } : {}),
      ...(category ? { category } : {}),
    },
    select: publicSellerSelect,
    orderBy: [{ campus: "asc" }, { businessName: "asc" }],
  });

exports.listAll = () =>
  prisma.sellerProfile.findMany({
    include: sellerInclude,
    orderBy: { createdAt: "desc" },
  });

exports.findById = (id) =>
  prisma.sellerProfile.findUnique({ where: { id }, select: publicSellerSelect });

exports.findByUserId = (userId) =>
  prisma.sellerProfile.findUnique({ where: { userId }, include: sellerInclude });

exports.create = (data) => prisma.sellerProfile.create({ data, include: sellerInclude });

exports.update = (id, data) =>
  prisma.sellerProfile.update({ where: { id }, data, include: sellerInclude });

exports.listProducts = ({ sellerId, publicOnly = false }) =>
  prisma.menuItem.findMany({
    where: {
      sellerId,
      ...(publicOnly ? { inStock: true, isAvailable: true } : {}),
    },
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });

exports.listMarketplaceProducts = ({ campus, sellerId, category }) =>
  prisma.menuItem.findMany({
    where: {
      seller: {
        isApproved: true,
        isOpen: true,
        subscriptionExpiry: { gt: new Date() },
        ...(campus ? { campus } : {}),
      },
      inStock: true,
      isAvailable: true,
      ...(sellerId ? { sellerId } : {}),
      ...(category ? { productCategory: category } : {}),
    },
    include: {
      category: true,
      seller: {
        select: { id: true, businessName: true, campus: true, deliveryFee: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

exports.createProduct = (data) =>
  prisma.menuItem.create({
    data,
    include: {
      category: true,
      seller: {
        select: { id: true, businessName: true, campus: true, deliveryFee: true },
      },
    },
  });

exports.updateProduct = (id, data) =>
  prisma.menuItem.update({
    where: { id },
    data,
    include: {
      category: true,
      seller: {
        select: { id: true, businessName: true, campus: true, deliveryFee: true },
      },
    },
  });

exports.findProduct = (id) => prisma.menuItem.findUnique({ where: { id } });
exports.deactivateProduct = (id) =>
  prisma.menuItem.update({
    where: { id },
    data: { inStock: false, isAvailable: false },
  });

exports.listOrders = ({ sellerId }) =>
  prisma.order.findMany({
    where: { sellerId },
    include: {
      customer: { select: { id: true, name: true, phone: true } },
      courier: { select: { id: true, name: true, phone: true } },
      seller: { select: { id: true, businessName: true, campus: true } },
    },
    orderBy: { createdAt: "desc" },
  });

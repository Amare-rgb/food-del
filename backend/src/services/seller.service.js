const bcrypt = require("bcryptjs");
const { z } = require("zod");
const repository = require("../repository/seller.repository");
const { prisma } = require("../lib/prisma");

const formBoolean = z.preprocess((value) => {
  if (typeof value !== "string") return value;
  const normalized = value.trim().toLowerCase();
  if (normalized === "true" || normalized === "1") return true;
  if (normalized === "false" || normalized === "0") return false;
  return value;
}, z.boolean());

const sellerSchema = z.object({
  ownerName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(72).optional(),
  businessName: z.string().trim().min(2).max(100),
  category: z.string().trim().min(2).max(60),
  campus: z.string().trim().min(2).max(80),
  landmark: z.string().trim().max(160).optional(),
  operatingHours: z.string().trim().max(100).optional(),
  phone: z.string().trim().min(7).max(30),
  payoutPhone: z.string().trim().max(30).optional(),
  description: z.string().trim().min(10).max(2000),
  imageUrl: z.string().url().optional().or(z.literal("")),
  bannerUrl: z.string().url().optional().or(z.literal("")),
  licenseUrl: z.string().url().optional().or(z.literal("")),
  deliveryTime: z.string().trim().max(50).optional(),
  deliveryFee: z.coerce.number().min(0).max(10000).optional(),
  subscriptionPlan: z.enum(["Monthly", "Quarterly"]).optional(),
});

const sellerUpdateSchema = z.object({
  businessName: z.string().trim().min(2).max(100).optional(),
  category: z.string().trim().min(2).max(60).optional(),
  campus: z.string().trim().min(2).max(80).optional(),
  landmark: z.string().trim().max(160).optional(),
  operatingHours: z.string().trim().max(100).optional(),
  phone: z.string().trim().min(7).max(30).optional(),
  payoutPhone: z.string().trim().max(30).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  imageUrl: z.string().url().optional().or(z.literal("")),
  bannerUrl: z.string().url().optional().or(z.literal("")),
  licenseUrl: z.string().url().optional().or(z.literal("")),
  deliveryTime: z.string().trim().max(50).optional(),
  deliveryFee: z.coerce.number().min(0).max(10000).optional(),
});

const productSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).optional(),
  price: z.coerce.number().positive().max(1000000),
  category: z.string().trim().min(1).max(80),
  imageUrl: z.string().url().optional().or(z.literal("")),
  inStock: formBoolean.optional(),
  isNew: formBoolean.optional(),
  isPopular: formBoolean.optional(),
  isMostSold: formBoolean.optional(),
});

const mapSeller = (seller) => ({
  ...seller,
  subscriptionExpiry: seller.subscriptionExpiry.toISOString(),
});

const mapProduct = (product) => ({
  ...product,
  id: product.id,
  _id: product.id,
  image: product.imageUrl,
  sellerName: product.seller?.businessName,
  sellerCampus: product.seller?.campus || product.campus,
  sellerDeliveryFee: Number(product.seller?.deliveryFee || 0),
  category: product.productCategory || product.category?.name || "",
});

exports.register = async ({ userId, data }) => {
  const parsed = sellerSchema.safeParse(data);
  if (!parsed.success) {
    const error = new Error("Invalid seller registration");
    error.status = 400;
    error.details = parsed.error.flatten();
    throw error;
  }
  const input = parsed.data;
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + (input.subscriptionPlan === "Quarterly" ? 90 : 30));

  const seller = await prisma.$transaction(async (tx) => {
    let ownerId = userId;
    if (!ownerId) {
      if (!input.password) {
        const error = new Error("A password is required to create a seller account");
        error.status = 400;
        throw error;
      }
      const password = await bcrypt.hash(input.password, 12);
      const user = await tx.user.create({
        data: {
          name: input.ownerName,
          email: input.email,
          phone: input.phone,
          password,
          role: "seller",
          campus: input.campus,
        },
      });
      ownerId = user.id;
    } else {
      const owner = await tx.user.findUnique({
        where: { id: ownerId },
        select: { id: true, email: true, role: true },
      });
      if (!owner) {
        const error = new Error("Account not found");
        error.status = 404;
        throw error;
      }
      if (!["customer", "seller"].includes(owner.role)) {
        const error = new Error("This account cannot be registered as a seller");
        error.status = 403;
        throw error;
      }
      if (owner.email.toLowerCase() !== input.email) {
        const error = new Error("Seller email must match the signed-in account");
        error.status = 400;
        throw error;
      }
      await tx.user.update({
        where: { id: ownerId },
        data: {
          name: input.ownerName,
          phone: input.phone,
          role: "seller",
          campus: input.campus,
        },
      });
    }

    return tx.sellerProfile.upsert({
      where: { userId: ownerId },
      create: {
        userId: ownerId,
        ownerName: input.ownerName,
        businessName: input.businessName,
        category: input.category,
        campus: input.campus,
        landmark: input.landmark,
        operatingHours: input.operatingHours,
        phone: input.phone,
        payoutPhone: input.payoutPhone,
        description: input.description,
        imageUrl: input.imageUrl || null,
        bannerUrl: input.bannerUrl || input.imageUrl || null,
        licenseUrl: input.licenseUrl || null,
        deliveryTime: input.deliveryTime,
        deliveryFee: input.deliveryFee,
        subscriptionPlan: input.subscriptionPlan || "Monthly",
        subscriptionExpiry: expiry,
      },
      update: {
        ownerName: input.ownerName,
        businessName: input.businessName,
        category: input.category,
        campus: input.campus,
        landmark: input.landmark,
        operatingHours: input.operatingHours,
        phone: input.phone,
        payoutPhone: input.payoutPhone,
        description: input.description,
        imageUrl: input.imageUrl || null,
        bannerUrl: input.bannerUrl || input.imageUrl || null,
        licenseUrl: input.licenseUrl || null,
        deliveryTime: input.deliveryTime,
        deliveryFee: input.deliveryFee,
        subscriptionPlan: input.subscriptionPlan,
      },
    });
  });
  return mapSeller(seller);
};

exports.listPublic = async (filters) =>
  (await repository.listPublic(filters)).map(mapSeller);

exports.getPublicById = async (id) => {
  const seller = await repository.findById(id);
  if (!seller || !seller.isApproved || seller.subscriptionExpiry <= new Date()) {
    const error = new Error("Seller not found");
    error.status = 404;
    throw error;
  }
  return mapSeller(seller);
};

exports.getMine = async (userId) => {
  const seller = await repository.findByUserId(userId);
  if (!seller) {
    const error = new Error("Seller profile not found");
    error.status = 404;
    throw error;
  }
  return mapSeller(seller);
};

exports.listAdmin = async () => (await repository.listAll()).map(mapSeller);

exports.updateMine = async (userId, data) => {
  const parsed = sellerUpdateSchema.safeParse(data);
  if (!parsed.success) {
    const error = new Error("Invalid seller profile data");
    error.status = 400;
    error.details = parsed.error.flatten();
    throw error;
  }
  const current = await exports.getMine(userId);
  return mapSeller(await repository.update(current.id, parsed.data));
};

exports.setOpen = async (userId, isOpen) => {
  if (typeof isOpen !== "boolean") {
    const error = new Error("isOpen must be a boolean");
    error.status = 400;
    throw error;
  }
  const seller = await exports.getMine(userId);
  return mapSeller(await repository.update(seller.id, { isOpen }));
};

exports.setApproval = async (id, { isApproved, days, subscriptionPlan }) => {
  const current = await repository.findById(id);
  if (!current) {
    const error = new Error("Seller not found");
    error.status = 404;
    throw error;
  }
  const base = current.isApproved
    ? Math.max(Date.now(), current.subscriptionExpiry.getTime())
    : Date.now();
  const expiry = new Date(base + days * 24 * 60 * 60 * 1000);
  return mapSeller(await repository.update(id, {
    isApproved,
    subscriptionExpiry: expiry,
    ...(subscriptionPlan ? { subscriptionPlan } : {}),
  }));
};

exports.listProducts = async ({ sellerId, publicOnly = false }) =>
  (await repository.listProducts({ sellerId, publicOnly })).map(mapProduct);

exports.listMarketplaceProducts = async (filters) =>
  (await repository.listMarketplaceProducts(filters)).map(mapProduct);

exports.saveProduct = async ({ sellerId, id, data }) => {
  const parsed = productSchema.safeParse(data);
  if (!parsed.success) {
    const error = new Error("Invalid product data");
    error.status = 400;
    error.details = parsed.error.flatten();
    throw error;
  }
  const seller = await repository.findById(sellerId);
  if (!seller) {
    const error = new Error("Seller profile not found");
    error.status = 404;
    throw error;
  }
  const input = parsed.data;
  const category = await prisma.category.upsert({
    where: { name: input.category },
    create: { name: input.category },
    update: {},
  });
  const dataToSave = {
    name: input.name,
    description: input.description,
    price: input.price,
    imageUrl: input.imageUrl || null,
    categoryId: category.id,
    productCategory: input.category,
    sellerId,
    campus: seller.campus,
    isAvailable: input.inStock ?? true,
    inStock: input.inStock ?? true,
    isNew: input.isNew ?? false,
    isPopular: input.isPopular ?? false,
    isMostSold: input.isMostSold ?? false,
  };
  if (id) {
    const current = await repository.findProduct(id);
    if (!current || current.sellerId !== sellerId) {
      const error = new Error("Product not found");
      error.status = 404;
      throw error;
    }
    return mapProduct(await repository.updateProduct(id, dataToSave));
  }
  return mapProduct(await repository.createProduct(dataToSave));
};

exports.deleteProduct = async ({ sellerId, id }) => {
  const current = await repository.findProduct(id);
  if (!current || current.sellerId !== sellerId) {
    const error = new Error("Product not found");
    error.status = 404;
    throw error;
  }
  await repository.deactivateProduct(id);
};

exports.listOrders = (sellerId) => repository.listOrders({ sellerId });

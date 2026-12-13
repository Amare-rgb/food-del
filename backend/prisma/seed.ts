import { PrismaClient, Role } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

const getSeedPassword = (): string => {
  const value = process.env.SEED_DEMO_PASSWORD;
  if (!value || value.length < 12) {
    throw new Error("Set SEED_DEMO_PASSWORD to a unique password of at least 12 characters before seeding.");
  }
  return value;
};

const password = getSeedPassword();

const sellers = [
  {
    email: "seller.tewodros@example.test",
    ownerName: "Hana Bekele",
    businessName: "Tewodros Student Lounge",
    category: "Lounge/Cafe",
    campus: "Tewodros",
    phone: "+251911000101",
    description: "Fresh Ethiopian lunch plates, breakfast, coffee, and quick snacks.",
    imageUrl: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800",
    products: [
      { name: "Special Beyaynetu", category: "Lunch", price: 110, isMostSold: true },
      { name: "Chechebsa & Honey", category: "Lunch", price: 95, isNew: true },
      { name: "Double Macchiato", category: "Drinks", price: 45 },
    ],
  },
  {
    email: "seller.maraki@example.test",
    ownerName: "Mekdes Alemu",
    businessName: "Maraki Juice & Cafe",
    category: "Juice Bar",
    campus: "Maraki",
    phone: "+251911000202",
    description: "Fresh fruit juice, light breakfast, pastries, and hot drinks.",
    imageUrl: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=800",
    products: [
      { name: "Mango Spris", category: "Drinks", price: 70, isMostSold: true },
      { name: "Avocado Toast", category: "Snacks", price: 85, isNew: true },
    ],
  },
  {
    email: "seller.fasil@example.test",
    ownerName: "Abel Tadesse",
    businessName: "Atse Fasil Stationery",
    category: "Stationery",
    campus: "Atse Fasil",
    phone: "+251911000303",
    description: "Notebooks, pens, engineering drawing pads, and printing supplies.",
    imageUrl: "https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?w=800",
    products: [
      { name: "Campus Notebook", category: "Stationery", price: 65, isMostSold: true },
      { name: "Engineering Drawing Pad", category: "Stationery", price: 120, isNew: true },
    ],
  },
];

async function main() {
  const passwordHash = await hash(password, 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@example.test" },
    update: {},
    create: {
      name: "Campus Delivery Admin",
      email: "admin@example.test",
      password: passwordHash,
      role: Role.admin,
    },
  });
  console.log(`Seeded admin account: ${admin.email}`);

  for (const fixture of sellers) {
    const user = await prisma.user.upsert({
      where: { email: fixture.email },
      update: {
        name: fixture.ownerName,
        phone: fixture.phone,
        role: Role.seller,
        campus: fixture.campus,
      },
      create: {
        name: fixture.ownerName,
        email: fixture.email,
        password: passwordHash,
        phone: fixture.phone,
        role: Role.seller,
        campus: fixture.campus,
      },
    });
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + 90);
    const seller = await prisma.sellerProfile.upsert({
      where: { userId: user.id },
      update: {
        businessName: fixture.businessName,
        category: fixture.category,
        campus: fixture.campus,
        phone: fixture.phone,
        description: fixture.description,
        imageUrl: fixture.imageUrl,
        isApproved: true,
        subscriptionExpiry: expiry,
      },
      create: {
        userId: user.id,
        ownerName: fixture.ownerName,
        businessName: fixture.businessName,
        category: fixture.category,
        campus: fixture.campus,
        phone: fixture.phone,
        description: fixture.description,
        imageUrl: fixture.imageUrl,
        isApproved: true,
        subscriptionExpiry: expiry,
      },
    });

    for (const product of fixture.products) {
      const category = await prisma.category.upsert({
        where: { name: product.category },
        update: {},
        create: { name: product.category },
      });
      const existing = await prisma.menuItem.findFirst({
        where: { name: product.name, sellerId: seller.id },
      });
      const data = {
        name: product.name,
        description: `Freshly prepared ${product.name.toLowerCase()} for campus delivery.`,
        price: product.price,
        categoryId: category.id,
        productCategory: product.category,
        sellerId: seller.id,
        campus: seller.campus,
        isAvailable: true,
        inStock: true,
        isNew: Boolean(product.isNew),
        isMostSold: Boolean(product.isMostSold),
        isPopular: Boolean(product.isMostSold),
        imageUrl: fixture.imageUrl,
      };
      if (existing) {
        await prisma.menuItem.update({ where: { id: existing.id }, data });
      } else {
        await prisma.menuItem.create({ data });
      }
    }
  }
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());

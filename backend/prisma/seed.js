import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const defaultPassword = await bcrypt.hash("password123", 10);
  const adminPassword = await bcrypt.hash("Amare@123", 10);
  const johnPassword = await bcrypt.hash("john123", 10);

  console.log("👤 Seeding users...");

  const adminUser = await prisma.user.upsert({
    where: { email: "admindel12@gmail.com" },
    update: {
      name: "Amare Admin",
      password: adminPassword,
      role: "admin",
    },
    create: {
      name: "Amare Admin",
      email: "admindel12@gmail.com",
      password: adminPassword,
      phone: "+251911111111",
      role: "admin",
    },
  });

  const customer1 = await prisma.user.upsert({
    where: { email: "john@example.com" },
    update: { password: johnPassword, role: "customer" },
    create: {
      name: "John Customer",
      email: "john@example.com",
      password: johnPassword,
      phone: "+251912222222",
      role: "customer",
      fcmToken: "ExponentPushToken[demo-customer-1]",
    },
  });

  const customer2 = await prisma.user.upsert({
    where: { email: "bob@example.com" },
    update: { password: defaultPassword, role: "customer" },
    create: {
      name: "Bob Customer",
      email: "bob@example.com",
      password: defaultPassword,
      phone: "+251913333333",
      role: "customer",
      fcmToken: "ExponentPushToken[demo-customer-2]",
    },
  });

  const courier1 = await prisma.user.upsert({
    where: { email: "charlie@example.com" },
    update: { password: defaultPassword, role: "courier" },
    create: {
      name: "Charlie Courier",
      email: "charlie@example.com",
      password: defaultPassword,
      phone: "+251922222222",
      role: "courier",
      fcmToken: "ExponentPushToken[demo-courier-1]",
    },
  });

  const courier2 = await prisma.user.upsert({
    where: { email: "dana@example.com" },
    update: { password: defaultPassword, role: "courier" },
    create: {
      name: "Dana Courier",
      email: "dana@example.com",
      password: defaultPassword,
      phone: "+251924444444",
      role: "courier",
      fcmToken: "ExponentPushToken[demo-courier-2]",
    },
  });

  console.log(`   ✓ Admin:     ${adminUser.email}`);
  console.log(`   ✓ Customers: ${customer1.email}, ${customer2.email}`);
  console.log(`   ✓ Couriers:  ${courier1.email}, ${courier2.email}`);
  console.log("   ✓ Seeded 5 users\n");

  console.log("🍽️ Creating categories...");
  const categorySeed = [
    { name: "Burgers", icon: "fast-food" },
    { name: "Pizza", icon: "pizza" },
    { name: "Sushi", icon: "fish" },
    { name: "Sides", icon: "restaurant" },
    { name: "Drinks", icon: "cafe" },
    { name: "Soups", icon: "soup" },
  ];

  const categoriesByName = {};
  for (const cat of categorySeed) {
    categoriesByName[cat.name] = await prisma.category.upsert({
      where: { name: cat.name },
      update: { icon: cat.icon },
      create: cat,
    });
  }

  const burgersCat = categoriesByName["Burgers"];
  const pizzaCat = categoriesByName["Pizza"];
  const sushiCat = categoriesByName["Sushi"];
  const sidesCat = categoriesByName["Sides"];
  const drinksCat = categoriesByName["Drinks"];
  const soupsCat = categoriesByName["Soups"];

  console.log("   ✓ Upserted 6 categories\n");

  console.log("🍔 Creating menu items...");
  const menuItems = [
    {
      name: "Classic Burger",
      description: "Beef patty, lettuce, tomato, special sauce",
      price: 9.99,
      categoryId: burgersCat.id,
      imageUrl: "https://images.unsplash.com/photo-1550547660-d9450f859349",
      rating: 4.6,
      isPopular: true,
    },
    {
      name: "Cheese Burger",
      description: "Classic with melted cheddar",
      price: 10.99,
      categoryId: burgersCat.id,
      imageUrl: "https://images.unsplash.com/photo-1553979459-d2229ba7433b",
      rating: 4.7,
      isPopular: true,
    },
    {
      name: "Margherita Pizza",
      description: "Tomato, mozzarella, basil",
      price: 12.99,
      categoryId: pizzaCat.id,
      imageUrl: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002",
      rating: 4.8,
      isPopular: true,
    },
    {
      name: "Pepperoni Pizza",
      description: "Classic pepperoni and cheese",
      price: 14.99,
      categoryId: pizzaCat.id,
      imageUrl: "https://images.unsplash.com/photo-1628840042765-356cda07504e",
      rating: 4.9,
      isPopular: true,
    },
    {
      name: "California Roll",
      description: "Crab, avocado, cucumber",
      price: 8.99,
      categoryId: sushiCat.id,
      imageUrl: "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351",
      rating: 4.5,
      isPopular: false,
    },
    {
      name: "Salmon Nigiri",
      description: "Fresh salmon over rice",
      price: 6.99,
      categoryId: sushiCat.id,
      imageUrl: "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351",
      rating: 4.6,
      isPopular: false,
    },
    {
      name: "Cheese Fries",
      description: "Crispy fries with cheese sauce",
      price: 4.99,
      categoryId: sidesCat.id,
      rating: 4.4,
      isPopular: false,
    },
    {
      name: "Onion Rings",
      description: "Golden fried onion rings",
      price: 4.49,
      categoryId: sidesCat.id,
      rating: 4.3,
      isPopular: false,
    },
    {
      name: "Garlic Bread",
      description: "Toasted with garlic butter",
      price: 4.99,
      categoryId: sidesCat.id,
      rating: 4.5,
      isPopular: false,
    },
    {
      name: "Milkshake",
      description: "Vanilla, chocolate, or strawberry",
      price: 5.49,
      categoryId: drinksCat.id,
      rating: 4.7,
      isPopular: false,
    },
    {
      name: "Coke",
      description: "330ml can",
      price: 1.99,
      categoryId: drinksCat.id,
      rating: 4.2,
      isPopular: false,
    },
    {
      name: "Miso Soup",
      description: "Traditional Japanese soup",
      price: 3.49,
      categoryId: soupsCat.id,
      rating: 4.4,
      isPopular: false,
    },
  ];

  for (const item of menuItems) {
    await prisma.menuItem.create({ data: item });
  }
  console.log(`   ✓ Created ${menuItems.length} menu items\n`);

  console.log("📦 Creating orders...");
  await prisma.order.create({
    data: {
      customerId: customer1.id,
      courierId: courier1.id,
      status: "approved",
      totalAmount: 25.47,
      deliveryLat: 37.775,
      deliveryLng: -122.418,
      deliveryAddr: "123 Main St, San Francisco, CA",
      items: [
        { name: "Classic Burger", quantity: 2, price: 9.99 },
        { name: "Cheese Fries", quantity: 1, price: 4.99 },
      ],
    },
  });

  await prisma.order.create({
    data: {
      customerId: customer2.id,
      courierId: courier2.id,
      status: "approved",
      totalAmount: 32.97,
      deliveryLat: 37.78,
      deliveryLng: -122.41,
      deliveryAddr: "456 Oak Ave, San Francisco, CA",
      items: [
        { name: "Pepperoni Pizza", quantity: 2, price: 14.99 },
        { name: "Garlic Bread", quantity: 1, price: 4.99 },
      ],
    },
  });

  await prisma.order.create({
    data: {
      customerId: customer1.id,
      status: "pending",
      totalAmount: 19.47,
      deliveryLat: 37.77,
      deliveryLng: -122.42,
      deliveryAddr: "789 Pine Rd, San Francisco, CA",
      items: [
        { name: "California Roll", quantity: 2, price: 8.99 },
        { name: "Miso Soup", quantity: 1, price: 3.49 },
      ],
    },
  });

  await prisma.order.create({
    data: {
      customerId: customer2.id,
      courierId: courier1.id,
      status: "pending",
      totalAmount: 16.48,
      deliveryLat: 37.782,
      deliveryLng: -122.413,
      deliveryAddr: "321 Elm St, San Francisco, CA",
      items: [
        { name: "Cheese Burger", quantity: 1, price: 10.99 },
        { name: "Milkshake", quantity: 1, price: 5.49 },
      ],
    },
  });
  console.log("   ✓ Created 4 orders\n");

  console.log("📍 Creating courier locations...");
  await prisma.courierLocation.create({
    data: {
      courierId: courier1.id,
      lat: 37.776,
      lng: -122.417,
      heading: 45,
    },
  });

  await prisma.courierLocation.create({
    data: {
      courierId: courier2.id,
      lat: 37.781,
      lng: -122.411,
      heading: 180,
    },
  });
  console.log("   ✓ Created 2 courier locations\n");

  console.log("═══════════════════════════════════════════");
  console.log("✅ Seed completed successfully!");
  console.log("═══════════════════════════════════════════");
  console.log("👑 ADMIN → admindel12@gmail.com / Amare@123");
}

main()
  .catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
const express = require("express");
const router = express.Router();
const orderController = require("../controller/order.controller");
const { authenticate, requireRole } = require("../middleware/auth");

// All order routes require login
router.use(authenticate);

// ─── Specific routes FIRST (must come before /:id) ───
router.get("/my", orderController.listMine);
router.get("/mine", orderController.listMine); // alias

// 🔒 Admin only — full list, pending queue, stats
router.get("/all", requireRole("admin"), orderController.listAll);
router.get(
  "/pending/list",
  requireRole("admin", "courier", "rider"),
  orderController.listPending
);
router.get("/stats", requireRole("admin"), orderController.getStats);

// ─── Create ───
router.post("/", requireRole("customer"), orderController.create);

// ─── Dynamic routes LAST ───
router.get("/:id", orderController.getById);

// 🛵 Couriers/Riders accept orders (admin can too, if needed)
router.post(
  "/:id/accept",
  requireRole("courier", "rider"),
  orderController.accept
);

// Status updates — Allow admin AND courier/rider to update status
router.patch(
  "/:id/status",
  requireRole("admin", "seller", "courier", "rider"),
  orderController.updateStatus
);
router.put(
  "/:id/status",
  requireRole("admin", "seller", "courier", "rider"),
  orderController.updateStatus
);

// 🗑️ Delete order — ✅ FIXED: Allow admin AND customer to call this route
router.delete(
  "/:id", 
  requireRole("admin", "customer"), 
  orderController.deleteOrder
);

module.exports = router;
const express = require("express");
const router = express.Router();
const controller = require("../controller/seller.controller");
const { authenticate, optionalAuthenticate, requireRole } = require("../middleware/auth");
const { upload } = require("../middleware/upload");

router.get("/", controller.listPublic);
router.get("/products", controller.listMarketplaceProducts);
router.post("/register", optionalAuthenticate, upload.fields([
  { name: "image", maxCount: 1 },
  { name: "license", maxCount: 1 },
]), controller.register);
router.get("/admin/all", authenticate, requireRole("admin"), controller.listAdmin);
router.patch("/:id/approval", authenticate, requireRole("admin"), controller.approve);
router.get("/me", authenticate, requireRole("seller"), controller.mine);
router.patch("/me", authenticate, requireRole("seller"), controller.updateMine);
router.patch("/me/open", authenticate, requireRole("seller"), controller.setOpen);
router.get("/me/orders", authenticate, requireRole("seller"), controller.listMyOrders);
router.get("/me/products", authenticate, requireRole("seller"), controller.listMineProducts);
router.post("/me/products", authenticate, requireRole("seller"), upload.single("image"), controller.createProduct);
router.put("/me/products/:id", authenticate, requireRole("seller"), upload.single("image"), controller.updateProduct);
router.patch("/me/products/:id", authenticate, requireRole("seller"), upload.single("image"), controller.updateProduct);
router.delete("/me/products/:id", authenticate, requireRole("seller"), controller.deleteProduct);
router.get("/:id", controller.getPublic);

module.exports = router;

const express = require("express");
const router = express.Router();
const sellerController = require("../controller/seller.controller");
const { authenticate, requireRole } = require("../middleware/auth");

// Public active sellers feed
router.get("/", sellerController.listPublicSellers);

// Seller self endpoints
router.get("/me", authenticate, requireRole("seller"), sellerController.getMySellerProfile);
router.patch("/me", authenticate, requireRole("seller"), sellerController.updateMySellerProfile);

// Admin seller management
router.get("/all", authenticate, requireRole("admin"), sellerController.listAllSellers);
router.post("/", authenticate, requireRole("admin"), sellerController.createSeller);
router.patch("/:id", authenticate, requireRole("admin"), sellerController.updateSellerByAdmin);
router.delete("/:id", authenticate, requireRole("admin"), sellerController.deleteSellerByAdmin);

module.exports = router;

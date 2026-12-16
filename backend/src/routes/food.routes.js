const express = require("express");
const router = express.Router();
const {
  getFoods,
  getAllFoods,
  getMyFoods,
  createFood,
  updateFood,
  uploadFoodImage,
  deleteFood,
} = require("../controller/food.controller");
const { upload } = require("../middleware/upload");
const { authenticate, requireRole } = require("../middleware/auth");

// ─── Public ───
router.get("/", getFoods);
router.get("/mine", authenticate, requireRole("seller"), getMyFoods);
router.get("/all", authenticate, requireRole("admin"), getAllFoods);

// ─── Admin & Seller ───

// ✅ FIX: Placed /upload BEFORE /:id so Express doesn't confuse "upload" with an ID
router.post(
  "/upload",
  authenticate,
  requireRole("admin", "seller"),
  upload.single("image"),
  uploadFoodImage
);

// ✅ Create Food
// (Controller handles req.body.imageUrl if no file, or req.file.path if file uploaded)
router.post(
  "/",
  authenticate,
  requireRole("admin", "seller"),
  upload.single("image"),
  createFood
);

// ✅ Update Food
router.put(
  "/:id",
  authenticate,
  requireRole("admin", "seller"),
  upload.single("image"),
  updateFood
);

// ✅ Delete Food
router.delete(
  "/:id",
  authenticate,
  requireRole("admin", "seller"),
  deleteFood
);

module.exports = router;
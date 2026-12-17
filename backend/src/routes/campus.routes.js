const express = require("express");
const router = express.Router();
const {
  getCampuses,
  listAllCampuses,
  createCampus,
  updateCampus,
  deleteCampus,
} = require("../controller/campus.controller");
const { authenticate, requireRole } = require("../middleware/auth");

// GET active campuses → public (mobile home screen)
router.get("/", getCampuses);

// Admin campus management
router.get("/all", authenticate, requireRole("admin"), listAllCampuses);
router.post("/", authenticate, requireRole("admin"), createCampus);
router.patch("/:id", authenticate, requireRole("admin"), updateCampus);
router.delete("/:id", authenticate, requireRole("admin"), deleteCampus);

module.exports = router;

const express = require("express");
const { authenticate, requireRole } = require("../middleware/auth");
const controller = require("../controller/delivery-region.controller");

const router = express.Router();

router.get("/", controller.listPublic);
router.get("/mine", authenticate, requireRole("seller"), controller.listMine);
router.get("/all", authenticate, requireRole("admin"), controller.listAll);
router.post("/", authenticate, requireRole("admin", "seller"), controller.create);
router.patch("/:id", authenticate, requireRole("admin", "seller"), controller.update);
router.delete("/:id", authenticate, requireRole("admin", "seller"), controller.remove);

module.exports = router;

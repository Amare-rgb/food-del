const express = require("express");
const router = express.Router();
const controller = require("../controller/favorite.controller");
const { authenticate } = require("../middleware/auth");

router.use(authenticate);
router.get("/", controller.list);
router.post("/", controller.add);
router.delete("/:foodId", controller.remove);

module.exports = router;

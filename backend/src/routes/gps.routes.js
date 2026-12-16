const express = require("express");
const router = express.Router();
const gpsController = require("../controller/gps.controller");
const { authenticate, requireRole } = require("../middleware/auth");

router.use(authenticate);

router.post("/courier/location", requireRole("courier", "rider"), gpsController.pushLocation);
router.post("/offline", requireRole("courier", "rider"), gpsController.goOffline);
router.get("/order/:orderId/courier", requireRole("admin", "customer", "courier", "rider"), gpsController.getCourierForOrder);
router.get("/order/:orderId/history", requireRole("admin", "customer", "courier", "rider"), gpsController.getOrderHistory);
router.get("/couriers/online", requireRole("admin"), gpsController.listOnlineCouriers);

module.exports = router;
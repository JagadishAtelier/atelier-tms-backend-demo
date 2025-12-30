import express from "express";
import notificationController from "../controller/notification.controller.js";
import { verifyToken } from "../../../middleware/auth.js";

const router = express.Router();

// Public endpoint - no authentication required
router.get("/push/public-key", notificationController.getPublicKey);

// Apply authentication to all other notification routes
router.use(verifyToken());
router.post("/push/subscribe", notificationController.subscribe);
router.post("/push/unsubscribe", notificationController.unsubscribe);
router.get("/push/diagnostics", notificationController.getPushDiagnostics);
router.post("/push/test", notificationController.testPushNotification);
router.post("/push/test-employee", notificationController.testEmployeeNotification);

// Notification management routes
router.get("/", notificationController.getNotifications);
router.get("/unread-count", notificationController.getUnreadCount);
router.get("/recent", notificationController.getRecentNotifications);
router.get("/stats", notificationController.getStats);
router.get("/:id", notificationController.getById);

router.patch("/:id/read", notificationController.markAsRead);
router.patch("/mark-all-read", notificationController.markAllAsRead);

router.delete("/:id", notificationController.deleteNotification);
router.delete("/", notificationController.deleteAllNotifications);

export default router;

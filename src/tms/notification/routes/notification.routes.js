import express from "express";
import notificationController from "../controller/notification.controller.js";

const router = express.Router();

// Push notification subscription routes
router.get("/push/public-key", notificationController.getPublicKey);
router.post("/push/subscribe", notificationController.subscribe);
router.post("/push/unsubscribe", notificationController.unsubscribe);
router.post("/push/test", notificationController.testPushNotification);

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

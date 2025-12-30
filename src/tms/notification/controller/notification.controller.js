import notificationService from "../service/notification.service.js";
import pushNotificationService from "../service/pushNotification.service.js";

const notificationController = {
  /**
   * Get VAPID public key for client-side push subscription
   */
  async getPublicKey(req, res) {
    try {
      const publicKey = pushNotificationService.getPublicKey();
      return res.sendSuccess({ publicKey }, "VAPID public key retrieved");
    } catch (error) {
      return res.sendError(error.message || "Failed to get public key");
    }
  },

  /**
   * Subscribe to push notifications
   */
  async subscribe(req, res) {
    try {
      const { subscription } = req.body;
      const userId = req.user?.id;
      const userEmail = req.user?.email;
      const userAgent = req.headers["user-agent"];

      if (!subscription || !subscription.endpoint || !subscription.keys) {
        return res.sendError("Invalid subscription data");
      }

      const result = await pushNotificationService.subscribe(
        userId,
        userEmail,
        subscription,
        userAgent
      );

      return res.sendSuccess(
        result,
        "Successfully subscribed to push notifications"
      );
    } catch (error) {
      return res.sendError(
        error.message || "Failed to subscribe to push notifications"
      );
    }
  },

  /**
   * Unsubscribe from push notifications
   */
  async unsubscribe(req, res) {
    try {
      const { endpoint } = req.body;
      const userId = req.user?.id;

      if (!endpoint) {
        return res.sendError("Endpoint is required");
      }

      const result = await pushNotificationService.unsubscribe(
        userId,
        endpoint
      );

      return res.sendSuccess(result, "Successfully unsubscribed");
    } catch (error) {
      return res.sendError(
        error.message || "Failed to unsubscribe from push notifications"
      );
    }
  },

  /**
   * Get all notifications for the current user
   */
  async getNotifications(req, res) {
    try {
      const userId = req.user?.id;
      const notifications = await notificationService.getUserNotifications(
        userId,
        req.query
      );

      return res.sendSuccess(notifications, "Notifications fetched successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to fetch notifications");
    }
  },

  /**
   * Get unread notification count
   */
  async getUnreadCount(req, res) {
    try {
      const userId = req.user?.id;
      const count = await notificationService.getUnreadCount(userId);

      return res.sendSuccess({ count }, "Unread count fetched successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to fetch unread count");
    }
  },

  /**
   * Mark notification as read
   */
  async markAsRead(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const notification = await notificationService.markAsRead(id, userId);

      return res.sendSuccess(
        notification,
        "Notification marked as read"
      );
    } catch (error) {
      return res.sendError(
        error.message || "Failed to mark notification as read"
      );
    }
  },

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(req, res) {
    try {
      const userId = req.user?.id;
      const result = await notificationService.markAllAsRead(userId);

      return res.sendSuccess(result, "All notifications marked as read");
    } catch (error) {
      return res.sendError(
        error.message || "Failed to mark all notifications as read"
      );
    }
  },

  /**
   * Delete notification
   */
  async deleteNotification(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const result = await notificationService.deleteNotification(id, userId);

      return res.sendSuccess(result, "Notification deleted successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to delete notification");
    }
  },

  /**
   * Delete all notifications
   */
  async deleteAllNotifications(req, res) {
    try {
      const userId = req.user?.id;
      const result = await notificationService.deleteAllNotifications(userId);

      return res.sendSuccess(result, "All notifications deleted");
    } catch (error) {
      return res.sendError(
        error.message || "Failed to delete all notifications"
      );
    }
  },

  /**
   * Get notification by ID
   */
  async getById(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const notification = await notificationService.getById(id, userId);

      return res.sendSuccess(notification, "Notification fetched successfully");
    } catch (error) {
      return res.sendError(error.message || "Failed to fetch notification");
    }
  },

  /**
   * Get recent notifications
   */
  async getRecentNotifications(req, res) {
    try {
      const userId = req.user?.id;
      const { days = 7 } = req.query;

      const notifications = await notificationService.getRecentNotifications(
        userId,
        parseInt(days)
      );

      return res.sendSuccess(
        notifications,
        "Recent notifications fetched successfully"
      );
    } catch (error) {
      return res.sendError(
        error.message || "Failed to fetch recent notifications"
      );
    }
  },

  /**
   * Get notification statistics
   */
  async getStats(req, res) {
    try {
      const userId = req.user?.id;
      const stats = await notificationService.getNotificationStats(userId);

      return res.sendSuccess(stats, "Notification stats fetched successfully");
    } catch (error) {
      return res.sendError(
        error.message || "Failed to fetch notification stats"
      );
    }
  },

  /**
   * Test push notification (for development/testing)
   */
  async testPushNotification(req, res) {
    try {
      const userId = req.user?.id;
      const { title = "Test Notification", message = "This is a test notification" } = req.body;

      const payload = {
        title,
        body: message,
        icon: "/icon-192x192.png",
        badge: "/badge-72x72.png",
        data: {
          type: "TEST",
          url: "/",
        },
      };

      const result = await pushNotificationService.sendToUser(userId, payload);

      return res.sendSuccess(result, "Test notification sent");
    } catch (error) {
      return res.sendError(
        error.message || "Failed to send test notification"
      );
    }
  },
};

export default notificationController;

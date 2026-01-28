import taskDiscussionService from "../service/taskdiscussion.service.js";

const taskDiscussionController = {
    /**
     * Add a Discussion/Comment
     */
    async addDiscussion(req, res) {
        try {
            const { task_id } = req.params;
            const { message } = req.body;

            // Extract user details from request (Works for both Employee and User/Admin)
            const user = req.user || {};
            const user_id = user.id;
            const user_name = user.name || user.username || "Unknown";
            const user_email = user.email || "";
            const user_role = user.role || "";
            const user_image = user.image_url || null;

            let attachments = [];
            console.log("📎 req.file:", req.file);
            if (req.file) {
                attachments.push({
                    name: req.file.originalname,
                    url: req.file.location,
                    type: req.file.mimetype,
                    key: req.file.key,
                });
            }
            console.log("📎 attachments array:", attachments);

            const result = await taskDiscussionService.addDiscussion({
                task_id,
                user_id,
                user_name,
                user_email,
                user_role,
                user_image,
                message,
                attachments,
            });
            console.log("📎 result from service:", JSON.stringify(result, null, 2));

            return res.sendSuccess(result, "Discussion added successfully");
        } catch (error) {
            return res.sendError(error.message || "Failed to add discussion");
        }
    },

    /**
     * Get Discussions for a Task
     */
    async getDiscussions(req, res) {
        try {
            const { task_id } = req.params;
            const discussions = await taskDiscussionService.getDiscussionsByTask(task_id);
            return res.sendSuccess(discussions, "Discussions fetched successfully");
        } catch (error) {
            return res.sendError(error.message || "Failed to fetch discussions");
        }
    },

    /**
     * Delete Discussion
     */
    async deleteDiscussion(req, res) {
        try {
            const { id } = req.params;
            const user_id = req.user?.id;
            const result = await taskDiscussionService.deleteDiscussion(id, user_id);
            return res.sendSuccess(result, "Discussion deleted successfully");
        } catch (error) {
            return res.sendError(error.message || "Failed to delete discussion");
        }
    },
};

export default taskDiscussionController;

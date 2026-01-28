import { TaskDiscussion, Employee } from "../models/index.js";

const taskDiscussionService = {
    /**
     * Add a Discussion (comment) to a task
     */
    /**
     * Add a Discussion (comment) to a task
     */
    /**
     * Add a Discussion (comment) to a task
     */
    async addDiscussion({ task_id, user_id, user_name, user_email, user_role, user_image, message, attachments }) {
        // Create discussion
        const discussion = await TaskDiscussion.create({
            task_id,
            user_id,
            user_name,
            user_email,
            user_role,
            user_image,
            message,
            attachments,
        });

        // Return with user details structure expected by frontend
        const plain = discussion.get({ plain: true });

        // Parse attachments if it's a string
        let parsedAttachments = plain.attachments;
        if (typeof parsedAttachments === 'string') {
            try {
                parsedAttachments = JSON.parse(parsedAttachments);
            } catch (e) {
                parsedAttachments = [];
            }
        }

        return {
            ...plain,
            attachments: parsedAttachments, // Use parsed array instead of string
            user: {
                id: plain.user_id,
                name: plain.user_name || "Unknown",
                email: plain.user_email || "",
                image_url: plain.user_image || "",
            }
        };
    },

    /**
     * Get all discussions for a task
     */
    async getDiscussionsByTask(task_id) {
        const discussions = await TaskDiscussion.findAll({
            where: { task_id },
            order: [["createdAt", "ASC"]],
        });

        // Map to frontend structure
        return discussions.map(d => {
            const plain = d.get({ plain: true });

            // Parse attachments if it's a string
            let parsedAttachments = plain.attachments;
            if (typeof parsedAttachments === 'string') {
                try {
                    parsedAttachments = JSON.parse(parsedAttachments);
                } catch (e) {
                    parsedAttachments = [];
                }
            }

            return {
                ...plain,
                attachments: parsedAttachments, // Use parsed array instead of string
                user: {
                    id: plain.user_id,
                    name: plain.user_name || "Unknown",
                    email: plain.user_email || "",
                    image_url: plain.user_image || "",
                }
            };
        });
    },

    /**
     * Delete a discussion (soft delete)
     */
    async deleteDiscussion(id, user_id) {
        const discussion = await TaskDiscussion.findByPk(id);
        if (!discussion) throw new Error("Discussion not found");

        // Only allow deletion by creator or super admin (logic can be refined)
        // For now assuming controller handles permission check or we allow delete
        await discussion.destroy();
        return { message: "Discussion deleted" };
    }
};

export default taskDiscussionService;

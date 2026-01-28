// middleware/uploadDocument.js
import multer from "multer";
import { Upload } from "@aws-sdk/lib-storage";
import { s3Client } from "../config/spaces.js";
import { v4 as uuidv4 } from "uuid";
import path from "path";

const memoryStorage = multer.memoryStorage();
const upload = multer({
    storage: memoryStorage,
    limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB limit for documents
});

/**
 * Middleware factory: returns [multer.single(field), uploaderMiddleware]
 * Usage: uploadDocument('document') in your route.
 */
export const uploadDocument = (fieldName = "document") => {
    return [
        upload.single(fieldName),
        async (req, res, next) => {
            try {
                if (!req.file) return next();

                // create a stable key
                const ext = path.extname(req.file.originalname);
                const key = `documents/${uuidv4()}${ext}`;

                // configure upload params
                const params = {
                    Bucket: process.env.DO_SPACES_BUCKET,
                    Key: key,
                    Body: req.file.buffer,
                    ContentType: req.file.mimetype || "application/octet-stream",
                    ACL: "public-read",
                };

                const uploader = new Upload({
                    client: s3Client,
                    params,
                });

                await uploader.done();

                // attach useful info for controller
                req.file.key = key;
                req.file.location = `${process.env.DO_SPACES_CDN}/${key}`;

                return next();
            } catch (err) {
                console.error("Upload failed", err);
                return next(err);
            }
        },
    ];
};

export default uploadDocument;

const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const axios = require("axios");
const { Readable } = require("stream");

const Issue = require("../models/Issue");
const { ISSUE_CATEGORIES, ISSUE_STATUSES } = require("../models/Issue");
const cloudinary = require("../config/cloudinary");
const protectAdmin = require("../middleware/authMiddleware");

const router = express.Router();

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const PRIVATE_FOLDER = "mana-ooru-mana-balam/private-issues";

// Lightweight per-IP rate limiter for public issue submissions (no extra deps).
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_REQUESTS = 10;
const submissionBuckets = new Map();

function issueSubmissionRateLimit(req, res, next) {
    const now = Date.now();
    const forwarded = req.headers["x-forwarded-for"];
    const clientKey =
        (typeof forwarded === "string" ? forwarded.split(",")[0].trim() : "") ||
        req.socket?.remoteAddress ||
        "unknown";

    // Prune stale buckets occasionally to bound memory usage.
    if (submissionBuckets.size > 500) {
        for (const [key, entry] of submissionBuckets.entries()) {
            if (now > entry.resetAt) submissionBuckets.delete(key);
        }
    }

    const bucket = submissionBuckets.get(clientKey);
    if (!bucket || now > bucket.resetAt) {
        submissionBuckets.set(clientKey, {
            count: 1,
            resetAt: now + RATE_LIMIT_WINDOW_MS
        });
        return next();
    }

    if (bucket.count >= RATE_LIMIT_MAX_REQUESTS) {
        const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
        res.set("Retry-After", String(retryAfterSec));
        return res.status(429).json({
            success: false,
            message: "Too many issue submissions from this network. Please try again later."
        });
    }

    bucket.count += 1;
    next();
}

// Validate real image magic bytes to prevent spoofed MIME types.
function detectImageType(buffer) {
    if (!buffer || buffer.length < 12) return null;

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return { mime: "image/jpeg", ext: "jpg" };
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
    ) {
        return { mime: "image/png", ext: "png" };
    }

    // WebP: "RIFF"...."WEBP"
    if (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
        return { mime: "image/webp", ext: "webp" };
    }

    return null;
}

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
    fileFilter: (req, file, cb) => {
        if (!ALLOWED_MIME_TYPES.has((file.mimetype || "").toLowerCase())) {
            const err = new Error("Only JPG, PNG, and WebP image files are allowed.");
            err.statusCode = 400;
            return cb(err);
        }
        cb(null, true);
    }
});

function handleUploadMiddleware(req, res, next) {
    upload.single("photo")(req, res, (err) => {
        if (!err) return next();

        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                success: false,
                message: "Photograph must be 5 MB or smaller."
            });
        }

        return res.status(err.statusCode || 400).json({
            success: false,
            message: err.message || "Invalid image upload."
        });
    });
}

// Upload strictly as Cloudinary `authenticated` (private, non-public delivery).
function uploadPrivateImageToCloudinary(buffer, ext) {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: PRIVATE_FOLDER,
                resource_type: "image",
                type: "authenticated",
                access_mode: "authenticated",
                format: ext,
                transformation: [{ width: 1600, height: 1600, crop: "limit" }]
            },
            (error, result) => {
                if (error) return reject(error);
                resolve(result);
            }
        );

        Readable.from(buffer).pipe(stream);
    });
}

async function destroyPrivateImage(publicId, resourceType = "image", storageType = "authenticated") {
    if (!publicId) {
        return { ok: true, result: "none" };
    }

    const res = await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
        type: storageType,
        invalidate: true
    });

    const outcome = res?.result;
    if (outcome === "ok" || outcome === "not found") {
        return { ok: true, result: outcome };
    }

    throw new Error(`Unexpected storage deletion response: ${outcome || "unknown"}`);
}

function serializeAdminIssue(issue) {
    return {
        id: issue._id,
        title: issue.title,
        category: issue.category,
        description: issue.description,
        location: issue.location,
        hasImage: Boolean(issue.hasImage),
        status: issue.status,
        resolutionNote: issue.resolutionNote || "",
        resolvedAt: issue.resolvedAt || null,
        imageDeleteFailed: Boolean(issue.imageDeleteFailed),
        createdAt: issue.createdAt,
        updatedAt: issue.updatedAt
    };
}

// ================================================================
// PUBLIC ENDPOINT: Submit a new village issue (write-only, private)
// Does NOT return any list, private identifiers, or image URLs.
// ================================================================
router.post(
    "/",
    issueSubmissionRateLimit,
    handleUploadMiddleware,
    async (req, res) => {
        let uploadedAsset = null;

        try {
            const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
            const category = typeof req.body?.category === "string" ? req.body.category.trim() : "";
            const description =
                typeof req.body?.description === "string" ? req.body.description.trim() : "";
            const location =
                typeof req.body?.location === "string" ? req.body.location.trim() : "";

            if (!title || title.length < 3) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter an issue title (at least 3 characters)."
                });
            }

            if (title.length > 140) {
                return res.status(400).json({
                    success: false,
                    message: "Issue title must be 140 characters or fewer."
                });
            }

            if (!ISSUE_CATEGORIES.includes(category)) {
                return res.status(400).json({
                    success: false,
                    message: "Please select a valid issue category."
                });
            }

            if (!description || description.length < 10) {
                return res.status(400).json({
                    success: false,
                    message: "Please describe the issue in detail (at least 10 characters)."
                });
            }

            if (description.length > 2000) {
                return res.status(400).json({
                    success: false,
                    message: "Description must be 2000 characters or fewer."
                });
            }

            if (!location || location.length < 2) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide the village location or area."
                });
            }

            if (location.length > 200) {
                return res.status(400).json({
                    success: false,
                    message: "Location must be 200 characters or fewer."
                });
            }

            let imageMeta = {
                hasImage: false,
                imagePublicId: "",
                imageFormat: "",
                imageMimeType: "",
                imageResourceType: "image",
                imageStorageType: "authenticated"
            };

            if (req.file) {
                const detected = detectImageType(req.file.buffer);
                if (!detected) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid image file. Please upload a valid JPG, PNG, or WebP photograph."
                    });
                }

                if (
                    !process.env.CLOUDINARY_CLOUD_NAME ||
                    !process.env.CLOUDINARY_API_KEY ||
                    !process.env.CLOUDINARY_API_SECRET
                ) {
                    console.error("Private issue upload failed: Cloudinary credentials are missing.");
                    return res.status(503).json({
                        success: false,
                        message: "Private photo storage is currently unavailable. Please try again later."
                    });
                }

                uploadedAsset = await uploadPrivateImageToCloudinary(
                    req.file.buffer,
                    detected.ext
                );

                imageMeta = {
                    hasImage: true,
                    imagePublicId: uploadedAsset.public_id,
                    imageFormat: uploadedAsset.format || detected.ext,
                    imageMimeType: detected.mime,
                    imageResourceType: uploadedAsset.resource_type || "image",
                    imageStorageType: uploadedAsset.type || "authenticated"
                };
            }

            const issue = await Issue.create({
                title,
                category,
                description,
                location,
                ...imageMeta,
                status: "Pending",
                resolutionNote: "",
                resolvedAt: null
            });

            // Intentionally minimal confirmation payload — no image URL or private metadata.
            res.status(201).json({
                success: true,
                message: "Your issue has been submitted privately for review by village administrators.",
                referenceId: issue._id
            });
        } catch (error) {
            // Best-effort cleanup if Cloudinary succeeded but MongoDB save failed.
            if (uploadedAsset?.public_id) {
                await destroyPrivateImage(
                    uploadedAsset.public_id,
                    uploadedAsset.resource_type || "image",
                    uploadedAsset.type || "authenticated"
                ).catch((cleanupErr) => {
                    console.error("Orphaned private image cleanup failed:", cleanupErr.message);
                });
            }

            console.error("Issue submission error:", error.message);

            res.status(500).json({
                success: false,
                message: "Unable to submit issue right now. Please try again."
            });
        }
    }
);

// Explicitly deny public listing attempts.
router.get("/", (req, res) => {
    res.status(403).json({
        success: false,
        message: "Reported issues are private and cannot be accessed publicly."
    });
});

// ================================================================
// AUTHENTICATED ADMIN ENDPOINTS
// All active admins may review, update, and resolve village issues.
// ================================================================
router.use("/admin", protectAdmin);

// List all issues (supports optional ?status= and ?search= query filters)
router.get("/admin/all", async (req, res) => {
    try {
        const filter = {};
        const { status, search } = req.query;

        if (status && status !== "All") {
            if (!ISSUE_STATUSES.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status filter."
                });
            }
            filter.status = status;
        }

        if (typeof search === "string" && search.trim()) {
            const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const regex = new RegExp(escaped, "i");
            filter.$or = [
                { title: regex },
                { category: regex },
                { location: regex },
                { description: regex }
            ];
        }

        const issues = await Issue.find(filter).sort({ createdAt: -1 });

        const allIssues = await Issue.find().select("status");
        const summary = {
            total: allIssues.length,
            pending: allIssues.filter((i) => i.status === "Pending").length,
            underReview: allIssues.filter((i) => i.status === "Under Review").length,
            resolved: allIssues.filter((i) => i.status === "Resolved").length
        };

        res.status(200).json({
            success: true,
            summary,
            issues: issues.map(serializeAdminIssue)
        });
    } catch (error) {
        console.error("Load admin issues error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to load village issues."
        });
    }
});

// Retrieve a single issue for authorized admins
router.get("/admin/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid issue ID."
            });
        }

        const issue = await Issue.findById(id);

        if (!issue) {
            return res.status(404).json({
                success: false,
                message: "Issue not found."
            });
        }

        res.status(200).json({
            success: true,
            issue: serializeAdminIssue(issue)
        });
    } catch (error) {
        console.error("Get single issue error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to load issue details."
        });
    }
});

// Stream private photograph bytes only after JWT & active-admin verification.
// Never redirects to or exposes the Cloudinary URL or API credentials.
router.get("/admin/:id/image", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid issue ID."
            });
        }

        const issue = await Issue.findById(id).select(
            "hasImage imagePublicId imageFormat imageMimeType imageResourceType imageStorageType"
        );

        if (!issue) {
            return res.status(404).json({
                success: false,
                message: "Issue not found."
            });
        }

        if (!issue.hasImage || !issue.imagePublicId) {
            return res.status(404).json({
                success: false,
                message: "No photograph was uploaded for this issue."
            });
        }

        // Generate a short-lived (60s) signed private download URL strictly server-side.
        const expiresAt = Math.floor(Date.now() / 1000) + 60;
        const signedUrl = cloudinary.utils.private_download_url(
            issue.imagePublicId,
            issue.imageFormat || "jpg",
            {
                resource_type: issue.imageResourceType || "image",
                type: issue.imageStorageType || "authenticated",
                expires_at: expiresAt
            }
        );

        const upstream = await axios.get(signedUrl, {
            responseType: "arraybuffer",
            timeout: 15000,
            maxContentLength: MAX_IMAGE_BYTES + 1024 * 1024
        });

        const contentType =
            issue.imageMimeType || upstream.headers["content-type"] || "image/jpeg";

        res.set({
            "Content-Type": contentType,
            "Cache-Control": "private, no-store, no-cache, must-revalidate, max-age=0",
            Pragma: "no-cache",
            "X-Content-Type-Options": "nosniff"
        });

        res.status(200).send(Buffer.from(upstream.data));
    } catch (error) {
        console.error("Private issue image delivery error:", error.message);
        res.status(502).json({
            success: false,
            message: "Unable to retrieve private photograph."
        });
    }
});

// Update issue status (Pending -> Under Review -> Resolved) and/or resolution note
router.patch("/admin/:id/status", async (req, res) => {
    try {
        const { id } = req.params;
        const { status, resolutionNote } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid issue ID."
            });
        }

        if (status !== undefined && !ISSUE_STATUSES.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status value."
            });
        }

        if (resolutionNote !== undefined && typeof resolutionNote !== "string") {
            return res.status(400).json({
                success: false,
                message: "Resolution note must be text."
            });
        }

        const issue = await Issue.findById(id);

        if (!issue) {
            return res.status(404).json({
                success: false,
                message: "Issue not found."
            });
        }

        if (resolutionNote !== undefined) {
            const trimmedNote = resolutionNote.trim();
            if (trimmedNote.length > 1500) {
                return res.status(400).json({
                    success: false,
                    message: "Resolution note must be 1500 characters or fewer."
                });
            }
            issue.resolutionNote = trimmedNote;
        }

        if (status !== undefined) {
            issue.status = status;
            issue.resolvedAt = status === "Resolved" ? new Date() : null;
        }

        await issue.save();

        res.status(200).json({
            success: true,
            message: "Issue updated successfully.",
            issue: serializeAdminIssue(issue)
        });
    } catch (error) {
        console.error("Update issue status error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to update issue."
        });
    }
});

// Update resolution note directly
router.patch("/admin/:id/note", async (req, res) => {
    try {
        const { id } = req.params;
        const { resolutionNote } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid issue ID."
            });
        }

        if (typeof resolutionNote !== "string") {
            return res.status(400).json({
                success: false,
                message: "Resolution note must be text."
            });
        }

        const trimmedNote = resolutionNote.trim();
        if (trimmedNote.length > 1500) {
            return res.status(400).json({
                success: false,
                message: "Resolution note must be 1500 characters or fewer."
            });
        }

        const issue = await Issue.findByIdAndUpdate(
            id,
            { resolutionNote: trimmedNote },
            { new: true, runValidators: true }
        );

        if (!issue) {
            return res.status(404).json({
                success: false,
                message: "Issue not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Resolution note saved successfully.",
            issue: serializeAdminIssue(issue)
        });
    } catch (error) {
        console.error("Save resolution note error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to save resolution note."
        });
    }
});

// Delete an issue AND its private Cloudinary asset safely (no silent failures).
router.delete("/admin/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid issue ID."
            });
        }

        const issue = await Issue.findById(id).select(
            "hasImage imagePublicId imageResourceType imageStorageType imageDeleteFailed"
        );

        if (!issue) {
            return res.status(404).json({
                success: false,
                message: "Issue not found."
            });
        }

        if (issue.hasImage && issue.imagePublicId) {
            try {
                await destroyPrivateImage(
                    issue.imagePublicId,
                    issue.imageResourceType || "image",
                    issue.imageStorageType || "authenticated"
                );
            } catch (storageError) {
                console.error(
                    `Private image deletion failed for issue ${id}:`,
                    storageError.message
                );

                // Keep the DB record intact so admins can safely retry deletion.
                issue.imageDeleteFailed = true;
                await issue.save();

                return res.status(502).json({
                    success: false,
                    code: "IMAGE_DELETE_FAILED",
                    message:
                        "Could not delete the private photograph from storage. The issue record was kept so you can safely retry deletion."
                });
            }
        }

        await issue.deleteOne();

        res.status(200).json({
            success: true,
            message: issue.hasImage
                ? "Issue and its private photograph were deleted successfully."
                : "Issue deleted successfully.",
            deletedId: id
        });
    } catch (error) {
        console.error("Delete issue error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to delete issue."
        });
    }
});

module.exports = router;

const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const { Readable } = require("stream");

const Gallery = require("../models/Gallery");
const GalleryEvent = require("../models/GalleryEvent");
const cloudinary = require("../config/cloudinary");
const protectAdmin = require("../middleware/authMiddleware");

const router = express.Router();

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB per photo
const MAX_ALBUM_UPLOAD = 20;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const LEGACY_ARCHIVE_SLUG = "village-memories-archive";

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (req, file, cb) => {
        if (ALLOWED_MIME_TYPES.has((file.mimetype || "").toLowerCase())) {
            cb(null, true);
        } else {
            const err = new Error("Only JPG, PNG, and WebP image files are allowed.");
            err.statusCode = 400;
            cb(err);
        }
    }
});

function handleMulter(middleware) {
    return (req, res, next) => {
        middleware(req, res, (err) => {
            if (!err) return next();
            if (err.code === "LIMIT_FILE_SIZE") {
                return res.status(400).json({
                    success: false,
                    message: "Each image must be 5 MB or smaller."
                });
            }
            if (err.code === "LIMIT_UNEXPECTED_FILE") {
                return res.status(400).json({
                    success: false,
                    message: `Too many files uploaded (maximum ${MAX_ALBUM_UPLOAD} event photos at once).`
                });
            }
            return res.status(err.statusCode || 400).json({
                success: false,
                message: err.message || "Invalid image upload."
            });
        });
    };
}

function slugifyTitle(title) {
    return (title || "gallery-event")
        .toString()
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "") || "gallery-event";
}

async function generateUniqueSlug(title, excludeId = null) {
    const base = slugifyTitle(title);
    let candidate = base === LEGACY_ARCHIVE_SLUG ? `${base}-event` : base;
    let suffix = 2;

    while (true) {
        const query = { slug: candidate };
        if (excludeId) query._id = { $ne: excludeId };
        const existing = await GalleryEvent.findOne(query).select("_id");
        if (!existing) return candidate;
        candidate = `${base}-${suffix}`;
        suffix += 1;
    }
}

const uploadToCloudinary = (buffer, folder = "mana-ooru-mana-balam/gallery-events") => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder,
                transformation: [{ width: 1600, height: 1600, crop: "limit" }]
            },
            (error, result) => {
                if (error) reject(error);
                else resolve(result);
            }
        );

        Readable.from(buffer).pipe(stream);
    });
};

async function destroyCloudinaryAsset(publicId) {
    if (!publicId) return;
    await cloudinary.uploader.destroy(publicId, { invalidate: true });
}

function serializePublicEventCard(event) {
    return {
        _id: event._id,
        title: event.title,
        slug: event.slug,
        description: event.description || "",
        eventDate: event.eventDate || "",
        coverPhotoUrl: event.coverPhoto?.imageUrl || "",
        photoCount: Array.isArray(event.photos) ? event.photos.length : 0,
        publishedAt: event.publishedAt || event.createdAt,
        isLegacy: false
    };
}

function serializePublicEventDetail(event) {
    return {
        _id: event._id,
        title: event.title,
        slug: event.slug,
        description: event.description || "",
        eventDate: event.eventDate || "",
        coverPhotoUrl: event.coverPhoto?.imageUrl || "",
        photos: (event.photos || []).map((photo) => ({
            _id: photo._id,
            imageUrl: photo.imageUrl,
            caption: photo.caption || "",
            uploadedAt: photo.uploadedAt
        })),
        photoCount: Array.isArray(event.photos) ? event.photos.length : 0,
        publishedAt: event.publishedAt || event.createdAt,
        isLegacy: false
    };
}

function serializeAdminEvent(event) {
    return {
        _id: event._id,
        title: event.title,
        slug: event.slug,
        description: event.description || "",
        eventDate: event.eventDate || "",
        coverPhoto: {
            imageUrl: event.coverPhoto?.imageUrl || "",
            cloudinaryPublicId: event.coverPhoto?.cloudinaryPublicId || ""
        },
        photos: (event.photos || []).map((photo) => ({
            _id: photo._id,
            imageUrl: photo.imageUrl,
            cloudinaryPublicId: photo.cloudinaryPublicId,
            caption: photo.caption || "",
            uploadedAt: photo.uploadedAt
        })),
        photoCount: Array.isArray(event.photos) ? event.photos.length : 0,
        status: event.status,
        publishedAt: event.publishedAt,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt
    };
}

// ================================================================
// PUBLIC ENDPOINTS (Published events & photos only)
// ================================================================

// Public: Event album listing (cover photo + metadata + count; no full photo dumps)
router.get("/events", async (req, res) => {
    try {
        const events = await GalleryEvent.find({ status: "Published" })
            .sort({ eventDate: -1, publishedAt: -1, createdAt: -1 });

        const eventCards = events.map(serializePublicEventCard);

        // Preserve any existing published legacy Gallery photos inside an archive album
        const legacyPhotos = await Gallery.find({ status: "Published" })
            .sort({ createdAt: -1 });

        if (legacyPhotos.length > 0) {
            eventCards.push({
                _id: "legacy-archive",
                title: "Village Memories Archive",
                slug: LEGACY_ARCHIVE_SLUG,
                description: "Earlier published photographs from Datti Venkayyapeta.",
                eventDate: "",
                coverPhotoUrl: legacyPhotos[0].imageUrl,
                photoCount: legacyPhotos.length,
                publishedAt: legacyPhotos[0].publishedAt || legacyPhotos[0].createdAt,
                isLegacy: true
            });
        }

        res.json({
            success: true,
            count: eventCards.length,
            events: eventCards
        });
    } catch (error) {
        console.error("Load public gallery events error:", error.message);
        res.status(500).json({ success: false, message: "Unable to load gallery events." });
    }
});

// Public: Single published event album with ONLY that event's photos
router.get("/events/:slug", async (req, res) => {
    try {
        const slug = (req.params.slug || "").trim().toLowerCase();

        if (!slug) {
            return res.status(400).json({ success: false, message: "Invalid event slug." });
        }

        if (slug === LEGACY_ARCHIVE_SLUG) {
            const legacyPhotos = await Gallery.find({ status: "Published" })
                .sort({ createdAt: -1 });

            if (legacyPhotos.length === 0) {
                return res.status(404).json({ success: false, message: "Gallery event not found." });
            }

            return res.json({
                success: true,
                event: {
                    _id: "legacy-archive",
                    title: "Village Memories Archive",
                    slug: LEGACY_ARCHIVE_SLUG,
                    description: "Earlier published photographs from Datti Venkayyapeta.",
                    eventDate: "",
                    coverPhotoUrl: legacyPhotos[0].imageUrl,
                    photos: legacyPhotos.map((p) => ({
                        _id: p._id,
                        imageUrl: p.imageUrl,
                        caption: p.title || p.description || "",
                        uploadedAt: p.createdAt
                    })),
                    photoCount: legacyPhotos.length,
                    publishedAt: legacyPhotos[0].publishedAt || legacyPhotos[0].createdAt,
                    isLegacy: true
                }
            });
        }

        const event = await GalleryEvent.findOne({ slug, status: "Published" });

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Gallery event not found."
            });
        }

        res.json({
            success: true,
            event: serializePublicEventDetail(event)
        });
    } catch (error) {
        console.error("Load single gallery event error:", error.message);
        res.status(500).json({ success: false, message: "Unable to load gallery album." });
    }
});

// Public legacy endpoint (kept for backward compatibility)
router.get("/", async (req, res) => {
    try {
        const photos = await Gallery.find({ status: "Published" })
            .sort({ createdAt: -1 });

        res.json({ success: true, count: photos.length, photos });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ================================================================
// AUTHENTICATED ADMIN ENDPOINTS
// ================================================================
router.use(protectAdmin);

// Admin: List all gallery events + any legacy single photos
router.get("/admin/events", async (req, res) => {
    try {
        const [events, legacyPhotos] = await Promise.all([
            GalleryEvent.find().sort({ eventDate: -1, createdAt: -1 }),
            Gallery.find().sort({ createdAt: -1 })
        ]);

        res.json({
            success: true,
            count: events.length,
            events: events.map(serializeAdminEvent),
            legacyPhotos
        });
    } catch (error) {
        console.error("Admin load gallery events error:", error.message);
        res.status(500).json({ success: false, message: "Unable to load gallery events." });
    }
});

// Admin: Create a new gallery event with separate cover photo + multiple event photos
router.post(
    "/admin/events",
    handleMulter(
        upload.fields([
            { name: "coverPhoto", maxCount: 1 },
            { name: "photos", maxCount: MAX_ALBUM_UPLOAD }
        ])
    ),
    async (req, res) => {
        const uploadedIds = [];

        try {
            const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
            const description =
                typeof req.body?.description === "string" ? req.body.description.trim() : "";
            const eventDate =
                typeof req.body?.eventDate === "string" ? req.body.eventDate.trim() : "";

            if (!title || title.length < 2) {
                return res.status(400).json({
                    success: false,
                    message: "Event title must be at least 2 characters."
                });
            }

            const coverFile = req.files?.coverPhoto?.[0];
            if (!coverFile) {
                return res.status(400).json({
                    success: false,
                    message: "Please upload a separate cover photo for the event."
                });
            }

            const slug = await generateUniqueSlug(title);
            const uploadedCover = await uploadToCloudinary(coverFile.buffer);
            uploadedIds.push(uploadedCover.public_id);

            const albumFiles = req.files?.photos || [];
            const uploadedPhotos = [];

            for (const file of albumFiles) {
                const uploaded = await uploadToCloudinary(file.buffer);
                uploadedIds.push(uploaded.public_id);
                uploadedPhotos.push({
                    imageUrl: uploaded.secure_url,
                    cloudinaryPublicId: uploaded.public_id,
                    caption: "",
                    uploadedAt: new Date()
                });
            }

            const event = await GalleryEvent.create({
                title,
                slug,
                description,
                eventDate,
                coverPhoto: {
                    imageUrl: uploadedCover.secure_url,
                    cloudinaryPublicId: uploadedCover.public_id
                },
                photos: uploadedPhotos,
                status: "Draft",
                publishedBy: req.admin?.id || null
            });

            res.status(201).json({
                success: true,
                message: "Gallery event created successfully.",
                event: serializeAdminEvent(event)
            });
        } catch (error) {
            // Roll back any uploaded Cloudinary assets if DB creation fails.
            await Promise.allSettled(uploadedIds.map((id) => destroyCloudinaryAsset(id)));

            if (error.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "A gallery event with a similar title already exists."
                });
            }

            console.error("Create gallery event error:", error.message);
            res.status(500).json({
                success: false,
                message: "Unable to create gallery event."
            });
        }
    }
);

// Admin: Edit event details, replace cover photo, and/or add more photos
router.put(
    "/admin/events/:id",
    handleMulter(
        upload.fields([
            { name: "coverPhoto", maxCount: 1 },
            { name: "photos", maxCount: MAX_ALBUM_UPLOAD }
        ])
    ),
    async (req, res) => {
        const newlyUploadedIds = [];

        try {
            const { id } = req.params;
            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({ success: false, message: "Invalid event ID." });
            }

            const event = await GalleryEvent.findById(id);
            if (!event) {
                return res.status(404).json({ success: false, message: "Gallery event not found." });
            }

            let oldCoverPublicId = "";

            if (req.body?.title !== undefined) {
                const trimmedTitle = req.body.title.trim();
                if (trimmedTitle.length < 2) {
                    return res.status(400).json({
                        success: false,
                        message: "Event title must be at least 2 characters."
                    });
                }
                if (trimmedTitle !== event.title) {
                    event.title = trimmedTitle;
                    event.slug = await generateUniqueSlug(trimmedTitle, event._id);
                }
            }

            if (req.body?.description !== undefined) {
                event.description = req.body.description.trim();
            }

            if (req.body?.eventDate !== undefined) {
                event.eventDate = req.body.eventDate.trim();
            }

            const coverFile = req.files?.coverPhoto?.[0];
            if (coverFile) {
                const uploadedCover = await uploadToCloudinary(coverFile.buffer);
                newlyUploadedIds.push(uploadedCover.public_id);
                oldCoverPublicId = event.coverPhoto?.cloudinaryPublicId || "";
                event.coverPhoto = {
                    imageUrl: uploadedCover.secure_url,
                    cloudinaryPublicId: uploadedCover.public_id
                };
            }

            const albumFiles = req.files?.photos || [];
            for (const file of albumFiles) {
                const uploaded = await uploadToCloudinary(file.buffer);
                newlyUploadedIds.push(uploaded.public_id);
                event.photos.push({
                    imageUrl: uploaded.secure_url,
                    cloudinaryPublicId: uploaded.public_id,
                    caption: "",
                    uploadedAt: new Date()
                });
            }

            await event.save();

            if (oldCoverPublicId) {
                await destroyCloudinaryAsset(oldCoverPublicId).catch((err) => {
                    console.error("Failed to remove old cover photo:", err.message);
                });
            }

            res.json({
                success: true,
                message: "Gallery event updated successfully.",
                event: serializeAdminEvent(event)
            });
        } catch (error) {
            await Promise.allSettled(newlyUploadedIds.map((id) => destroyCloudinaryAsset(id)));
            console.error("Update gallery event error:", error.message);
            res.status(500).json({ success: false, message: "Unable to update gallery event." });
        }
    }
);

// Admin: Publish / Unpublish a gallery event
router.patch("/admin/events/:id/status", async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid event ID." });
        }

        const event = await GalleryEvent.findById(id);
        if (!event) {
            return res.status(404).json({ success: false, message: "Gallery event not found." });
        }

        event.status = event.status === "Published" ? "Draft" : "Published";
        event.publishedAt = event.status === "Published" ? new Date() : null;
        await event.save();

        res.json({
            success: true,
            message:
                event.status === "Published"
                    ? "Gallery event published."
                    : "Gallery event moved to draft.",
            event: serializeAdminEvent(event)
        });
    } catch (error) {
        console.error("Toggle gallery event status error:", error.message);
        res.status(500).json({ success: false, message: "Unable to update event status." });
    }
});

// Admin: Remove a single photo from an event album (and Cloudinary)
router.delete("/admin/events/:id/photos/:photoId", async (req, res) => {
    try {
        const { id, photoId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(photoId)) {
            return res.status(400).json({ success: false, message: "Invalid event or photo ID." });
        }

        const event = await GalleryEvent.findById(id);
        if (!event) {
            return res.status(404).json({ success: false, message: "Gallery event not found." });
        }

        const photo = event.photos.id(photoId);
        if (!photo) {
            return res.status(404).json({ success: false, message: "Photo not found in this event." });
        }

        const publicId = photo.cloudinaryPublicId;

        if (publicId) {
            try {
                await destroyCloudinaryAsset(publicId);
            } catch (storageError) {
                console.error("Delete event photo storage error:", storageError.message);
                return res.status(502).json({
                    success: false,
                    message: "Could not delete the photo from cloud storage. Please try again."
                });
            }
        }

        photo.deleteOne();
        await event.save();

        res.json({
            success: true,
            message: "Photo removed from event album.",
            event: serializeAdminEvent(event)
        });
    } catch (error) {
        console.error("Delete single event photo error:", error.message);
        res.status(500).json({ success: false, message: "Unable to remove photo." });
    }
});

// Admin: Delete an entire event album and ALL associated Cloudinary photos
router.delete("/admin/events/:id", async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid event ID." });
        }

        const event = await GalleryEvent.findById(id);
        if (!event) {
            return res.status(404).json({ success: false, message: "Gallery event not found." });
        }

        const assetIds = [
            event.coverPhoto?.cloudinaryPublicId,
            ...(event.photos || []).map((p) => p.cloudinaryPublicId)
        ].filter(Boolean);

        const failedDeletes = [];
        for (const publicId of assetIds) {
            try {
                await destroyCloudinaryAsset(publicId);
            } catch (storageErr) {
                console.error(`Failed to delete Cloudinary asset ${publicId}:`, storageErr.message);
                failedDeletes.push(publicId);
            }
        }

        if (failedDeletes.length > 0) {
            return res.status(502).json({
                success: false,
                message: `Failed to delete ${failedDeletes.length} stored image(s). The event record was kept so you can retry safely.`
            });
        }

        await event.deleteOne();

        res.json({
            success: true,
            message: "Gallery event and all its photographs were deleted successfully."
        });
    } catch (error) {
        console.error("Delete gallery event error:", error.message);
        res.status(500).json({ success: false, message: "Unable to delete gallery event." });
    }
});

// ================================================================
// LEGACY SINGLE-PHOTO ADMIN ENDPOINTS (backward compatibility)
// ================================================================

router.get("/admin/all", async (req, res) => {
    try {
        const photos = await Gallery.find().sort({ createdAt: -1 });
        res.json({ success: true, count: photos.length, photos });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post("/admin", handleMulter(upload.single("image")), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload an image"
            });
        }

        const uploadedImage = await uploadToCloudinary(req.file.buffer, "mana-ooru-mana-balam/gallery");

        const photo = await Gallery.create({
            title: req.body.title,
            description: req.body.description || "",
            imageUrl: uploadedImage.secure_url,
            cloudinaryPublicId: uploadedImage.public_id,
            status: "Draft",
            publishedBy: req.admin?.id || null
        });

        res.status(201).json({ success: true, photo });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.put("/admin/:id", handleMulter(upload.single("image")), async (req, res) => {
    try {
        const photo = await Gallery.findById(req.params.id);

        if (!photo) {
            return res.status(404).json({
                success: false,
                message: "Photo not found"
            });
        }

        if (req.body.title !== undefined) photo.title = req.body.title;
        if (req.body.description !== undefined) {
            photo.description = req.body.description;
        }

        if (req.file) {
            const uploadedImage = await uploadToCloudinary(req.file.buffer, "mana-ooru-mana-balam/gallery");
            const oldPublicId = photo.cloudinaryPublicId;

            photo.imageUrl = uploadedImage.secure_url;
            photo.cloudinaryPublicId = uploadedImage.public_id;

            await photo.save();

            if (oldPublicId) {
                await destroyCloudinaryAsset(oldPublicId).catch(console.error);
            }

            return res.json({ success: true, photo });
        }

        await photo.save();
        res.json({ success: true, photo });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.patch("/admin/:id/status", async (req, res) => {
    try {
        const photo = await Gallery.findById(req.params.id);

        if (!photo) {
            return res.status(404).json({
                success: false,
                message: "Photo not found"
            });
        }

        photo.status =
            photo.status === "Published" ? "Draft" : "Published";

        photo.publishedAt =
            photo.status === "Published" ? new Date() : null;

        await photo.save();

        res.json({ success: true, photo });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.delete("/admin/:id", async (req, res) => {
    try {
        const photo = await Gallery.findById(req.params.id);

        if (!photo) {
            return res.status(404).json({
                success: false,
                message: "Photo not found"
            });
        }

        if (photo.cloudinaryPublicId) {
            await destroyCloudinaryAsset(photo.cloudinaryPublicId);
        }

        await photo.deleteOne();

        res.json({
            success: true,
            message: "Photo deleted successfully"
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;

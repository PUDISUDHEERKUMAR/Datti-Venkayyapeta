
const express = require("express");
const multer = require("multer");
const { Readable } = require("stream");

const Gallery = require("../models/Gallery");
const cloudinary = require("../config/cloudinary");
const protectAdmin = require("../middleware/authMiddleware");

const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Only image files are allowed"));
        }
    }
});

const uploadToCloudinary = (buffer) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "mana-ooru-mana-balam/gallery",
                transformation: [
                    { width: 1600, height: 1600, crop: "limit" }
                ]
            },
            (error, result) => {
                if (error) reject(error);
                else resolve(result);
            }
        );

        Readable.from(buffer).pipe(stream);
    });
};

// Public: published photos
router.get("/", async (req, res) => {
    try {
        const photos = await Gallery.find({ status: "Published" })
            .sort({ createdAt: -1 });

        res.json({ success: true, count: photos.length, photos });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Protect admin routes
router.use(protectAdmin);

// Admin: all photos
router.get("/admin/all", async (req, res) => {
    try {
        const photos = await Gallery.find().sort({ createdAt: -1 });
        res.json({ success: true, count: photos.length, photos });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Admin: add photo
router.post("/admin", upload.single("image"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload an image"
            });
        }

        const uploadedImage = await uploadToCloudinary(req.file.buffer);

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

// Admin: edit photo
router.put("/admin/:id", upload.single("image"), async (req, res) => {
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
            const uploadedImage = await uploadToCloudinary(req.file.buffer);
            const oldPublicId = photo.cloudinaryPublicId;

            photo.imageUrl = uploadedImage.secure_url;
            photo.cloudinaryPublicId = uploadedImage.public_id;

            await photo.save();

            if (oldPublicId) {
                await cloudinary.uploader.destroy(oldPublicId);
            }

            return res.json({ success: true, photo });
        }

        await photo.save();
        res.json({ success: true, photo });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Admin: publish / unpublish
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

// Admin: delete photo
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
            await cloudinary.uploader.destroy(photo.cloudinaryPublicId);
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

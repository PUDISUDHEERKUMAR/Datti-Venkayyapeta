
const express = require("express");
const multer = require("multer");
const { Readable } = require("stream");
const Student = require("../models/Student");
const cloudinary = require("../config/cloudinary");
const protectAdmin = require("../middleware/authMiddleware");

const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }
});

const uploadToCloudinary = (buffer) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder: "mana-ooru-mana-balam/students" },
            (error, result) => {
                if (error) return reject(error);
                resolve(result);
            }
        );

        Readable.from(buffer).pipe(stream);
    });
};

// Public: Get published student achievements
router.get("/", async (req, res) => {
    try {
        const students = await Student.find({ status: "Published" })
            .sort({ date: -1, createdAt: -1 });

        res.json({ success: true, students });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch student achievements"
        });
    }
});

// Admin: Get all students
router.get("/admin/all", protectAdmin, async (req, res) => {
    try {
        const students = await Student.find().sort({ createdAt: -1 });
        res.json({ success: true, students });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch students"
        });
    }
});

// Admin: Add student
router.post("/admin", protectAdmin, upload.single("photo"), async (req, res) => {
    try {
        const { name, achievement, category, date, description, status } = req.body;

        let photoUrl = "";
        let cloudinaryPublicId = "";

        if (req.file) {
            const uploaded = await uploadToCloudinary(req.file.buffer);
            photoUrl = uploaded.secure_url;
            cloudinaryPublicId = uploaded.public_id;
        }

        const student = await Student.create({
            name,
            achievement,
            category,
            date,
            description,
            photoUrl,
            cloudinaryPublicId,
            status: status === "Published" ? "Published" : "Draft",
            publishedAt: status === "Published" ? new Date() : null
        });

        res.status(201).json({ success: true, student });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message || "Unable to add student"
        });
    }
});

// Admin: Update student
router.put("/admin/:id", protectAdmin, upload.single("photo"), async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        const { name, achievement, category, date, description, removePhoto } = req.body;

        student.name = name;
        student.achievement = achievement;
        student.category = category;
        student.date = date;
        student.description = description;

        let oldPublicId = "";

        if (req.file) {
            const uploaded = await uploadToCloudinary(req.file.buffer);

            oldPublicId = student.cloudinaryPublicId;
            student.photoUrl = uploaded.secure_url;
            student.cloudinaryPublicId = uploaded.public_id;
        } else if (removePhoto === "true") {
            oldPublicId = student.cloudinaryPublicId;
            student.photoUrl = "";
            student.cloudinaryPublicId = "";
        }

        await student.save();

        if (oldPublicId) {
            await cloudinary.uploader.destroy(oldPublicId).catch(console.error);
        }

        res.json({ success: true, student });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message || "Unable to update student"
        });
    }
});

// Admin: Publish or unpublish
router.patch("/admin/:id/status", protectAdmin, async (req, res) => {
    try {
        const { status } = req.body;

        if (!["Draft", "Published"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status"
            });
        }

        const student = await Student.findByIdAndUpdate(
            req.params.id,
            {
                status,
                publishedAt: status === "Published" ? new Date() : null
            },
            { new: true, runValidators: true }
        );

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        res.json({ success: true, student });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to update student status"
        });
    }
});

// Admin: Delete student
router.delete("/admin/:id", protectAdmin, async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        await student.deleteOne();

        if (student.cloudinaryPublicId) {
            await cloudinary.uploader
                .destroy(student.cloudinaryPublicId)
                .catch(console.error);
        }

        res.json({ success: true, message: "Student deleted successfully" });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to delete student"
        });
    }
});

module.exports = router;

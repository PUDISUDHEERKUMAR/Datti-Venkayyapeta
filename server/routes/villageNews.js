
const express = require("express");
const mongoose = require("mongoose");
const VillageNews = require("../models/VillageNews");
const protectAdmin = require("../middleware/authMiddleware");

const router = express.Router();

// ==========================================
// 1. PUBLIC: GET PUBLISHED NEWS
// GET /api/village-news
// ==========================================

router.get("/", async (req, res) => {
    try {
        const news = await VillageNews.find({
            status: "Published"
        }).sort({ publishedAt: -1, createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: news.length,
            news
        });

    } catch (error) {
        console.error("Public village news error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch village news"
        });
    }
});

// ==========================================
// ADMIN ROUTES
// ==========================================

router.use(protectAdmin);

// ==========================================
// 2. ADMIN: GET ALL NEWS
// GET /api/village-news/admin/all
// ==========================================

router.get("/admin/all", async (req, res) => {
    try {
        const news = await VillageNews.find().sort({
            createdAt: -1
        });

        return res.status(200).json({
            success: true,
            count: news.length,
            news
        });

    } catch (error) {
        console.error("Admin get news error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch news"
        });
    }
});

// ==========================================
// 3. ADMIN: ADD NEWS
// POST /api/village-news/admin
// ==========================================

router.post("/admin", async (req, res) => {
    try {
        const { title, category, description } = req.body;

        if (!title || !category || !description) {
            return res.status(400).json({
                success: false,
                message: "Title, category and description are required"
            });
        }

        const news = await VillageNews.create({
            title,
            category,
            description,
            status: "Draft"
        });

        return res.status(201).json({
            success: true,
            message: "News added successfully",
            news
        });

    } catch (error) {
        console.error("Add news error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to add news",
            error: error.message
        });
    }
});

// ==========================================
// 4. ADMIN: EDIT NEWS
// PUT /api/village-news/admin/:id
// ==========================================

router.put("/admin/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid news ID"
            });
        }

        const { title, category, description } = req.body;

        const updatedNews = await VillageNews.findByIdAndUpdate(
            req.params.id,
            { title, category, description },
            { new: true, runValidators: true }
        );

        if (!updatedNews) {
            return res.status(404).json({
                success: false,
                message: "News not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "News updated successfully",
            news: updatedNews
        });

    } catch (error) {
        console.error("Update news error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update news",
            error: error.message
        });
    }
});

// ==========================================
// 5. ADMIN: PUBLISH / UNPUBLISH
// PATCH /api/village-news/admin/:id/status
// ==========================================

router.patch("/admin/:id/status", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid news ID"
            });
        }

        const { status } = req.body;

        if (!["Draft", "Published"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid news status"
            });
        }

        const updateData = {
            status,
            publishedBy: status === "Published"
                ? req.admin?.id || null
                : null,
            publishedAt: status === "Published"
                ? new Date()
                : null
        };

        const updatedNews = await VillageNews.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!updatedNews) {
            return res.status(404).json({
                success: false,
                message: "News not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: `News ${status.toLowerCase()} successfully`,
            news: updatedNews
        });

    } catch (error) {
        console.error("News status update error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update news status"
        });
    }
});

// ==========================================
// 6. ADMIN: DELETE NEWS
// DELETE /api/village-news/admin/:id
// ==========================================

router.delete("/admin/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid news ID"
            });
        }

        const deletedNews = await VillageNews.findByIdAndDelete(
            req.params.id
        );

        if (!deletedNews) {
            return res.status(404).json({
                success: false,
                message: "News not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "News deleted successfully"
        });

    } catch (error) {
        console.error("Delete news error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete news"
        });
    }
});

module.exports = router;

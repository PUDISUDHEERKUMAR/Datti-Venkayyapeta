
const express = require("express");
const mongoose = require("mongoose");
const Event = require("../models/Event");
const protectAdmin = require("../middleware/authMiddleware");

const router = express.Router();

// ==========================================
// 1. PUBLIC: GET UPCOMING PUBLISHED EVENTS
// GET /api/events
// ==========================================

router.get("/", async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayString = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, "0"),
            String(today.getDate()).padStart(2, "0")
        ].join("-");

        const events = await Event.find({
            status: "Published",
            date: { $gte: todayString }
        }).sort({ date: 1, time: 1 }).limit(5);

        return res.status(200).json({
            success: true,
            count: events.length,
            events
        });

    } catch (error) {
        console.error("Public events error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch upcoming events"
        });
    }
});

// ==========================================
// ADMIN ROUTES
// ==========================================

router.use(protectAdmin);

// ==========================================
// 2. ADMIN: GET ALL EVENTS
// GET /api/events/admin/all
// ==========================================

router.get("/admin/all", async (req, res) => {
    try {
        const events = await Event.find().sort({
            createdAt: -1
        });

        return res.status(200).json({
            success: true,
            count: events.length,
            events
        });

    } catch (error) {
        console.error("Admin get events error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch events"
        });
    }
});

// ==========================================
// 3. ADMIN: ADD EVENT
// POST /api/events/admin
// ==========================================

router.post("/admin", async (req, res) => {
    try {
        const {
            title,
            date,
            time,
            location,
            description
        } = req.body;

        if (!title || !date || !time || !location || !description) {
            return res.status(400).json({
                success: false,
                message: "Please fill all event fields"
            });
        }

        const newEvent = await Event.create({
            title,
            date,
            time,
            location,
            description,
            status: "Draft"
        });

        return res.status(201).json({
            success: true,
            message: "Event added successfully",
            event: newEvent
        });

    } catch (error) {
        console.error("Add event error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to add event",
            error: error.message
        });
    }
});

// ==========================================
// 4. ADMIN: EDIT EVENT
// PUT /api/events/admin/:id
// ==========================================

router.put("/admin/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID"
            });
        }

        const {
            title,
            date,
            time,
            location,
            description
        } = req.body;

        const updatedEvent = await Event.findByIdAndUpdate(
            req.params.id,
            {
                title,
                date,
                time,
                location,
                description
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedEvent) {
            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Event updated successfully",
            event: updatedEvent
        });

    } catch (error) {
        console.error("Update event error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update event",
            error: error.message
        });
    }
});

// ==========================================
// 5. ADMIN: PUBLISH / UNPUBLISH EVENT
// PATCH /api/events/admin/:id/status
// ==========================================

router.patch("/admin/:id/status", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID"
            });
        }

        const { status } = req.body;

        if (!["Draft", "Published"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event status"
            });
        }

        const updatedEvent = await Event.findByIdAndUpdate(
            req.params.id,
            {
                status,
                publishedBy: status === "Published"
                    ? req.admin?.id || null
                    : null,
                publishedAt: status === "Published"
                    ? new Date()
                    : null
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedEvent) {
            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: `Event ${status.toLowerCase()} successfully`,
            event: updatedEvent
        });

    } catch (error) {
        console.error("Event status error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update event status"
        });
    }
});

// ==========================================
// 6. ADMIN: DELETE EVENT
// DELETE /api/events/admin/:id
// ==========================================

router.delete("/admin/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID"
            });
        }

        const deletedEvent = await Event.findByIdAndDelete(
            req.params.id
        );

        if (!deletedEvent) {
            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Event deleted successfully"
        });

    } catch (error) {
        console.error("Delete event error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete event"
        });
    }
});

module.exports = router;

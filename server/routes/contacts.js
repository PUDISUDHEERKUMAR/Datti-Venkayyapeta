
const express = require("express");
const Contact = require("../models/Contact");
const protectAdmin = require("../middleware/authMiddleware");

const router = express.Router();

// Public: Get published contacts
router.get("/", async (req, res) => {
    try {
        const contacts = await Contact.find({ status: "Published" })
            .sort({ createdAt: -1 });

        res.json({ success: true, contacts });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch contacts"
        });
    }
});

// Admin: Get all contacts
router.get("/admin/all", protectAdmin, async (req, res) => {
    try {
        const contacts = await Contact.find().sort({ createdAt: -1 });

        res.json({ success: true, contacts });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch contacts"
        });
    }
});

// Admin: Add contact
router.post("/admin", protectAdmin, async (req, res) => {
    try {
        const { name, service, phone, address } = req.body;

        if (!/^[0-9]{10}$/.test(phone || "")) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit mobile number"
            });
        }

        const contact = await Contact.create({
            name,
            service,
            phone,
            address,
            status: "Draft"
        });

        res.status(201).json({ success: true, contact });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message || "Unable to add contact"
        });
    }
});

// Admin: Update contact
router.put("/admin/:id", protectAdmin, async (req, res) => {
    try {
        const { name, service, phone, address } = req.body;

        if (!/^[0-9]{10}$/.test(phone || "")) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit mobile number"
            });
        }

        const contact = await Contact.findByIdAndUpdate(
            req.params.id,
            { name, service, phone, address },
            { new: true, runValidators: true }
        );

        if (!contact) {
            return res.status(404).json({
                success: false,
                message: "Contact not found"
            });
        }

        res.json({ success: true, contact });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message || "Unable to update contact"
        });
    }
});

// Admin: Publish / Unpublish
router.patch("/admin/:id/status", protectAdmin, async (req, res) => {
    try {
        const { status } = req.body;

        if (!["Draft", "Published"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status"
            });
        }

        const contact = await Contact.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        );

        if (!contact) {
            return res.status(404).json({
                success: false,
                message: "Contact not found"
            });
        }

        res.json({ success: true, contact });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to update contact status"
        });
    }
});

// Admin: Delete contact
router.delete("/admin/:id", protectAdmin, async (req, res) => {
    try {
        const contact = await Contact.findByIdAndDelete(req.params.id);

        if (!contact) {
            return res.status(404).json({
                success: false,
                message: "Contact not found"
            });
        }

        res.json({
            success: true,
            message: "Contact deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to delete contact"
        });
    }
});

module.exports = router;

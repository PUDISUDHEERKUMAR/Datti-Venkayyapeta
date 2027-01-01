const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Admin = require("../models/Admin");
const { protectAdmin, requireSuperAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

const USERNAME_PATTERN = /^[a-z0-9._-]+$/;
const PASSWORD_STRENGTH_MESSAGE =
    "Password must be at least 8 characters and include an uppercase letter, a lowercase letter, and a number.";

function isStrongPassword(password) {
    return (
        typeof password === "string" &&
        password.length >= 8 &&
        password.length <= 128 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /[0-9]/.test(password)
    );
}

function serializeAdmin(admin) {
    return {
        id: admin._id,
        fullName: admin.fullName || admin.username,
        username: admin.username,
        role: admin.role,
        isActive: Boolean(admin.isActive),
        createdAt: admin.createdAt,
        updatedAt: admin.updatedAt
    };
}

// Every route in this router requires an active, authenticated superadmin.
router.use(protectAdmin, requireSuperAdmin);

// List all admin accounts (never returning password hashes)
router.get("/", async (req, res) => {
    try {
        const admins = await Admin.find()
            .select("fullName username role isActive createdAt updatedAt")
            .sort({ role: -1, createdAt: -1 });

        res.status(200).json({
            success: true,
            admins: admins.map(serializeAdmin)
        });
    } catch (error) {
        console.error("List admins error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load admin accounts."
        });
    }
});

// Create a new standard admin account
router.post("/", async (req, res) => {
    try {
        const { fullName, username, password, confirmPassword } = req.body || {};

        const trimmedFullName = typeof fullName === "string" ? fullName.trim() : "";
        const normalizedUsername =
            typeof username === "string" ? username.trim().toLowerCase() : "";

        if (!trimmedFullName || trimmedFullName.length < 2) {
            return res.status(400).json({
                success: false,
                message: "Full name must be at least 2 characters."
            });
        }

        if (trimmedFullName.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Full name must be 100 characters or fewer."
            });
        }

        if (
            !normalizedUsername ||
            normalizedUsername.length < 3 ||
            normalizedUsername.length > 30 ||
            !USERNAME_PATTERN.test(normalizedUsername)
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Username must be 3–30 characters using lowercase letters, numbers, dots, underscores, or hyphens."
            });
        }

        if (!isStrongPassword(password)) {
            return res.status(400).json({
                success: false,
                message: PASSWORD_STRENGTH_MESSAGE
            });
        }

        if (typeof confirmPassword !== "string" || confirmPassword !== password) {
            return res.status(400).json({
                success: false,
                message: "Password and confirm password do not match."
            });
        }

        const existingAdmin = await Admin.findOne({ username: normalizedUsername });

        if (existingAdmin) {
            return res.status(409).json({
                success: false,
                message: "An admin account with this username already exists."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        // Explicitly force role: "admin" and isActive: true so callers cannot escalate privileges.
        const newAdmin = await Admin.create({
            fullName: trimmedFullName,
            username: normalizedUsername,
            password: hashedPassword,
            role: "admin",
            isActive: true
        });

        res.status(201).json({
            success: true,
            message: "Admin account created successfully.",
            admin: serializeAdmin(newAdmin)
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An admin account with this username already exists."
            });
        }

        console.error("Create admin error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to create admin account."
        });
    }
});

// Activate or deactivate an admin account
router.patch("/:id/status", async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid admin account ID."
            });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Account status (isActive) must be a boolean."
            });
        }

        const targetAdmin = await Admin.findById(id).select(
            "fullName username role isActive createdAt updatedAt"
        );

        if (!targetAdmin) {
            return res.status(404).json({
                success: false,
                message: "Admin account not found."
            });
        }

        if (targetAdmin._id.toString() === req.admin.id && !isActive) {
            return res.status(400).json({
                success: false,
                message: "You cannot deactivate your own account."
            });
        }

        if (targetAdmin.role === "superadmin" && !isActive) {
            return res.status(403).json({
                success: false,
                message: "Superadmin accounts cannot be deactivated here."
            });
        }

        targetAdmin.isActive = isActive;
        await targetAdmin.save();

        res.status(200).json({
            success: true,
            message: isActive
                ? "Admin account activated successfully."
                : "Admin account deactivated successfully.",
            admin: serializeAdmin(targetAdmin)
        });
    } catch (error) {
        console.error("Update admin status error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update admin account status."
        });
    }
});

// Delete another admin account (superadmin and self accounts are protected)
router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid admin account ID."
            });
        }

        const targetAdmin = await Admin.findById(id).select(
            "username role"
        );

        if (!targetAdmin) {
            return res.status(404).json({
                success: false,
                message: "Admin account not found."
            });
        }

        if (targetAdmin._id.toString() === req.admin.id) {
            return res.status(400).json({
                success: false,
                message: "You cannot delete your own account."
            });
        }

        if (targetAdmin.role === "superadmin") {
            return res.status(403).json({
                success: false,
                message: "Superadmin accounts cannot be deleted through this control."
            });
        }

        await Admin.findByIdAndDelete(id);

        res.status(200).json({
            success: true,
            message: "Admin account deleted successfully.",
            deletedId: id
        });
    } catch (error) {
        console.error("Delete admin error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to delete admin account."
        });
    }
});

module.exports = router;

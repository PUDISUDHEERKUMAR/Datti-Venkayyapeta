const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const { protectAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

// Admin login
router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: "Username and password are required"
            });
        }

        const admin = await Admin.findOne({
            username: username.trim().toLowerCase()
        }).select("+password");

        if (!admin || !admin.isActive) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            admin.password
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password"
            });
        }

        const token = jwt.sign(
            {
                id: admin._id,
                role: admin.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            admin: {
                id: admin._id,
                fullName: admin.fullName || admin.username,
                username: admin.username,
                role: admin.role
            }
        });

    } catch (error) {
        console.error("Admin login error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to login"
        });
    }
});

// Get currently authenticated admin profile (fresh from MongoDB)
router.get("/me", protectAdmin, (req, res) => {
    res.status(200).json({
        success: true,
        admin: {
            id: req.admin.id,
            fullName: req.admin.fullName,
            username: req.admin.username,
            role: req.admin.role,
            isActive: req.admin.isActive
        }
    });
});

module.exports = router;

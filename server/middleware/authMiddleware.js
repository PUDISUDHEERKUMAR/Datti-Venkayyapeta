const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");

const protectAdmin = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!decoded || !decoded.id) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired authentication token"
            });
        }

        // Always fetch the live admin document from MongoDB so
        // deactivated/deleted admins or role changes take effect immediately.
        const admin = await Admin.findById(decoded.id).select(
            "fullName username role isActive"
        );

        if (!admin || !admin.isActive) {
            return res.status(401).json({
                success: false,
                message: "Admin account is invalid or inactive"
            });
        }

        req.admin = {
            id: admin._id.toString(),
            fullName: admin.fullName || admin.username,
            username: admin.username,
            role: admin.role,
            isActive: admin.isActive
        };

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token"
        });
    }
};

const requireSuperAdmin = (req, res, next) => {
    if (!req.admin) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    if (req.admin.role !== "superadmin") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Superadmin privileges required."
        });
    }

    next();
};

// Preserve backward-compatible default export (`const protectAdmin = require(...)`)
// while also supporting named destructuring (`const { protectAdmin, requireSuperAdmin } = require(...)`).
protectAdmin.protectAdmin = protectAdmin;
protectAdmin.requireSuperAdmin = requireSuperAdmin;

module.exports = protectAdmin;

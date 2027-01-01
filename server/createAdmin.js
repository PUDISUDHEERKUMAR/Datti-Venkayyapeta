const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const Admin = require("./models/Admin");

const createAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        const normalizedUsername = process.env.ADMIN_USERNAME.trim().toLowerCase();
        const defaultFullName = (process.env.ADMIN_FULL_NAME || "").trim();

        const existingAdmin = await Admin.findOne({
            username: normalizedUsername
        });

        if (existingAdmin) {
            // Safe idempotent backfill: only populate missing fullName without
            // modifying credentials, role, or active status of existing accounts.
            if (!existingAdmin.fullName && defaultFullName) {
                existingAdmin.fullName = defaultFullName;
                await existingAdmin.save();
                console.log("Admin account exists; backfilled fullName.");
            } else {
                console.log("Admin account already exists.");
            }
            return;
        }

        const hashedPassword = await bcrypt.hash(
            process.env.ADMIN_PASSWORD,
            12
        );

        await Admin.create({
            fullName: defaultFullName || "Village Super Administrator",
            username: normalizedUsername,
            password: hashedPassword,
            role: "superadmin",
            isActive: true
        });

        console.log("Initial superadmin created successfully.");

    } catch (error) {
        console.error("Admin creation failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD) {
    console.error("ADMIN_USERNAME and ADMIN_PASSWORD are required in .env");
    process.exitCode = 1;
} else {
    createAdmin();
}

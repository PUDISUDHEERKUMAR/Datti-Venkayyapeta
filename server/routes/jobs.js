
const express = require("express");
const mongoose = require("mongoose");
const Job = require("../models/Job");
const protectAdmin = require("../middleware/authMiddleware");

console.log("JOBS ROUTER FILE LOADED");

const router = express.Router();

const allowedFields = [
    "title",
    "company",
    "location",
    "salary",
    "qualification",
    "jobType",
    "deadline",
    "description",
    "contact",
    "posterName",
    "posterPhone"
];

// ==========================================
// 1. PUBLIC: GET APPROVED JOBS
// GET /api/jobs
// ==========================================

router.get("/", async (req, res) => {
    console.log("GET /api/jobs ROUTE HIT");

    try {
        const jobs = await Job.find({
            status: "Approved"
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: jobs.length,
            jobs
        });

    } catch (error) {
        console.error("Get public jobs error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch jobs",
            error: error.message
        });
    }
});

// ==========================================
// 2. PUBLIC: SUBMIT JOB
// POST /api/jobs
// ==========================================

router.post("/", async (req, res) => {
    console.log("PUBLIC JOB POST ROUTE HIT");

    try {
        const {
            title,
            company,
            location,
            salary,
            qualification,
            jobType,
            deadline,
            description,
            contact,
            posterName,
            posterPhone
        } = req.body;

        if (!title || !company || !location || !posterName || !posterPhone) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required fields"
            });
        }

        if (!/^[0-9]{10}$/.test(String(posterPhone).trim())) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit phone number"
            });
        }

        const newJob = await Job.create({
            title,
            company,
            location,
            salary: salary || "",
            qualification: qualification || "",
            jobType: jobType || "Full Time",
            deadline: deadline || "",
            description: description || "",
            contact: contact || "",
            posterName,
            posterPhone,
            source: "User",
            status: "Pending"
        });

        return res.status(201).json({
            success: true,
            message: "Job submitted successfully. Waiting for admin approval.",
            job: newJob
        });

    } catch (error) {
        console.error("Submit job error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to submit job",
            error: error.message
        });
    }
});

// ==========================================
// ADMIN ROUTES
// ==========================================

router.use(protectAdmin);

// ==========================================
// 3. ADMIN: GET ALL JOBS
// GET /api/jobs/admin/all
// ==========================================

router.get("/admin/all", async (req, res) => {
    try {
        const jobs = await Job.find().sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: jobs.length,
            jobs
        });

    } catch (error) {
        console.error("Admin get jobs error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch jobs"
        });
    }
});

// ==========================================
// 4. ADMIN: CREATE AND PUBLISH JOB
// POST /api/jobs/admin
// ==========================================

router.post("/admin", async (req, res) => {
    try {
        const jobData = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                jobData[field] = req.body[field];
            }
        });

        if (!jobData.title || !jobData.company || !jobData.location) {
            return res.status(400).json({
                success: false,
                message: "Title, company and location are required"
            });
        }

        const newJob = await Job.create({
            ...jobData,
            source: "Admin",
            status: "Approved",
            reviewedBy: req.admin?.id || null,
            reviewedAt: new Date()
        });

        return res.status(201).json({
            success: true,
            message: "Job published successfully",
            job: newJob
        });

    } catch (error) {
        console.error("Admin create job error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create job"
        });
    }
});

// ==========================================
// 5. ADMIN: APPROVE / REJECT JOB
// PATCH /api/jobs/admin/:id/status
// ==========================================

router.patch("/admin/:id/status", async (req, res) => {
    try {
        const { status } = req.body;

        const validStatuses = [
            "Pending",
            "Approved",
            "Rejected",
            "Closed"
        ];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job status"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findByIdAndUpdate(
            req.params.id,
            {
                status,
                reviewedBy: req.admin?.id || null,
                reviewedAt: new Date()
            },
            { new: true, runValidators: true }
        );

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: `Job ${status.toLowerCase()} successfully`,
            job
        });

    } catch (error) {
        console.error("Update job status error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update job status"
        });
    }
});

// ==========================================
// 6. ADMIN: EDIT JOB
// PUT /api/jobs/admin/:id
// ==========================================

router.put("/admin/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const updateData = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        const updatedJob = await Job.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!updatedJob) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Job updated successfully",
            job: updatedJob
        });

    } catch (error) {
        console.error("Edit job error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update job"
        });
    }
});

// ==========================================
// 7. ADMIN: DELETE JOB
// DELETE /api/jobs/admin/:id
// ==========================================

router.delete("/admin/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const deletedJob = await Job.findByIdAndDelete(
            req.params.id
        );

        if (!deletedJob) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Job deleted successfully"
        });

    } catch (error) {
        console.error("Delete job error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete job"
        });
    }
});

module.exports = router;

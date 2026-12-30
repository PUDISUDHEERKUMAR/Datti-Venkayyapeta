
const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        company: {
            type: String,
            required: true,
            trim: true
        },
        location: {
            type: String,
            required: true,
            trim: true
        },
        salary: {
            type: String,
            default: ""
        },
        qualification: {
            type: String,
            default: ""
        },
        jobType: {
            type: String,
            enum: [
                "Full Time",
                "Part Time",
                "Work From Home",
                "Internship",
                "Contract"
            ],
            default: "Full Time"
        },
        deadline: {
            type: String,
            default: ""
        },
        description: {
            type: String,
            default: ""
        },
        contact: {
            type: String,
            default: ""
        },
        posterName: {
            type: String,
            default: ""
        },
        posterPhone: {
            type: String,
            default: ""
        },
        source: {
            type: String,
            enum: ["User", "Admin"],
            default: "User"
        },
        status: {
            type: String,
            enum: ["Pending", "Approved", "Rejected", "Closed"],
            default: "Pending"
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Admin",
            default: null
        },
        reviewedAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Job", jobSchema);

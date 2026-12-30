
const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        achievement: {
            type: String,
            required: true,
            trim: true
        },
        category: {
            type: String,
            required: true,
            enum: [
                "Education",
                "Sports",
                "Government Job",
                "Competitive Exams",
                "Other"
            ]
        },
        date: {
            type: String,
            required: true
        },
        description: {
            type: String,
            required: true,
            trim: true
        },
        photoUrl: {
            type: String,
            default: ""
        },
        cloudinaryPublicId: {
            type: String,
            default: ""
        },
        status: {
            type: String,
            enum: ["Draft", "Published"],
            default: "Draft"
        },
        publishedAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Student", studentSchema);

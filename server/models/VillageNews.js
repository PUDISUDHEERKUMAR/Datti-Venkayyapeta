
const mongoose = require("mongoose");

const villageNewsSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        category: {
            type: String,
            required: true,
            enum: [
                "Village Updates",
                "Agriculture & Farmers",
                "Education",
                "Health & Medical",
                "Government Schemes",
                "Jobs & Employment",
                "Village Events & Culture",
                "Infrastructure & Development",
                "Emergency Alerts"
            ]
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        status: {
            type: String,
            enum: ["Draft", "Published"],
            default: "Draft"
        },

        publishedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Admin",
            default: null
        },

        publishedAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("VillageNews", villageNewsSchema);

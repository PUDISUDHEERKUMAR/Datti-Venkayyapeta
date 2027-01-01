const mongoose = require("mongoose");

const ISSUE_CATEGORIES = [
    "Roads and transportation",
    "Drainage and sanitation",
    "Drinking water",
    "Street lights",
    "Electricity",
    "Public facilities",
    "Waste management",
    "Other"
];

const ISSUE_STATUSES = ["Pending", "Under Review", "Resolved"];

const issueSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Issue title is required"],
            trim: true,
            minlength: [3, "Issue title must be at least 3 characters"],
            maxlength: [140, "Issue title must be 140 characters or fewer"]
        },

        category: {
            type: String,
            required: [true, "Issue category is required"],
            enum: {
                values: ISSUE_CATEGORIES,
                message: "Please select a valid issue category"
            }
        },

        description: {
            type: String,
            required: [true, "Issue description is required"],
            trim: true,
            minlength: [10, "Please provide a more detailed description (at least 10 characters)"],
            maxlength: [2000, "Description must be 2000 characters or fewer"]
        },

        location: {
            type: String,
            required: [true, "Village location or area is required"],
            trim: true,
            minlength: [2, "Location must be at least 2 characters"],
            maxlength: [200, "Location must be 200 characters or fewer"]
        },

        // Private storage metadata (never exposed publicly or in default queries).
        hasImage: {
            type: Boolean,
            default: false
        },

        imagePublicId: {
            type: String,
            default: "",
            select: false
        },

        imageFormat: {
            type: String,
            default: "",
            select: false
        },

        imageMimeType: {
            type: String,
            default: "",
            select: false
        },

        imageResourceType: {
            type: String,
            default: "image",
            select: false
        },

        imageStorageType: {
            type: String,
            default: "authenticated",
            select: false
        },

        status: {
            type: String,
            enum: ISSUE_STATUSES,
            default: "Pending"
        },

        resolutionNote: {
            type: String,
            trim: true,
            default: "",
            maxlength: [1500, "Resolution note must be 1500 characters or fewer"]
        },

        resolvedAt: {
            type: Date,
            default: null
        },

        // Flags a prior failed storage deletion so admins can safely retry cleanup.
        imageDeleteFailed: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

issueSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Issue", issueSchema);
module.exports.ISSUE_CATEGORIES = ISSUE_CATEGORIES;
module.exports.ISSUE_STATUSES = ISSUE_STATUSES;

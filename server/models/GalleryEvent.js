const mongoose = require("mongoose");

const galleryPhotoSchema = new mongoose.Schema(
    {
        imageUrl: {
            type: String,
            required: true
        },
        cloudinaryPublicId: {
            type: String,
            required: true
        },
        caption: {
            type: String,
            trim: true,
            default: "",
            maxlength: 200
        },
        uploadedAt: {
            type: Date,
            default: Date.now
        }
    },
    { _id: true }
);

const galleryEventSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Event title is required"],
            trim: true,
            minlength: [2, "Event title must be at least 2 characters"],
            maxlength: [140, "Event title must be 140 characters or fewer"]
        },
        slug: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true
        },
        description: {
            type: String,
            trim: true,
            default: "",
            maxlength: [1500, "Description must be 1500 characters or fewer"]
        },
        eventDate: {
            type: String,
            trim: true,
            default: ""
        },
        coverPhoto: {
            imageUrl: {
                type: String,
                required: [true, "Cover photo is required"]
            },
            cloudinaryPublicId: {
                type: String,
                required: true
            }
        },
        photos: {
            type: [galleryPhotoSchema],
            default: []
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

galleryEventSchema.index({ status: 1, eventDate: -1, createdAt: -1 });

module.exports = mongoose.model("GalleryEvent", galleryEventSchema);


const mongoose = require("mongoose");

const contactSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        service: {
            type: String,
            required: true,
            enum: [
                "Police",
                "Ambulance",
                "Fire Service",
                "Hospital",
                "Village Administration",
                "Electricity",
                "Other"
            ]
        },
        phone: {
            type: String,
            required: true,
            match: /^[0-9]{10}$/
        },
        address: {
            type: String,
            required: true,
            trim: true
        },
        status: {
            type: String,
            enum: ["Draft", "Published"],
            default: "Draft"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Contact", contactSchema);

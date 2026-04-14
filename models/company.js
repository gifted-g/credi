const mongoose = require("mongoose");

const { Schema } = mongoose;

const companySchema = new Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            unique: true, // Ensure no duplicate company names
        },
        /** Mobile app tenancy key (stable, URL-safe). Falls back to company _id if unset. */
        slug: {
            type: String,
            trim: true,
            lowercase: true,
            sparse: true,
            unique: true,
            index: true,
        },
        registrationNumber: {
            type: String,
            lowercase: true,
            trim: true,
        },
        companyContactEmail: {
            type: String,
            lowercase: true,
            trim: true,
        },
        phone: {
            type: String,
            required: true,
            trim: true,
        },
        address: {
            street: String,
            city: String,
            state: String,
            country: String,
            zipCode: String,
        },

        taxId: {
            type: String,
            lowercase: true,
            trim: true,
        },

        withdrawalAccount: [{
            accountNumber: String,
            accountName: String,
            bankCode: String,
            nameEnquiryReference: String,
        }],

        isActive: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Company", companySchema);

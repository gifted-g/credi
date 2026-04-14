const mongoose = require('mongoose');
const { normalizePhone } = require('../utils/phone');

const customerSchema = new mongoose.Schema({
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Company',
        required: true,
        index: true,
    },
    customerName: {
        type: String,
        required: true
    },
    businessName: {
        type: String,
        required: true
    },
    location: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: false,
        lowercase: true,
        trim: true
    },
    phoneNumber: {
        type: String,
        required: true,
        set: normalizePhone,
    },
    businessSize: {
        type: String,
        enum: ['Small', 'Medium', 'Large', 'Enterprise'],
        required: true
    },
    locationContactPhone: {
        type: String
    },
    locationContactEmail: {
        type: String,
        lowercase: true,
        trim: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Agent',
        required: true
    },

    primaryOwner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false
    },

}, { timestamps: true });

// Same phone may exist under different tenants; within a tenant, phone is the unique business key.
customerSchema.index({ phoneNumber: 1, company: 1 }, { unique: true });

// Create text index for search functionality
customerSchema.index({
    customerName: 'text',
    businessName: 'text',
    email: 'text',
    phoneNumber: 'text',
    location: 'text'
});

const Customer = mongoose.model('Customer', customerSchema);

module.exports = Customer;



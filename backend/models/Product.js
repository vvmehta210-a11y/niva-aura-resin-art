const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    price: {
        type: Number,
        required: true,
        min: 0
    },

    images: [String],

    category: {
        type: String,
        trim: true,
        default: "Resin Art"
    },

    rating: {
        type: Number,
        default: 5.0,
        min: 0,
        max: 5
    },

    stock: {
        type: Number,
        default: 5,
        min: 0
    },

    stockStatus: {
        type: String,
        default: "In Stock"
    },

    badge: String,

    description: String,

    specs: [String],

    createdAt: {
        type: Date,
        default: Date.now
    }

});

module.exports =
mongoose.model(
    "Product",
    productSchema
);
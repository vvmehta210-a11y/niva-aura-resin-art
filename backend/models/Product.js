const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({

    name: String,

    price: Number,

    images: [String],

    category: String,

    stock: {
        type: Number,
        default: 5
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
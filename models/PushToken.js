const mongoose = require('mongoose');

const pushTokenSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true, // Har user ka ek hi token hoga
    },
    token: {
        type: String,
        required: true,
    },
}, {
    timestamps: true,
});

module.exports = mongoose.model('PushToken', pushTokenSchema);
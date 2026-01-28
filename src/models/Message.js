const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    chat: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Chat'
    },
    content: String,
    role: {
        type: String,
        enum: ['user', 'model'],
        default: 'user'
    }
})

module.exports = mongoose.model('Message', messageSchema);
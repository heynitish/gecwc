const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a title for the announcement.'],
    trim: true,
  },
  content: {
    type: String,
    required: [true, 'Please provide content for the announcement.'],
  },
  authorName: {
    type: String,
    required: true,
  },
}, {
  timestamps: true, // Automatically adds createdAt and updatedAt fields
});

module.exports = mongoose.model('Announcement', announcementSchema);
const mongoose = require('mongoose');

/**
 * Chat message. `status` tracks the delivery lifecycle:
 *  - sent:      persisted on the server, not yet delivered to anyone else
 *  - delivered: pushed in real time to at least one other online client
 *  - read:      opened / viewed by at least one other user
 */
const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      required: true,
      trim: true,
    },
    senderTag: {
      type: String,
      required: true,
      trim: true,
    },
    recipient: {
      type: String,
      required: true,
      trim: true,
    },
    recipientTag: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ['sent', 'delivered', 'read'],
      default: 'sent',
    },
    readBy: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

messageSchema.index({ createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);

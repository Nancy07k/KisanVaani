import mongoose from 'mongoose';

const MAX_STORED_MESSAGES = 40;

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 8000,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true,
    },
    language: {
      type: String,
      enum: ['hi', 'bho'],
      default: 'hi',
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'नई बातचीत',
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.pre('save', function trimMessages(next) {
  if (Array.isArray(this.messages) && this.messages.length > MAX_STORED_MESSAGES) {
    this.messages = this.messages.slice(-MAX_STORED_MESSAGES);
  }
  next();
});

const Conversation = mongoose.model('Conversation', conversationSchema);

export default Conversation;
export { MAX_STORED_MESSAGES };

import mongoose from "mongoose";

const chatSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: [true, "Message content cannot be empty"],
      maxlength: [500, "Message cannot exceed 500 characters"],
      trim: true,
    },
    type: {
      type: String,
      enum: ["text", "gift", "system", "dice"],
      default: "text",
    },
    metadata: {
      giftType: { type: String, default: null },
      diceValue: { type: Number, min: 1, max: 6, default: null },
      targetUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

// Index for efficient room message queries
chatSchema.index({ roomId: 1, createdAt: -1 });

// Static method to get last N messages for a room
chatSchema.statics.getRoomHistory = async function (roomId, limit = 100) {
  return this.find({ roomId, isDeleted: false })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("senderId", "username avatar level")
    .lean()
    .then((msgs) => msgs.reverse());
};

// Static method to enforce message cap per room
chatSchema.statics.enforceRoomCap = async function (roomId, cap = 100) {
  const count = await this.countDocuments({ roomId });
  if (count > cap) {
    const oldest = await this.find({ roomId })
      .sort({ createdAt: 1 })
      .limit(count - cap)
      .select("_id");
    await this.deleteMany({ _id: { $in: oldest.map((d) => d._id) } });
  }
};

const Chat = mongoose.model("Chat", chatSchema);
export default Chat;

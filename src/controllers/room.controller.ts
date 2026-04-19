import Room from '../models/Room.model';
import Chat from '../models/Chat.model';

export const getRooms = async (req, res, next) => {
  try {
    const rooms = await Room.find({ type: 'public' })
      .sort({ isPinned: -1, activeUsers: -1, createdAt: -1 })
      .populate('createdBy', 'username')
      .lean();

    res.json({ success: true, rooms });
  } catch (error) {
    next(error);
  }
};

export const createRoom = async (req, res, next) => {
  try {
    const { name, description, icon, tags } = req.body;

    if (!name) return res.status(400).json({ success: false, message: 'Room name is required' });

    const room = await Room.create({
      name,
      description,
      icon: icon || '💬',
      tags,
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, room });
  } catch (error) {
    next(error);
  }
};

export const getRoomHistory = async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const messages = await Chat.getRoomHistory(roomId, 100);
    res.json({ success: true, messages });
  } catch (error) {
    next(error);
  }
};

export const getRoomById = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id).populate('createdBy', 'username');
    if (!room) return res.status(404).json({ success: false, message: 'Room not found' });
    res.json({ success: true, room });
  } catch (error) {
    next(error);
  }
};
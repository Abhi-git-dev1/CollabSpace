const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const AVATAR_COLORS = [
  '#4F46E5',
  '#334155',
  '#0F766E',
  '#4338CA',
  '#374151',
  '#1D4ED8',
  '#6D28D9',
  '#0369A1',
];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    title: {
      type: String,
      trim: true,
      maxlength: [80, 'Title cannot exceed 80 characters'],
      default: 'Team Contributor',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [320, 'Bio cannot exceed 320 characters'],
      default: '',
    },
    avatarColor: {
      type: String,
      default: () => AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    },
    notificationPrefs: {
      taskAssigned: { type: Boolean, default: true },
      taskUpdated: { type: Boolean, default: true },
      commentAdded: { type: Boolean, default: true },
      deadlineApproaching: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toPublicJSON = function () {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    title: this.title,
    bio: this.bio,
    avatarColor: this.avatarColor,
    notificationPrefs: this.notificationPrefs,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);

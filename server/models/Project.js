const mongoose = require('mongoose');

const columnSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    color: {
      type: String,
      default: '#6B7280',
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const DEFAULT_COLUMNS = [
  { id: 'todo', title: 'To Do', color: '#6B7280', order: 0 },
  { id: 'in_progress', title: 'In Progress', color: '#4F46E5', order: 1 },
  { id: 'review', title: 'Review', color: '#D97706', order: 2 },
  { id: 'completed', title: 'Completed', color: '#059669', order: 3 },
];

const projectSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters'],
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    key: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      minlength: 2,
      maxlength: 8,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [600, 'Description cannot exceed 600 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['Planning', 'Active', 'On Hold', 'Completed'],
      default: 'Active',
    },
    deadline: {
      type: Date,
      default: null,
    },
    columns: {
      type: [columnSchema],
      default: () => DEFAULT_COLUMNS.map((c) => ({ ...c })),
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    taskSequence: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

projectSchema.index({ workspace: 1, key: 1 });

module.exports = mongoose.model('Project', projectSchema);
module.exports.DEFAULT_COLUMNS = DEFAULT_COLUMNS;

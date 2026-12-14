const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Workspace = require('../models/Workspace');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
const hoursFromNow = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000);

async function runSeed({ forceReset = false } = {}) {
  const existingCount = await User.countDocuments();
  if (existingCount > 0 && !forceReset) {
    return false;
  }

  if (forceReset) {
    await Promise.all([
      Notification.deleteMany({}),
      Comment.deleteMany({}),
      Task.deleteMany({}),
      Project.deleteMany({}),
      Workspace.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const users = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'aarav@collabspace.io',
      password: 'Demo@1234',
      title: 'Product & Tech Lead',
      bio: 'Coordinating engineering sprints, hackathon judging systems, and cross-functional launches.',
      avatarColor: '#4F46E5',
    },
    {
      name: 'Maya Nair',
      email: 'maya@collabspace.io',
      password: 'Demo@1234',
      title: 'Frontend Architect',
      bio: 'Designing calm, fast interfaces and component systems.',
      avatarColor: '#0F766E',
    },
    {
      name: 'Rohan Kapoor',
      email: 'rohan@collabspace.io',
      password: 'Demo@1234',
      title: 'Operations Coordinator',
      bio: 'Managing venue logistics, sponsor outreach, and volunteer schedules.',
      avatarColor: '#334155',
    },
    {
      name: 'Elena Vance',
      email: 'elena@collabspace.io',
      password: 'Demo@1234',
      title: 'Design & Content Lead',
      bio: 'Crafting visual assets, event handbooks, and participant onboarding guides.',
      avatarColor: '#4338CA',
    },
    {
      name: 'Kabir Sharma',
      email: 'kabir@collabspace.io',
      password: 'Demo@1234',
      title: 'Backend Engineer',
      bio: 'Building reliable APIs, database schemas, and authentication pipelines.',
      avatarColor: '#1D4ED8',
    },
  ]);

  const [aarav, maya, rohan, elena, kabir] = users;

  const workspaces = await Workspace.create([
    {
      name: 'NexusHack 2026',
      description: 'Annual 36-hour inter-collegiate hackathon: engineering platform, mentor coordination, and event ops.',
      category: 'Hackathon',
      owner: aarav._id,
      inviteCode: 'NEXUS26A',
      members: [
        { user: aarav._id, role: 'Admin' },
        { user: maya._id, role: 'Manager' },
        { user: kabir._id, role: 'Manager' },
        { user: rohan._id, role: 'Member' },
        { user: elena._id, role: 'Member' },
      ],
    },
    {
      name: 'CollabSpace Core',
      description: 'Core SaaS product roadmap, design system polish, and Q4 performance milestones.',
      category: 'Product',
      owner: aarav._id,
      inviteCode: 'CORE2026',
      members: [
        { user: aarav._id, role: 'Admin' },
        { user: maya._id, role: 'Manager' },
        { user: kabir._id, role: 'Member' },
        { user: elena._id, role: 'Member' },
      ],
    },
    {
      name: 'Campus TechFest',
      description: 'Coordination workspace for keynote speakers, technical workshops, and student registrations.',
      category: 'Campus Event',
      owner: maya._id,
      inviteCode: 'FEST2026',
      members: [
        { user: maya._id, role: 'Admin' },
        { user: aarav._id, role: 'Manager' },
        { user: rohan._id, role: 'Member' },
      ],
    },
  ]);

  const [wsHack, wsCore, wsFest] = workspaces;

  const projects = await Project.create([
    {
      workspace: wsHack._id,
      name: 'Hackathon Portal & Judging',
      key: 'NEX',
      description: 'Team registration, submission intake, mentor queue, and live rubric scoring portal.',
      status: 'Active',
      deadline: daysFromNow(14),
      members: [aarav._id, maya._id, kabir._id, elena._id],
      taskSequence: 8,
      createdBy: aarav._id,
    },
    {
      workspace: wsHack._id,
      name: 'Logistics & Sponsor Ops',
      key: 'OPS',
      description: 'Venue floorplan, Wi-Fi load testing, catering milestones, and sponsor swag kits.',
      status: 'Active',
      deadline: daysFromNow(12),
      members: [aarav._id, rohan._id, elena._id],
      taskSequence: 5,
      createdBy: aarav._id,
    },
    {
      workspace: wsCore._id,
      name: 'Workspace v2 Release',
      key: 'CORE',
      description: 'Minimalist Kanban board, real-time analytics, and workspace role permissions.',
      status: 'Active',
      deadline: daysFromNow(21),
      members: [aarav._id, maya._id, kabir._id, elena._id],
      taskSequence: 6,
      createdBy: aarav._id,
    },
    {
      workspace: wsFest._id,
      name: 'Keynote & Workshop Track',
      key: 'FEST',
      description: 'Speaker confirmations, AV check sheets, and student workshop registration kits.',
      status: 'Planning',
      deadline: daysFromNow(28),
      members: [maya._id, aarav._id, rohan._id],
      taskSequence: 3,
      createdBy: maya._id,
    },
  ]);

  const [pPortal, pOps, pCore, pFest] = projects;

  const tasksData = [
    // Hackathon Portal (NEX)
    {
      workspace: wsHack._id,
      project: pPortal._id,
      taskCode: 'NEX-1',
      title: 'Finalize team registration & GitHub OAuth flow',
      description: 'Allow teams of 2–4 participants to register, link their GitHub handles, and receive instant confirmation.',
      status: 'completed',
      statusLabel: 'Completed',
      priority: 'High',
      deadline: daysFromNow(-2),
      completedAt: daysFromNow(-3),
      createdAt: daysFromNow(-6),
      assignees: [kabir._id, aarav._id],
      reporter: aarav._id,
      tags: ['Backend', 'Auth'],
      position: 0,
      checklist: [
        { text: 'Configure OAuth callback URLs', completed: true },
        { text: 'Validate team size limits (2–4)', completed: true },
        { text: 'Send confirmation summary email', completed: true },
      ],
      activity: [
        { actor: aarav._id, action: 'created task', details: 'Added to To Do', createdAt: daysFromNow(-6) },
        { actor: kabir._id, action: 'moved task', details: 'Review → Completed', createdAt: daysFromNow(-3) },
      ],
    },
    {
      workspace: wsHack._id,
      project: pPortal._id,
      taskCode: 'NEX-2',
      title: 'Design judging rubric & scorecards UI',
      description: 'Create clean evaluation criteria cards for Innovation, Technical Depth, UX, and Demo Readiness.',
      status: 'completed',
      statusLabel: 'Completed',
      priority: 'Medium',
      deadline: daysFromNow(-1),
      completedAt: daysFromNow(-1),
      createdAt: daysFromNow(-5),
      assignees: [elena._id, maya._id],
      reporter: maya._id,
      tags: ['Design', 'UI'],
      position: 1,
      checklist: [
        { text: 'Draft 1–10 scoring sliders', completed: true },
        { text: 'Add judge notes textarea', completed: true },
      ],
      activity: [
        { actor: maya._id, action: 'created task', details: 'Added to To Do', createdAt: daysFromNow(-5) },
        { actor: elena._id, action: 'moved task', details: 'Review → Completed', createdAt: daysFromNow(-1) },
      ],
    },
    {
      workspace: wsHack._id,
      project: pPortal._id,
      taskCode: 'NEX-3',
      title: 'Build live mentor help-queue board',
      description: 'Participants can request a mentor by track (AI, Web, Cloud) and mentors claim tickets in real time.',
      status: 'in_progress',
      statusLabel: 'In Progress',
      priority: 'Urgent',
      deadline: hoursFromNow(28),
      createdAt: daysFromNow(-4),
      assignees: [aarav._id, maya._id],
      reporter: aarav._id,
      tags: ['Frontend', 'Core'],
      position: 0,
      checklist: [
        { text: 'Create ticket submission drawer', completed: true },
        { text: 'Add track filter chips', completed: true },
        { text: 'Wire claim & resolve endpoints', completed: false },
        { text: 'Test mobile responsiveness', completed: false },
      ],
      activity: [
        { actor: aarav._id, action: 'created task', details: 'Added to To Do', createdAt: daysFromNow(-4) },
        { actor: maya._id, action: 'moved task', details: 'To Do → In Progress', createdAt: daysFromNow(-2) },
      ],
    },
    {
      workspace: wsHack._id,
      project: pPortal._id,
      taskCode: 'NEX-4',
      title: 'Implement project submission lock timer',
      description: 'Auto-lock Devpost/portal submissions at Sunday 11:00 AM with a 15-minute grace indicator.',
      status: 'review',
      statusLabel: 'Review',
      priority: 'High',
      deadline: daysFromNow(2),
      createdAt: daysFromNow(-3),
      assignees: [kabir._id],
      reporter: aarav._id,
      tags: ['Backend'],
      position: 0,
      checklist: [
        { text: 'Enforce server-side UTC deadline check', completed: true },
        { text: 'Return clear error message after cutoff', completed: true },
      ],
      activity: [
        { actor: aarav._id, action: 'created task', details: 'Added to To Do', createdAt: daysFromNow(-3) },
        { actor: kabir._id, action: 'moved task', details: 'In Progress → Review', createdAt: daysFromNow(-1) },
      ],
    },
    {
      workspace: wsHack._id,
      project: pPortal._id,
      taskCode: 'NEX-5',
      title: 'Create automated finalist leaderboard export',
      description: 'Generate CSV and PDF summary sheets for the closing ceremony jury panel.',
      status: 'todo',
      statusLabel: 'To Do',
      priority: 'Medium',
      deadline: daysFromNow(6),
      createdAt: daysFromNow(-2),
      assignees: [aarav._id],
      reporter: maya._id,
      tags: ['Reporting'],
      position: 0,
      checklist: [
        { text: 'Aggregate normalized judge scores', completed: false },
        { text: 'Include tie-breaker criteria column', completed: false },
      ],
      activity: [
        { actor: maya._id, action: 'created task', details: 'Added to To Do', createdAt: daysFromNow(-2) },
      ],
    },
    {
      workspace: wsHack._id,
      project: pPortal._id,
      taskCode: 'NEX-6',
      title: 'Prepare participant onboarding handbook',
      description: 'Single-page Notion-style guide covering Wi-Fi credentials, API credits, and judging schedule.',
      status: 'todo',
      statusLabel: 'To Do',
      priority: 'Low',
      deadline: daysFromNow(8),
      createdAt: daysFromNow(-1),
      assignees: [elena._id],
      reporter: aarav._id,
      tags: ['Docs'],
      position: 1,
      checklist: [
        { text: 'Add Wi-Fi & Discord QR blocks', completed: false },
        { text: 'Review prize track rules with leads', completed: false },
      ],
      activity: [
        { actor: aarav._id, action: 'created task', details: 'Added to To Do', createdAt: daysFromNow(-1) },
      ],
    },

    // Logistics & Sponsor Ops (OPS)
    {
      workspace: wsHack._id,
      project: pOps._id,
      taskCode: 'OPS-1',
      title: 'Confirm auditorium power strips & mesh Wi-Fi',
      description: 'Coordinate with campus IT for 400+ concurrent devices across Main Hall and Breakout Rooms.',
      status: 'in_progress',
      statusLabel: 'In Progress',
      priority: 'Urgent',
      deadline: hoursFromNow(36),
      createdAt: daysFromNow(-4),
      assignees: [rohan._id, aarav._id],
      reporter: aarav._id,
      tags: ['Venue', 'IT'],
      position: 0,
      checklist: [
        { text: 'Survey power outlet map', completed: true },
        { text: 'Book 6 enterprise access points', completed: true },
        { text: 'Run throughput stress test', completed: false },
      ],
      activity: [
        { actor: aarav._id, action: 'created task', details: 'Added to To Do', createdAt: daysFromNow(-4) },
        { actor: rohan._id, action: 'moved task', details: 'To Do → In Progress', createdAt: daysFromNow(-2) },
      ],
    },
    {
      workspace: wsHack._id,
      project: pOps._id,
      taskCode: 'OPS-2',
      title: 'Finalize midnight snacks & coffee bar vendor',
      description: 'Lock headcount for 350 participants + 40 volunteers across 4 meals.',
      status: 'review',
      statusLabel: 'Review',
      priority: 'High',
      deadline: daysFromNow(3),
      createdAt: daysFromNow(-3),
      assignees: [rohan._id],
      reporter: rohan._id,
      tags: ['Catering'],
      position: 0,
      checklist: [
        { text: 'Confirm vegetarian & allergy options', completed: true },
        { text: 'Approve invoice with finance desk', completed: false },
      ],
      activity: [
        { actor: rohan._id, action: 'moved task', details: 'In Progress → Review', createdAt: daysFromNow(-1) },
      ],
    },
    {
      workspace: wsHack._id,
      project: pOps._id,
      taskCode: 'OPS-3',
      title: 'Print volunteer badges & sponsor banners',
      description: 'Send final vector files to print partner and verify color proofs.',
      status: 'completed',
      statusLabel: 'Completed',
      priority: 'Medium',
      deadline: daysFromNow(-3),
      completedAt: daysFromNow(-4),
      createdAt: daysFromNow(-7),
      assignees: [elena._id, rohan._id],
      reporter: aarav._id,
      tags: ['Print', 'Branding'],
      position: 0,
      checklist: [
        { text: 'Export CMYK print PDFs', completed: true },
        { text: 'Confirm pickup slot', completed: true },
      ],
      activity: [
        { actor: elena._id, action: 'moved task', details: 'Review → Completed', createdAt: daysFromNow(-4) },
      ],
    },

    // CollabSpace Core (CORE)
    {
      workspace: wsCore._id,
      project: pCore._id,
      taskCode: 'CORE-1',
      title: 'Ship minimalist Kanban drag-and-drop engine',
      description: 'Support smooth cross-column transitions, optimistic updates, and customizable board columns.',
      status: 'completed',
      statusLabel: 'Completed',
      priority: 'High',
      deadline: daysFromNow(-1),
      completedAt: daysFromNow(-2),
      createdAt: daysFromNow(-5),
      assignees: [maya._id, aarav._id],
      reporter: maya._id,
      tags: ['UI', 'Kanban'],
      position: 0,
      checklist: [
        { text: 'Implement column reordering', completed: true },
        { text: 'Persist task status via PATCH /move', completed: true },
      ],
      activity: [
        { actor: maya._id, action: 'moved task', details: 'Review → Completed', createdAt: daysFromNow(-2) },
      ],
    },
    {
      workspace: wsCore._id,
      project: pCore._id,
      taskCode: 'CORE-2',
      title: 'Add workspace role-based access middleware',
      description: 'Enforce Admin, Manager, and Member permissions on project settings and member invites.',
      status: 'completed',
      statusLabel: 'Completed',
      priority: 'High',
      deadline: daysFromNow(0),
      completedAt: new Date(),
      createdAt: daysFromNow(-3),
      assignees: [kabir._id],
      reporter: aarav._id,
      tags: ['Security', 'API'],
      position: 1,
      checklist: [
        { text: 'Protect Admin-only role mutations', completed: true },
        { text: 'Add integration verification tests', completed: true },
      ],
      activity: [
        { actor: kabir._id, action: 'moved task', details: 'Review → Completed', createdAt: new Date() },
      ],
    },
    {
      workspace: wsCore._id,
      project: pCore._id,
      taskCode: 'CORE-3',
      title: 'Refine dashboard SVG velocity & status charts',
      description: 'Ensure clean typography, crisp axis labels, and responsive resizing across breakpoints.',
      status: 'in_progress',
      statusLabel: 'In Progress',
      priority: 'Medium',
      deadline: daysFromNow(4),
      createdAt: daysFromNow(-2),
      assignees: [aarav._id, elena._id],
      reporter: maya._id,
      tags: ['Analytics', 'Design'],
      position: 0,
      checklist: [
        { text: 'Align tooltip contrast on hover', completed: true },
        { text: 'Verify zero-state rendering', completed: false },
      ],
      activity: [
        { actor: aarav._id, action: 'moved task', details: 'To Do → In Progress', createdAt: daysFromNow(-1) },
      ],
    },
    {
      workspace: wsCore._id,
      project: pCore._id,
      taskCode: 'CORE-4',
      title: 'Audit keyboard shortcuts & command search',
      description: 'Add quick search modal for jumping between projects, tasks, and workspaces.',
      status: 'todo',
      statusLabel: 'To Do',
      priority: 'Low',
      deadline: daysFromNow(9),
      createdAt: daysFromNow(-1),
      assignees: [maya._id],
      reporter: aarav._id,
      tags: ['UX'],
      position: 0,
      checklist: [
        { text: 'Bind Ctrl+K / Cmd+K shortcut', completed: false },
      ],
      activity: [
        { actor: aarav._id, action: 'created task', details: 'Added to To Do', createdAt: daysFromNow(-1) },
      ],
    },

    // Campus TechFest (FEST)
    {
      workspace: wsFest._id,
      project: pFest._id,
      taskCode: 'FEST-1',
      title: 'Send speaker briefing pack for AI Systems keynote',
      description: 'Share stage schedule, slide aspect ratio (16:9), and AV mic setup details.',
      status: 'in_progress',
      statusLabel: 'In Progress',
      priority: 'Medium',
      deadline: daysFromNow(5),
      createdAt: daysFromNow(-2),
      assignees: [maya._id, aarav._id],
      reporter: maya._id,
      tags: ['Speakers'],
      position: 0,
      checklist: [
        { text: 'Confirm travel arrival window', completed: true },
        { text: 'Collect bio & headshot for website', completed: false },
      ],
      activity: [
        { actor: maya._id, action: 'created task', details: 'Added to In Progress', createdAt: daysFromNow(-2) },
      ],
    },
    {
      workspace: wsFest._id,
      project: pFest._id,
      taskCode: 'FEST-2',
      title: 'Publish student workshop seat allocation sheet',
      description: 'Cap Cloud & Robotics workshops at 60 seats each and open waitlist.',
      status: 'todo',
      statusLabel: 'To Do',
      priority: 'High',
      deadline: daysFromNow(7),
      createdAt: daysFromNow(-1),
      assignees: [rohan._id],
      reporter: maya._id,
      tags: ['Operations'],
      position: 0,
      checklist: [
        { text: 'Verify lab PC software pre-installs', completed: false },
      ],
      activity: [
        { actor: maya._id, action: 'created task', details: 'Added to To Do', createdAt: daysFromNow(-1) },
      ],
    },
  ];

  const createdTasks = await Task.create(tasksData);

  const nex3 = createdTasks.find((t) => t.taskCode === 'NEX-3');
  const ops1 = createdTasks.find((t) => t.taskCode === 'OPS-1');
  const core3 = createdTasks.find((t) => t.taskCode === 'CORE-3');

  await Comment.create([
    {
      task: nex3._id,
      author: maya._id,
      body: 'Ticket submission drawer and track filters are live in staging. Waiting on the claim endpoint check before moving to Review.',
      createdAt: daysFromNow(-1),
    },
    {
      task: nex3._id,
      author: aarav._id,
      body: 'Awesome, I will test the claim & resolve flow with Kabir tonight and verify mobile card spacing.',
      createdAt: hoursFromNow(-12),
    },
    {
      task: ops1._id,
      author: rohan._id,
      body: 'Campus IT approved 6 enterprise access points for Main Hall. Scheduling throughput stress test for tomorrow afternoon.',
      createdAt: hoursFromNow(-18),
    },
    {
      task: core3._id,
      author: elena._id,
      body: 'Updated the stroke contrast on the 7-day trend bars so it stays subtle against the #FAFAFA surface.',
      createdAt: hoursFromNow(-8),
    },
  ]);

  await Notification.create([
    {
      recipient: aarav._id,
      actor: maya._id,
      type: 'comment_added',
      title: 'New comment on NEX-3',
      message: 'Maya Nair: "Ticket submission drawer and track filters are live in staging..."',
      link: `/projects/${pPortal._id}?task=${nex3._id}`,
      relatedTask: nex3._id,
      read: false,
    },
    {
      recipient: aarav._id,
      actor: kabir._id,
      type: 'task_updated',
      title: 'Updated: CORE-2',
      message: 'Kabir Sharma moved task (Review → Completed).',
      link: `/projects/${pCore._id}`,
      read: false,
    },
    {
      recipient: aarav._id,
      actor: rohan._id,
      type: 'task_assigned',
      title: 'Assigned: OPS-1',
      message: 'Rohan Kapoor assigned you to "Confirm auditorium power strips & mesh Wi-Fi".',
      link: `/projects/${pOps._id}?task=${ops1._id}`,
      relatedTask: ops1._id,
      read: true,
    },
  ]);

  console.log('[Seed] CollabSpace sample data initialized successfully.');
  return true;
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await runSeed({ forceReset: true });
      await mongoose.connection.close();
      process.exit(0);
    } catch (err) {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    }
  })();
}

module.exports = { runSeed };

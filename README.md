# CollabSpace

A modern, minimalist full-stack team collaboration, project tracking, and Kanban task management web application built with **React + Tailwind CSS**, **Node.js + Express.js**, and **MongoDB (Mongoose)**.

## Features
- **Authentication & Profiles:** JWT authentication, bcrypt password hashing, profile customization, notification preferences, and instant Demo Account sign-in.
- **Workspaces & Role Permissions:** Multi-workspace support (`Admin`, `Manager`, `Member`) with invite codes and email member invitations.
- **Projects & Analytics:** Project timelines, completion progress bars, 7-day task velocity charts, and status distribution analytics.
- **Kanban Task Board:** Drag-and-drop task management (`@dnd-kit`), customizable board columns (add, rename, delete), priority levels, and list/board view toggle.
- **Checklists, Comments & Activity:** Subtasks with live completion tracking, threaded task comments, and full audit activity history.
- **Notifications:** Alerts for task assignments, status/priority updates, comments, and approaching 48-hour deadlines.

## Quick Start

1. **Ensure MongoDB is running** on `mongodb://127.0.0.1:27017` (or set `MONGO_URI` in `server/.env`).
   If starting a local instance manually:
   ```powershell
   mkdir data\db
   mongod --dbpath .\data\db
   ```
2. **Install dependencies** (already installed if cloned/set up):
   ```powershell
   npm run install:all
   ```
3. **Seed sample data** (also auto-seeds on first server boot when `AUTO_SEED=true`):
   ```powershell
   npm run seed
   ```
4. **Run both API and Frontend in development**:
   ```powershell
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api`

## Demo Credentials
- **Email:** `aarav@collabspace.io`
- **Password:** `Demo@1234`
(Or click **"Explore Demo Account"** on the login page.)

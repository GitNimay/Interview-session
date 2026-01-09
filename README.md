# Interview Portal (Prototype)

A secure, high-fidelity interview environment designed for AI-monitored candidate assessments. This generic, stateless frontend prototype demonstrates the candidate journey from login to post-interview processing.

<div align="center">
  <img src="https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/scan-face.svg" width="60" height="60" alt="Logo" />
  <h3 align="center">Secure Interview Environment</h3>
</div>

## 🚀 Overview

The **Interview Portal** is a React-based application built with **Vite** and **Tailwind CSS**. It simulates a proctored interview session where candidates undergo a rigid setup process (hardware & network checks) before entering a timed, monitored interview room.

The application is designed to be **stateless**, relying on session IDs (architecture planned for [Supabase integration](./supabase-interview-session.txt)) to manage the interview lifecycle.

## ✨ Key Features

### 1. 🔐 Secure Entry
- **Credential Validation**: Simple login interface accepting User ID and Password.
- **Simulated Auth**: Mock delay to demonstrate secure handshake visualization.

### 2. ⚙️ Pre-Interview Setup
A multi-step wizard ensures the candidate's environment is ready:
- **📄 Resume Upload**: Drag-and-drop interface with simulated progress bars.
- **📹 Hardware Check**: Requesting real permissions for Camera & Microphone. Includes a **real-time audio frequency visualizer**.
- **🌐 Network Diagnostics**: Simulated speed test (Upload/Download/Ping/Jitter) with dynamic graph visualization.
- **📋 Briefing**: Final confirmation of rules (Full-screen mode, AI monitoring policies).

### 3. 🎥 Live Interview Room
The core experience features:
- **Active Webcam Feed**: With "REC" indicators and status lights.
- **Timed Questions**: Strict 2-minute timer per question with auto-advance.
- **🛡️ Anti-Cheat Monitoring**:
  - Detects tab switching (visibility change events) and logs warnings.
  - Simulates an "AI Monitor" checking for anomalies.
- **📝 Real-time Transcripts**: Simulates live speech-to-text generation.

### 4. 📤 Post-Interview Processing
A polished "winding down" screen that visualizes:
- Video Encryption & Upload.
- Server Processing.
- AI Behavioral Analysis.
- Final "Thank You" state.

## 🛠️ Tech Stack

- **Framework**: React 19 (Hooks, Functional Components)
- **Build Tool**: Vite
- **Styling**: Tailwind CSS (via CDN in `index.html`) + standard CSS
- **Icons**: Lucide React
- **Language**: TypeScript

## 📦 Project Structure

```bash
interview-portal/
├── components/          # Core feature components
│   ├── LoginScreen.tsx       # Entry point
│   ├── PreInterviewSetup.tsx # Hardware/Network checks
│   ├── InterviewRoom.tsx     # Main interview loop
│   ├── CyberBackground.tsx   # Visual background effects
│   ├── Input.tsx             # Reusable UI
│   └── Button.tsx            # Reusable UI
├── App.tsx             # Main layout & state manager
├── index.html          # Entry HTML (Tailwind CDN included here)
├── supabase-interview-session.txt # Architecture for Supabase backend
└── package.json
```

## 🏃‍♂️ Running Locally

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start Development Server**
   ```bash
   npm run dev
   ```

3. **Open in Browser**
   Navigate to `http://localhost:3000` (or the port shown in your terminal).

## 🔮 Roadmap / Architecture

The application is designed to eventually connect to a **Supabase** backend. 
See `supabase-interview-session.txt` for the detailed Product Requirements Document (PRD) regarding:
- **Stateless Sessions**: Removing local state in favor of `interview_sessions` table.
- **Secure Storage**: Storing recordings and transcripts directly to storage buckets.
- **AI Integration**: Backend triggers for analyzing candidate performance.

## 🎨 Design System

The app utilizes a "Cyber/Dark" aesthetic:
- **Colors**: Zinc-950 background, Blue-500 accents, Red-500 alerts used for recording.
- **Effects**: Glassmorphism (backdrops), subtle gradients, and CSS animations (fade-in, slide-up).

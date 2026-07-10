# 🎓 HimShikhar — AI Assignment Feedback Platform

A full-stack web application where students submit coding assignments and written answers. The system uses AI to generate rubric-based feedback. Instructors review the AI feedback before publishing it to students. The platform also provides analytics showing common mistakes across the class.

**Key Principle:** AI provides feedback and suggestions only — it NEVER automatically assigns final grades without instructor approval.

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Installation](#-installation)
- [Environment Variables](#-environment-variables)
- [Running the Application](#-running-the-application)
- [Seed Data](#-seed-data)
- [Default Credentials](#-default-credentials)
- [API Documentation](#-api-documentation)
- [Architecture](#-architecture)
- [Testing](#-testing)
- [Future Scope](#-future-scope)

---

## ✨ Features

### Student
- View available assignments
- Upload assignments (PDF, DOCX, TXT, ZIP)
- View submission history
- View AI-generated + instructor-approved feedback

### Instructor
- Create assignments and rubrics
- View all student submissions
- Generate AI feedback per submission
- Edit, approve, and publish feedback
- Analytics dashboard with charts

### Administrator
- Manage users (CRUD, role changes)
- Manage courses
- View system activity logs
- System statistics

### AI Module
- Text extraction from PDF/DOCX/TXT
- Rubric-based structured feedback generation
- Confidence scoring
- Fallback mock feedback for development without API key

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, React Router, Axios, Recharts, React Icons |
| Backend | Python 3, Flask, Flask-CORS, Flask-JWT-Extended, SQLAlchemy |
| Database | SQLite |
| AI | OpenAI API (GPT-3.5-turbo / GPT-4) |
| Auth | JWT (JSON Web Tokens) |

---

## 📁 Project Structure

```
├── frontend/               # React frontend (Vite)
│   ├── src/
│   │   ├── api/            # Axios instance
│   │   ├── components/     # Reusable components
│   │   ├── context/        # Auth context
│   │   ├── pages/          # All page components
│   │   │   ├── student/
│   │   │   ├── instructor/
│   │   │   └── admin/
│   │   └── styles/         # CSS files
│   ├── package.json
│   └── vite.config.js
├── backend/                # Flask backend
│   ├── routes/             # API route blueprints
│   ├── tests/              # Unit tests
│   ├── uploads/            # File upload storage
│   ├── app.py              # App entry point
│   ├── models.py           # SQLAlchemy models
│   ├── config.py           # Configuration
│   └── seed.py             # Database seeder
├── ai/                     # AI module
│   ├── prompts.py          # Prompt templates
│   └── feedback_engine.py  # OpenAI integration
├── database/               # Seed data CSVs
│   ├── assignments.csv
│   ├── submissions.csv
│   ├── rubric.csv
│   └── feedback_logs.csv
├── docs/                   # Documentation
├── screenshots/            # Application screenshots
├── presentation/           # Presentation materials
├── requirements.txt
├── .gitignore
└── README.md
```

---

## 🚀 Installation

### Prerequisites
- Python 3.9+
- Node.js 18+
- npm 9+

### Backend Setup

```bash
# Navigate to backend
cd backend

# Create virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy environment template
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY (optional for dev)
```

### Frontend Setup

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install
```

---

## 🔑 Environment Variables

Create a `.env` file in the `backend/` directory:

```env
SECRET_KEY=your-secret-key-here
DATABASE_URL=sqlite:///assignment_feedback.db
OPENAI_API_KEY=your-openai-api-key    # Optional — mock feedback works without it
OPENAI_MODEL=gpt-3.5-turbo
```

---

## ▶️ Running the Application

### 1. Start the Backend

```bash
cd backend
python seed.py      # Seed database with sample data (run once)
python app.py       # Start Flask server on port 5000
```

### 2. Start the Frontend

```bash
cd frontend
npm run dev         # Start Vite dev server on port 5173
```

### 3. Open in Browser

Navigate to: **http://localhost:5173**

---

## 🌱 Seed Data

The database comes with realistic sample data:
- **10 assignments** across 8 CS courses
- **50 submissions** from 10 students
- **15 rubric criteria** across assignments
- **50 feedback records** with varying statuses
- **13 users** (10 students, 2 instructors, 1 admin)
- **8 courses**

Run the seeder:
```bash
cd backend
python seed.py
```

---

## 🔐 Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Student | aarav@student.edu | student123 |
| Instructor | rajesh@instructor.edu | instructor123 |
| Admin | admin@platform.edu | admin123 |

---

## 📚 API Documentation

Full API docs available at: [`docs/api_documentation.md`](docs/api_documentation.md)

Key endpoints:
- `POST /api/login` — Authenticate
- `POST /api/register` — Create account
- `GET /api/assignments` — List assignments
- `POST /api/submissions` — Upload submission
- `POST /api/feedback/generate` — Generate AI feedback
- `PUT /api/feedback/approve` — Approve feedback
- `PUT /api/feedback/publish` — Publish to student
- `GET /api/analytics` — Dashboard analytics

---

## 🏗 Architecture

```
┌─────────────┐     ┌─────────────────┐     ┌──────────────┐
│   React UI  │────▶│  Flask REST API  │────▶│   SQLite DB  │
│  (Vite Dev) │◀────│  (Port 5000)     │◀────│              │
└─────────────┘     └────────┬────────┘     └──────────────┘
                             │
                     ┌───────▼───────┐
                     │  OpenAI API   │
                     │  (GPT-3.5/4)  │
                     └───────────────┘
```

- **Frontend** proxies API calls through Vite dev server to Flask
- **JWT tokens** stored in localStorage for authentication
- **AI module** extracts text from uploaded files and generates structured feedback
- **Feedback workflow**: Generate → Edit → Approve → Publish

---

## 🧪 Testing

```bash
cd backend
python -m pytest tests/ -v
```

Tests cover:
- Authentication (registration, login, profile)
- Assignment CRUD operations
- Feedback generation, approval, and publishing workflow
- Role-based access control

---

## 🔮 Future Scope

- **Real-time notifications** with WebSocket support
- **Plagiarism detection** integration
- **Batch feedback generation** for entire classes
- **Student performance tracking** over time
- **LMS integration** (Canvas, Moodle)
- **Multi-language support**
- **PDF report generation** for feedback
- **Advanced AI models** (fine-tuned for specific subjects)
- **Collaborative reviewing** with multiple instructors
- **Mobile app** (React Native)

---

## 📄 License

This project is built for educational purposes.

---

Built with ❤️ for better education — **HimShikhar** © 2026

# CoreHire AI 🚀

CoreHire AI is a state-of-the-art, AI-powered recruitment platform designed to streamline the hiring process from application to interview. It leverages advanced AI models to evaluate resumes, conduct assessments, and host live AI-powered interviews.

## ✨ Key Features

- **🤖 AI Interviewer**: Live, real-time interview sessions powered by Gemini Live API, providing interactive and intelligent assessment of candidates.
- **📄 ATS Checker**: Automated resume evaluation and scoring against job descriptions using Google Gemini AI.
- **🧠 OIR Assessment**: Comprehensive Online Intelligence Rating tests for cognitive evaluation.
- **💻 Coding Assessment**: Integrated coding environment for technical skill assessment.
- **📊 Admin Dashboard**: Professional interface for recruiters to post jobs, manage applications, and review AI-generated scores.
- **👤 Candidate Dashboard**: Streamlined interface for applicants to track status and complete assigned assessments.

## 🛠️ Technology Stack

### Backend
- **Framework**: FastAPI (Python)
- **Database**: SQLite (Primary), MongoDB (Analytics)
- **Cache/Queue**: Redis
- **AI Integration**: Google Gemini API
- **ORM**: SQLAlchemy

### Frontend
- **Framework**: React.js with Vite
- **Styling**: Tailwind CSS
- **State Management**: TanStack Query (React Query)
- **Icons**: Lucide React
- **Routing**: React Router DOM

## 🚀 Getting Started

### Prerequisites
- Python 3.8+
- Node.js & npm
- Redis Server
- MongoDB Server

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Set up environment variables in a `.env` file:
   ```env
   GEMINI_API_KEY=your_api_key_here
   MONGODB_URI=mongodb://localhost:27017
   REDIS_HOST=localhost
   REDIS_PORT=6379
   ```
4. Run database migrations:
   ```bash
   python migrate.py
   ```
5. Start the server:
   ```bash
   uvicorn main:app --reload
   ```

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend/frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## 🔒 Authentication
The system uses a dummy authentication logic for development:
- **Admin**: `admin@hirestop.com`
- **Candidate**: Any other email

## 📄 License
This project is for demonstration purposes.

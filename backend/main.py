from fastapi import FastAPI, Depends, HTTPException, status
from dotenv import load_dotenv
import os

# Load environment variables from .env file
load_dotenv()
from pydantic import BaseModel
from auth import create_access_token
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

import models
from database import engine
from routers import jobs, applications, oir, coding, proctoring, ats, interview

# Create database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Job Board API")

# Setup CORS for the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded files (resumes) statically for now
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Include routers
app.include_router(jobs.router)
app.include_router(applications.router)

app.include_router(oir.router)
app.include_router(coding.router)
app.include_router(proctoring.router)
app.include_router(ats.router)
app.include_router(interview.router)

class LoginRequest(BaseModel):
    email: str
    password: str

@app.post("/login")
def login(request: LoginRequest):
    # Dummy authentication logic
    role = "admin" if request.email == "admin@hirestop.com" else "candidate"
    
    # In a real app, verify password against db
    access_token = create_access_token(
        data={"sub": request.email, "role": role}
    )
    return {"access_token": access_token, "token_type": "bearer", "role": role}

@app.get("/")
def read_root():
    return {"message": "Welcome to the Job Board API!"}

@app.get("/health")
def health_check():
    return {"status": "ok"}

from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, DateTime, Text, Float
from sqlalchemy.orm import relationship
from datetime import datetime

from database import Base

class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(Text)
    company = Column(String, index=True)
    location = Column(String)
    openings = Column(Integer, default=1) # How many job openings
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    applications = relationship("Application", back_populates="job")

class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id"))
    user_id = Column(String, index=True) # Supabase auth user id
    email = Column(String, index=True)
    cover_letter = Column(Text) # Why they want to join
    resume_url = Column(String) # Path or URL to the stored resume
    status = Column(String, default="pending") # pending, shortlisted, etc.
    next_stage_date = Column(DateTime, nullable=True) # Next round / shortlist date
    remarks = Column(Text, nullable=True) # HR / Admin remarks
    assigned_test_id = Column(Integer, ForeignKey("oir_tests.id"), nullable=True)
    assigned_coding_id = Column(Integer, ForeignKey("coding_problems.id"), nullable=True)
    ats_score = Column(Integer, nullable=True)
    ats_json = Column(Text, nullable=True) # Stores the full JSON analysis
    interview_status = Column(String, default="not_scheduled") # not_scheduled, invited, completed
    interview_score = Column(Float, nullable=True)
    interview_summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    job = relationship("Job", back_populates="applications")
    stage_results = relationship("ApplicationStageResult", back_populates="application")

class Stage(Base):
    __tablename__ = "stages"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True) # shortlist, aptitude, interview, final
    order_no = Column(Integer)

    results = relationship("ApplicationStageResult", back_populates="stage")

class ApplicationStageResult(Base):
    __tablename__ = "application_stage_results"

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("applications.id"))
    stage_id = Column(Integer, ForeignKey("stages.id"))
    score = Column(Float, nullable=True)
    status = Column(String) # pass / fail
    remarks = Column(Text, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    application = relationship("Application", back_populates="stage_results")
    stage = relationship("Stage", back_populates="results")

class OirTest(Base):
    __tablename__ = "oir_tests"
    id = Column(Integer, primary_key=True, index=True)
    test_name = Column(String, unique=True, index=True)
    total_questions = Column(Integer, default=45)
    created_at = Column(DateTime, default=datetime.utcnow)

    questions = relationship("OirQuestion", back_populates="test", cascade="all, delete-orphan")

class OirQuestion(Base):
    __tablename__ = "oir_questions"
    id = Column(Integer, primary_key=True, index=True)
    test_id = Column(Integer, ForeignKey("oir_tests.id"))
    question_text = Column(Text)
    question_image = Column(String) # URL or path
    correct_option = Column(String) # e.g., "0", "1", ...
    
    test = relationship("OirTest", back_populates="questions")
    options = relationship("OirQuestionOption", back_populates="question", cascade="all, delete-orphan", order_by="OirQuestionOption.options_order")

class OirQuestionOption(Base):
    __tablename__ = "oir_question_options"
    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(Integer, ForeignKey("oir_questions.id"))
    option_text = Column(Text)
    options_order = Column(Integer)

    question = relationship("OirQuestion", back_populates="options")

class OirTestResult(Base):
    __tablename__ = "oir_test_results"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True)
    test_id = Column(Integer, ForeignKey("oir_tests.id"))
    score = Column(Integer)
    time_taken_seconds = Column(Integer)
    attempts = Column(Integer, default=1)
    submitted_at = Column(DateTime, default=datetime.utcnow)

    test = relationship("OirTest")

class CodingProblem(Base):
    __tablename__ = "coding_problems"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(Text)
    difficulty = Column(String, default="Easy")
    sample_input = Column(Text)
    sample_output = Column(Text)
    test_cases_input = Column(Text) # JSON string or comma separated
    test_cases_output = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

class CodingSubmission(Base):
    __tablename__ = "coding_submissions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True)
    problem_id = Column(Integer, ForeignKey("coding_problems.id"))
    code = Column(Text)
    language_id = Column(Integer) # Judge0 language id
    status = Column(String) # Accepted, Wrong Answer, etc.
    score = Column(Integer, default=0) # Accuracy %
    passed_count = Column(Integer, default=0)
    total_count = Column(Integer, default=0)
    submitted_at = Column(DateTime, default=datetime.utcnow)

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True) # Supabase auth user id
    message = Column(Text)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

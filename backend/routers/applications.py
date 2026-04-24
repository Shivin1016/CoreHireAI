from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Query, Form
from sqlalchemy.orm import Session
from typing import List
import os
import shutil
import uuid

import models, schemas
from database import get_db
from auth import get_current_user, require_admin

router = APIRouter(
    prefix="/applications",
    tags=["applications"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/jobs/{job_id}/apply", response_model=schemas.Application)
async def apply_for_job(
    job_id: int,
    email: str = Form(...),
    cover_letter: str = Form(...),
    resume: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user) # Protected route
):
    # Check if job exists
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")

    # Check if user already applied
    existing_application = db.query(models.Application).filter(
        models.Application.job_id == job_id,
        models.Application.user_id == current_user["sub"]
    ).first()
    if existing_application:
        raise HTTPException(status_code=400, detail="You have already applied for this job")

    # Save the uploaded resume locally
    file_extension = os.path.splitext(resume.filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(resume.file, buffer)
        
    # In a real app with Supabase, you would upload to Supabase Storage here
    # resume_url = supabase.storage.from_("resumes").upload(unique_filename, resume.file)

    # Create application record
    db_application = models.Application(
        job_id=job_id,
        user_id=current_user["sub"],
        email=email,
        cover_letter=cover_letter,
        resume_url=file_path # Saving local path for now
    )
    db.add(db_application)
    db.commit()
    db.refresh(db_application)
    
    return db_application

@router.get("/jobs/{job_id}", response_model=List[schemas.ApplicationWithDetails])
def get_job_applications(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user)
):
    # Ideally, add logic here to check if current_user is the employer who posted the job
    applications = db.query(models.Application).filter(models.Application.job_id == job_id).all()
    # Populate OIR and Coding results
    for app in applications:
        if app.assigned_test_id:
            app.oir_results = db.query(models.OirTestResult).filter(
                models.OirTestResult.user_id == app.user_id,
                models.OirTestResult.test_id == app.assigned_test_id
            ).all()
        else:
            app.oir_results = []
            
        if app.assigned_coding_id:
            app.coding_submissions = db.query(models.CodingSubmission).filter(
                models.CodingSubmission.user_id == app.user_id,
                models.CodingSubmission.problem_id == app.assigned_coding_id
            ).all()
        else:
            app.coding_submissions = []
            
    return applications

@router.get("/me", response_model=List[schemas.ApplicationWithDetails])
def get_my_applications(
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user)
):
    """
    Get all applications and their stage results for the currently logged-in user.
    """
    applications = db.query(models.Application).filter(
        models.Application.user_id == current_user["sub"]
    ).all()
    # Populate OIR and Coding results
    for app in applications:
        if app.assigned_test_id:
            app.oir_results = db.query(models.OirTestResult).filter(
                models.OirTestResult.user_id == app.user_id,
                models.OirTestResult.test_id == app.assigned_test_id
            ).all()
        else:
            app.oir_results = []
            
        if app.assigned_coding_id:
            app.coding_submissions = db.query(models.CodingSubmission).filter(
                models.CodingSubmission.user_id == app.user_id,
                models.CodingSubmission.problem_id == app.assigned_coding_id
            ).all()
        else:
            app.coding_submissions = []
            
    return applications

@router.get("/all", response_model=List[schemas.ApplicationWithDetails])
def get_all_applications(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: str = Depends(require_admin)
):
    """
    Get all applications. Requires admin privileges (to be implemented).
    """
    # TODO: Add admin role check for current_user
    applications = db.query(models.Application).offset(skip).limit(limit).all()
    # Populate OIR and Coding results
    for app in applications:
        if app.assigned_test_id:
            app.oir_results = db.query(models.OirTestResult).filter(
                models.OirTestResult.user_id == app.user_id,
                models.OirTestResult.test_id == app.assigned_test_id
            ).all()
        else:
            app.oir_results = []
            
        if app.assigned_coding_id:
            app.coding_submissions = db.query(models.CodingSubmission).filter(
                models.CodingSubmission.user_id == app.user_id,
                models.CodingSubmission.problem_id == app.assigned_coding_id
            ).all()
        else:
            app.coding_submissions = []
            
    return applications

@router.patch("/{application_id}", response_model=schemas.ApplicationWithDetails)
def update_application(
    application_id: int,
    app_update: schemas.ApplicationUpdateAdmin,
    db: Session = Depends(get_db),
    current_user: str = Depends(require_admin)
):
    """
    Update an application's status or next stage date. Requires admin privileges.
    """
    # TODO: Add admin role check for current_user
    db_application = db.query(models.Application).filter(models.Application.id == application_id).first()
    if db_application is None:
        raise HTTPException(status_code=404, detail="Application not found")

    update_data = app_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_application, key, value)

    # Automatic interview invitation if shortlisted
    if update_data.get("status") == "shortlisted":
        db_application.interview_status = "invited"

    db.commit()
    db.refresh(db_application)
    
    # Populate OIR results for return
    if db_application.assigned_test_id:
        db_application.oir_results = db.query(models.OirTestResult).filter(
            models.OirTestResult.user_id == db_application.user_id,
            models.OirTestResult.test_id == db_application.assigned_test_id
        ).all()
    else:
        db_application.oir_results = []
        
    # Populate Coding results
    if db_application.assigned_coding_id:
        db_application.coding_submissions = db.query(models.CodingSubmission).filter(
            models.CodingSubmission.user_id == db_application.user_id,
            models.CodingSubmission.problem_id == db_application.assigned_coding_id
        ).all()
    else:
        db_application.coding_submissions = []
        
    return db_application

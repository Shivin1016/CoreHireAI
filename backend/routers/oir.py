from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
import os
import uuid
import shutil
from datetime import datetime

import models, schemas
from database import get_db
from auth import get_current_user, require_admin

router = APIRouter(
    prefix="/oir",
    tags=["oir"],
)

UPLOAD_DIR = "uploads/oir"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# ================================================
#    ADMIN ENDPOINTS
# ================================================

@router.post("/tests", response_model=schemas.OirTest)
def create_oir_test(
    test: schemas.OirTestCreate,
    db: Session = Depends(get_db),
    current_user: str = Depends(require_admin)
):
    # TODO: Add admin check
    db_test = models.OirTest(**test.model_dump())
    try:
        db.add(db_test)
        db.commit()
        db.refresh(db_test)
    except Exception as e:
        db.rollback()
        if "UNIQUE constraint failed" in str(e):
            raise HTTPException(status_code=400, detail="Test name already exists")
        raise HTTPException(status_code=500, detail="Internal server error")
    return db_test

@router.post("/tests/{test_id}/questions", response_model=schemas.OirQuestion)
def add_question_to_test(
    test_id: int,
    question_text: str = Form(None),
    correct_option: str = Form(...),
    options: List[str] = Form(...), # Expecting options as a list of strings
    image: UploadFile = File(None),
    db: Session = Depends(get_db),
    current_user: str = Depends(require_admin)
):
    # TODO: Add admin check
    db_test = db.query(models.OirTest).filter(models.OirTest.id == test_id).first()
    if not db_test:
        raise HTTPException(status_code=404, detail="Test not found")

    image_path = None
    if image:
        file_ext = os.path.splitext(image.filename)[1]
        file_name = f"{uuid.uuid4()}{file_ext}"
        image_path = os.path.join(UPLOAD_DIR, file_name)
        with open(image_path, "wb") as buffer:
            shutil.copyfileobj(image.file, buffer)
        image_path = image_path.replace("\\", "/")

    db_question = models.OirQuestion(
        test_id=test_id,
        question_text=question_text,
        question_image=image_path,
        correct_option=correct_option
    )
    db.add(db_question)
    db.flush() # Get question ID

    for idx, opt_text in enumerate(options):
        db_option = models.OirQuestionOption(
            question_id=db_question.id,
            option_text=opt_text,
            options_order=idx
        )
        db.add(db_option)

    db.commit()
    db.refresh(db_question)
    return db_question

# ================================================
#    USER ENDPOINTS
# ================================================

@router.get("/tests", response_model=List[schemas.OirTest])
def get_available_tests(
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user)
):
    # In a real app, check if user is shortlisted for a job that requires OIR
    return db.query(models.OirTest).all()

@router.get("/tests/{test_id}", response_model=schemas.OirTestWithQuestionsPublic)
def get_test_details(
    test_id: int,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user)
):
    # Check if user has already attempted this test
    existing_result = db.query(models.OirTestResult).filter(
        models.OirTestResult.user_id == current_user["sub"],
        models.OirTestResult.test_id == test_id
    ).first()
    
    if existing_result:
        raise HTTPException(
            status_code=403, 
            detail="You have already attempted this test. Multiple attempts are not allowed."
        )

    db_test = db.query(models.OirTest).filter(models.OirTest.id == test_id).first()
    if not db_test:
        raise HTTPException(status_code=404, detail="Test not found")
    return db_test

@router.post("/tests/{test_id}/submit", response_model=schemas.OirTestResult)
def submit_test_result(
    test_id: int,
    submission: schemas.OirTestResultSubmit,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user)
):
    # Fetch correct answers
    questions = db.query(models.OirQuestion).filter(models.OirQuestion.test_id == test_id).all()
    correct_answers = {q.id: q.correct_option for q in questions}
    
    # Calculate score
    score = 0
    for q_id, chosen_opt in submission.answers.items():
        correct_opt = correct_answers.get(int(q_id))
        if correct_opt == chosen_opt:
            score += 1

    # Check if result already exists (unique constraint)
    existing_result = db.query(models.OirTestResult).filter(
        models.OirTestResult.user_id == current_user["sub"],
        models.OirTestResult.test_id == test_id
    ).first()

    if existing_result:
        existing_result.score = score
        existing_result.time_taken_seconds = submission.time_taken_seconds
        existing_result.attempts += 1
        existing_result.submitted_at = datetime.utcnow()
        db_result = existing_result
    else:
        db_result = models.OirTestResult(
            user_id=current_user["sub"],
            test_id=test_id,
            score=score,
            time_taken_seconds=submission.time_taken_seconds,
            submitted_at=datetime.utcnow()
        )
        db.add(db_result)

    db.commit()
    db.refresh(db_result)

    # Automatically update application status to test_completed
    db.query(models.Application).filter(
        models.Application.user_id == current_user["sub"],
        models.Application.assigned_test_id == test_id
    ).update({"status": "test_completed"})
    db.commit()

    return db_result

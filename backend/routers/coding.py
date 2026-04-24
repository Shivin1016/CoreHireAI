from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import subprocess
import tempfile
import os
import sys
from datetime import datetime

import models, schemas
from database import get_db
from auth import get_current_user, require_admin

router = APIRouter(
    prefix="/coding",
    tags=["coding"],
)

def run_local_code(language: str, code: str, stdin: str = ""):
    with tempfile.TemporaryDirectory() as tmpdir:
        if language == "python":
            file_path = os.path.join(tmpdir, "solution.py")
            with open(file_path, "w", encoding="utf-8") as f: f.write(code)
            cmd = [sys.executable, file_path]
        elif language == "javascript":
            file_path = os.path.join(tmpdir, "solution.js")
            with open(file_path, "w", encoding="utf-8") as f: f.write(code)
            cmd = ["node", file_path]
        elif language == "cpp":
            file_path = os.path.join(tmpdir, "solution.cpp")
            exe_path = os.path.join(tmpdir, "solution.exe")
            with open(file_path, "w", encoding="utf-8") as f: f.write(code)
            try:
                subprocess.run(["g++", file_path, "-o", exe_path], capture_output=True, text=True, timeout=10)
                cmd = [exe_path]
            except: return {"stdout": "", "stderr": "g++ not found", "exit_code": 1}
        elif language == "java":
            file_path = os.path.join(tmpdir, "Solution.java")
            with open(file_path, "w", encoding="utf-8") as f: f.write(code)
            try:
                subprocess.run(["javac", file_path], capture_output=True, text=True, timeout=10)
                cmd = ["java", "-cp", tmpdir, "Solution"]
            except: return {"stdout": "", "stderr": "java not found", "exit_code": 1}
        else: return {"stdout": "", "stderr": "lang not supported", "exit_code": 1}

        try:
            result = subprocess.run(cmd, input=stdin, capture_output=True, text=True, timeout=5, encoding="utf-8")
            return {"stdout": result.stdout, "stderr": result.stderr, "exit_code": result.returncode}
        except Exception as e: return {"stdout": "", "stderr": str(e), "exit_code": 1}

@router.get("/problems", response_model=List[schemas.CodingProblem])
def get_problems(db: Session = Depends(get_db), current_user: str = Depends(get_current_user)):
    return db.query(models.CodingProblem).all()

@router.get("/problems/{problem_id}", response_model=schemas.CodingProblem)
def get_problem(problem_id: int, db: Session = Depends(get_db), current_user: str = Depends(get_current_user)):
    prob = db.query(models.CodingProblem).filter(models.CodingProblem.id == problem_id).first()
    if not prob: raise HTTPException(status_code=404, detail="Problem not found")
    return prob

@router.post("/problems", response_model=schemas.CodingProblem)
def create_problem(
    problem: schemas.CodingProblemBase, 
    db: Session = Depends(get_db), 
    current_user: str = Depends(require_admin)
):
    """Admin only: Create a new coding problem"""
    db_problem = models.CodingProblem(
        title=problem.title,
        description=problem.description,
        difficulty=problem.difficulty,
        sample_input=problem.sample_input,
        sample_output=problem.sample_output,
        test_cases_input=problem.test_cases_input,
        test_cases_output=problem.test_cases_output
    )
    db.add(db_problem)
    db.commit()
    db.refresh(db_problem)
    return db_problem

@router.post("/compile", response_model=schemas.CodingCompileResponse)
def compile_code(req: schemas.CodingCompileRequest, current_user: str = Depends(get_current_user)):
    res = run_local_code(req.language, req.code, req.stdin)
    return {"stdout": res["stdout"], "stderr": res["stderr"], "output": res["stdout"] if not res["stderr"] else f"{res['stdout']}\n{res['stderr']}", "exit_code": res["exit_code"]}

@router.post("/submit", response_model=schemas.CodingSubmission)
async def submit_code(
    submission: schemas.CodingSubmissionCreate,
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user)
):
    problem = db.query(models.CodingProblem).filter(models.CodingProblem.id == submission.problem_id).first()
    if not problem: raise HTTPException(status_code=404, detail="Problem not found")

    lang_name = "python" if submission.language_id == 71 else "javascript" if submission.language_id == 63 else "cpp" if submission.language_id == 54 else "java"
    
    test_inputs = problem.test_cases_input.split('|') if problem.test_cases_input else []
    test_outputs = problem.test_cases_output.split('|') if problem.test_cases_output else []
    
    total_passed = 0
    num_tests = len(test_inputs)
    
    for i in range(num_tests):
        res = run_local_code(lang_name, submission.code, test_inputs[i])
        if res["stdout"].strip() == test_outputs[i].strip():
            total_passed += 1

    score = int((total_passed / num_tests) * 100) if num_tests > 0 else 0
    status = "Accepted" if score == 100 else "Wrong Answer" if score > 0 else "Failed"

    db_submission = models.CodingSubmission(
        user_id=current_user["sub"],
        problem_id=submission.problem_id,
        code=submission.code,
        language_id=submission.language_id,
        status=status,
        score=score,
        passed_count=total_passed,
        total_count=num_tests
    )
    db.add(db_submission)
    db.commit()
    db.refresh(db_submission)

    # Automatically update application status to test_completed
    db.query(models.Application).filter(
        models.Application.user_id == current_user["sub"],
        models.Application.assigned_coding_id == submission.problem_id
    ).update({"status": "test_completed"})
    db.commit()
    
    return db_submission

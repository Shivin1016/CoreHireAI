from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

# Shared properties
class JobBase(BaseModel):
    title: str
    company: str
    location: str
    openings: int = 1

class JobCreate(JobBase):
    description: str

class JobUpdate(JobBase):
    description: Optional[str] = None
    is_active: Optional[bool] = None
    openings: Optional[int] = None

# Properties shared by models stored in DB
class JobInDBBase(JobBase):
    id: int
    is_active: bool
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# Schema for listing jobs
class JobSummary(JobInDBBase):
    description: str

# Schema for retrieving a single job (full info)
class JobDetail(JobInDBBase):
    description: str

# Application Schemas
class ApplicationBase(BaseModel):
    email: Optional[str] = None
    cover_letter: Optional[str] = None
    next_stage_date: Optional[datetime] = None
    remarks: Optional[str] = None
    assigned_test_id: Optional[int] = None
    assigned_coding_id: Optional[int] = None
    ats_score: Optional[int] = None
    ats_json: Optional[str] = None
    interview_status: Optional[str] = None
    interview_score: Optional[float] = None
    interview_summary: Optional[str] = None

class ApplicationCreate(ApplicationBase):
    pass

class ApplicationUpdateAdmin(BaseModel):
    status: Optional[str] = None
    next_stage_date: Optional[datetime] = None
    remarks: Optional[str] = None
    assigned_test_id: Optional[int] = None
    assigned_coding_id: Optional[int] = None
    ats_score: Optional[int] = None
    ats_json: Optional[str] = None
    interview_status: Optional[str] = None
    interview_score: Optional[float] = None
    interview_summary: Optional[str] = None

class ApplicationInDBBase(ApplicationBase):
    id: int
    job_id: int
    user_id: str
    resume_url: str
    status: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class Application(ApplicationInDBBase):
    pass

# Stage Schemas
class StageBase(BaseModel):
    name: str
    order_no: int

class StageCreate(StageBase):
    pass

class Stage(StageBase):
    id: int

    class Config:
        from_attributes = True

# Application Stage Result Schemas
class ApplicationStageResultBase(BaseModel):
    score: Optional[float] = None
    status: str
    remarks: Optional[str] = None

class ApplicationStageResultCreate(ApplicationStageResultBase):
    stage_id: int

class ApplicationStageResult(ApplicationStageResultBase):
    id: int
    application_id: int
    stage_id: int
    updated_at: datetime
    stage: Optional[Stage] = None

    class Config:
        from_attributes = True

# Extended Application Schema
class ApplicationWithDetails(Application):
    stage_results: list[ApplicationStageResult] = []
    oir_results: List["OirTestResult"] = []
    coding_submissions: List["CodingSubmission"] = []

# OIR Test Schemas
class OirQuestionOptionBase(BaseModel):
    option_text: str
    options_order: int

class OirQuestionOptionCreate(OirQuestionOptionBase):
    pass

class OirQuestionOption(OirQuestionOptionBase):
    id: int
    class Config:
        from_attributes = True

class OirQuestionBase(BaseModel):
    question_text: Optional[str] = None
    question_image: Optional[str] = None
    correct_option: str

class OirQuestionCreate(OirQuestionBase):
    options: List[OirQuestionOptionCreate]

class OirQuestion(OirQuestionBase):
    id: int
    test_id: int
    options: List[OirQuestionOption]
    class Config:
        from_attributes = True

class OirQuestionPublic(BaseModel):
    id: int
    test_id: int
    question_text: Optional[str] = None
    question_image: Optional[str] = None
    options: List[OirQuestionOption]
    class Config:
        from_attributes = True

class OirTestBase(BaseModel):
    test_name: str
    total_questions: int = 45

class OirTestCreate(OirTestBase):
    pass

class OirTest(OirTestBase):
    id: int
    created_at: Optional[datetime] = None
    class Config:
        from_attributes = True

class OirTestWithQuestions(OirTest):
    questions: List[OirQuestion]

class OirTestWithQuestionsPublic(OirTest):
    questions: List[OirQuestionPublic]

class OirTestResultCreate(BaseModel):
    test_id: int
    score: int
    time_taken_seconds: int

class OirTestResultSubmit(BaseModel):
    test_id: int
    answers: dict[int, str] # question_id: selected_option_index
    time_taken_seconds: int

class OirTestResult(OirTestResultCreate):
    id: int
    user_id: str
    attempts: int
    submitted_at: datetime
    class Config:
        from_attributes = True

# Coding Round Schemas
class CodingProblemBase(BaseModel):
    title: str
    description: str
    difficulty: str = "Easy"

class CodingProblem(CodingProblemBase):
    id: int
    created_at: Optional[datetime] = None
    class Config:
        from_attributes = True

class CodingSubmissionCreate(BaseModel):
    problem_id: int
    code: str
    language_id: int # Judge0 language id

class CodingSubmission(CodingSubmissionCreate):
    id: int
    user_id: str
    status: str
    score: int
    passed_count: int
    total_count: int
    submitted_at: datetime
    class Config:
        from_attributes = True

class CodingCompileRequest(BaseModel):
    code: str
    language: str # piston name
    version: str
    stdin: Optional[str] = ""

class CodingCompileResponse(BaseModel):
    stdout: Optional[str] = ""
    stderr: Optional[str] = ""
    output: Optional[str] = ""
    exit_code: int

# Notification Schemas
class NotificationBase(BaseModel):
    message: str
    is_read: bool = False

class NotificationCreate(NotificationBase):
    user_id: str

class Notification(NotificationBase):
    id: int
    user_id: str
    created_at: datetime

    class Config:
        from_attributes = True

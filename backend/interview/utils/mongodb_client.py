import os
from motor.motor_asyncio import AsyncIOMotorClient

class MongoDBClient:
    def __init__(self):
        # Default to localhost if not provided
        self.uri = os.environ.get("MONGODB_URI", "mongodb://localhost:27017")
        self.client = AsyncIOMotorClient(self.uri)
        self.db = self.client["hiring_db"]
        self.piq_collection = self.db["piq_data"]
        self.interview_results = self.db["interview_results"]

    async def fetch_piq(self, candidate_id: str):
        # In this integrated app, we might want to fetch from the main SQLite DB 
        # but for compatibility with the interviewer module, we'll look in Mongo first
        return await self.piq_collection.find_one({"user_id": candidate_id})

    async def save_interview_result(self, session_id, candidate_id, transcript, analysis, turns, piq_data, duration_seconds):
        result = {
            "session_id": session_id,
            "candidate_id": candidate_id,
            "transcript": transcript,
            "analysis": analysis,
            "turns": turns,
            "piq_data": piq_data,
            "duration_seconds": duration_seconds,
            "created_at": os.getenv("CURRENT_TIME", "2026-04-24T16:11:00")
        }
        await self.interview_results.insert_one(result)
        return True

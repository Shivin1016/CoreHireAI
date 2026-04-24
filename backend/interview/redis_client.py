import json
import asyncio
from datetime import datetime

# Simple mock or basic Redis implementation for transcript storage
# In a real environment, you'd use: import redis.asyncio as redis

class RedisMock:
    def __init__(self):
        self.data = {}
        self.meta = {}

    async def rpush(self, key, value):
        if key not in self.data:
            self.data[key] = []
        self.data[key].append(value)
        return len(self.data[key])

    async def lrange(self, key, start, stop):
        if key not in self.data:
            return []
        # Basic slicing (stop is inclusive in Redis)
        if stop == -1:
            return self.data[key][start:]
        return self.data[key][start:stop+1]

    async def llen(self, key):
        return len(self.data.get(key, []))

    async def set(self, key, value):
        self.meta[key] = value

    async def get(self, key):
        return self.meta.get(key)

# Singleton mock for now, replace with real Redis if needed
redis_client = RedisMock()

async def append_transcript_entry(session_id: str, speaker: str, text: str):
    key = f"transcript:{session_id}"
    entry = {
        "speaker": speaker,
        "text": text,
        "timestamp": datetime.utcnow().isoformat()
    }
    await redis_client.rpush(key, json.dumps(entry))

async def get_transcript(session_id: str):
    key = f"transcript:{session_id}"
    entries = await redis_client.lrange(key, 0, -1)
    return [json.loads(e) for e in entries]

async def get_transcript_snapshot(session_id: str, last_n: int = 20):
    key = f"transcript:{session_id}"
    total = await redis_client.llen(key)
    start = max(0, total - last_n)
    entries = await redis_client.lrange(key, start, -1)
    
    snapshot = []
    for e in entries:
        obj = json.loads(e)
        snapshot.append(f"{obj['speaker']}: {obj['text']}")
    
    return "\n".join(snapshot)

async def get_transcript_length(session_id: str):
    key = f"transcript:{session_id}"
    return await redis_client.llen(key)

async def set_session_meta(session_id: str, data: dict):
    key = f"session_meta:{session_id}"
    await redis_client.set(key, json.dumps(data))

async def get_session_meta(session_id: str):
    key = f"session_meta:{session_id}"
    data = await redis_client.get(key)
    return json.loads(data) if data else {}

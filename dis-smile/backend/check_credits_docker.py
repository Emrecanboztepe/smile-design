import asyncio
from sqlalchemy import select
from models import User
from database import AsyncSessionLocal

async def check_credits():
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User).filter(User.email == "admin@dentalux.com"))
        user = result.scalar_one_or_none()
        
        if user:
            print(f"KULLANICI: {user.email}")
            print(f"VERİTABANINDAKİ KREDİ: {user.credits}")
        else:
            print("Kullanıcı bulunamadı!")

if __name__ == "__main__":
    asyncio.run(check_credits())

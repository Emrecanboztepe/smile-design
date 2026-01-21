import asyncio
from sqlalchemy import select
from models import User
from database import AsyncSessionLocal

async def add_credits():
    async with AsyncSessionLocal() as db:
        # Admin kullanıcısını bul
        result = await db.execute(select(User).filter(User.email == "admin@dentalux.com"))
        user = result.scalar_one_or_none()
        
        if user:
            print(f"Mevcut Kredi: {user.credits}")
            user.credits = 10000
            await db.commit()
            print(f"YENİ Kredi: {user.credits}")
            print("✅ Kredi tanımlama başarılı!")
        else:
            print("❌ Admin kullanıcısı bulunamadı!")

if __name__ == "__main__":
    asyncio.run(add_credits())

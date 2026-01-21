#!/usr/bin/env python3
"""
Seed data runner
"""

import os
import sys
sys.path.append(os.path.dirname(__file__))

from sqlalchemy.orm import Session
from database import SessionLocal, engine
from models import Base, User
from auth import get_password_hash

def main():
    print("🌱 DENTALUX SEED DATA BAŞLIYOR...")
    print("=" * 50)
    
    # Veritabanı bağlantısı
    db = SessionLocal()
    
    try:
        # Tabloları oluştur
        print("📋 Veritabanı tabloları oluşturuluyor...")
        Base.metadata.create_all(bind=engine)
        print("✅ Tablolar hazır")
        
        # Admin kullanıcısını oluştur
        print("👑 Admin kullanıcısı kontrol ediliyor...")
        admin_email = "admin@dentalux.com"
        admin = db.query(User).filter(User.email == admin_email).first()
        
        if admin:
            admin.credits = 500000
            admin.is_premium = True
            admin.role = "admin"
            print(f"✅ Mevcut admin güncellendi: {admin_email}")
        else:
            admin = User(
                email=admin_email,
                password_hash=get_password_hash("admin123"),
                full_name="DentalUX Admin",
                credits=500000,
                is_premium=True,
                role="admin"
            )
            db.add(admin)
            print(f"✅ Yeni admin oluşturuldu: {admin_email}")
        
        db.commit()
        
        print("=" * 50)
        print("🎉 SEED DATA TAMAMLANDI!")
        print(f"👑 Admin: admin@dentalux.com (Şifre: admin123)")
        print(f"💰 Admin Kredisi: 500,000")
        print("=" * 50)
        
    except Exception as e:
        print(f"❌ Hata oluştu: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    main()
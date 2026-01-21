#!/usr/bin/env python3
"""
Admin kullanıcı kontrolü
"""
import sys
import os

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database import SessionLocal
from models import User
from auth import verify_password

def check_admin():
    db = SessionLocal()
    
    try:
        print("🔍 ADMIN KULLANICI KONTROLÜ")
        print("=" * 40)
        
        # Admin kullanıcıyı bul
        admin = db.query(User).filter(User.email == "admin@dentalux.com").first()
        
        if admin:
            print(f"✅ Admin bulundu:")
            print(f"   📧 Email: {admin.email}")
            print(f"   👤 İsim: {admin.full_name}")
            print(f"   🏷️ Role: {admin.role}")
            print(f"   💰 Credits: {admin.credits}")
            print(f"   ⭐ Premium: {admin.is_premium}")
            print(f"   🔑 Password Hash: {admin.password_hash[:50] if admin.password_hash else 'YOK'}...")
            print(f"   🔐 Provider: {admin.provider}")
            
            # Şifre testi
            if admin.password_hash:
                test_password = "admin123"
                is_valid = verify_password(test_password, admin.password_hash)
                print(f"   🧪 Şifre testi (admin123): {'✅ DOĞRU' if is_valid else '❌ YANLIŞ'}")
            else:
                print("   ❌ Password hash yok!")
                
        else:
            print("❌ Admin kullanıcısı bulunamadı!")
            
        # Tüm admin'leri listele
        all_admins = db.query(User).filter(User.role == "admin").all()
        print(f"\n📋 Toplam admin sayısı: {len(all_admins)}")
        for i, admin in enumerate(all_admins, 1):
            print(f"   {i}. {admin.email} ({admin.full_name})")
            
    except Exception as e:
        print(f"❌ Hata: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    check_admin()
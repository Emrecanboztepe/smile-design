#!/usr/bin/env python3
"""
Create superuser (admin) script for Dentalux SaaS platform
"""
import sys
import os
from getpass import getpass

# Add parent directory to path to import modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import get_db
from models import User
from auth import get_password_hash
from sqlalchemy.exc import SQLAlchemyError

def create_superuser():
    """Create or update a superuser with admin privileges"""
    
    print("🔧 Dentalux Admin Kullanıcısı Oluşturma/Güncelleme")
    print("=" * 50)
    
    # Get database session
    db = next(get_db())
    
    try:
        # Get email from user
        email = input("Admin email adresi girin: ").strip().lower()
        
        if not email:
            print("❌ Email adresi boş olamaz!")
            return
        
        # Check if user exists
        existing_user = db.query(User).filter(User.email == email).first()
        
        if existing_user:
            print(f"✅ Kullanıcı bulundu: {existing_user.full_name} ({existing_user.email})")
            
            # Update existing user to admin
            existing_user.role = 'admin'
            existing_user.credits = 99999
            existing_user.is_premium = True
            
            db.commit()
            
            print("🎉 Kullanıcı başarıyla admin yapıldı!")
            print(f"   📧 Email: {existing_user.email}")
            print(f"   👤 İsim: {existing_user.full_name}")
            print(f"   🏆 Role: {existing_user.role}")
            print(f"   💰 Credits: {existing_user.credits}")
            print(f"   ⭐ Premium: {existing_user.is_premium}")
            
        else:
            print("❓ Kullanıcı bulunamadı. Yeni admin kullanıcısı oluşturuluyor...")
            
            # Get user details
            full_name = input("Admin kullanıcısının tam adı: ").strip()
            if not full_name:
                full_name = "Admin User"
            
            # Use default password
            password = "admin123"
            print(f"🔑 Varsayılan şifre kullanılıyor: {password}")
            
            # Create new admin user
            password_hash = get_password_hash(password)
            
            new_admin = User(
                email=email,
                full_name=full_name,
                password_hash=password_hash,
                role='admin',
                credits=99999,
                is_premium=True,
                provider='credentials'
            )
            
            db.add(new_admin)
            db.commit()
            
            print("🎉 Yeni admin kullanıcısı başarıyla oluşturuldu!")
            print(f"   📧 Email: {new_admin.email}")
            print(f"   👤 İsim: {new_admin.full_name}")
            print(f"   🔑 Şifre: {password}")
            print(f"   🏆 Role: {new_admin.role}")
            print(f"   💰 Credits: {new_admin.credits}")
            print(f"   ⭐ Premium: {new_admin.is_premium}")
        
        print("\n✨ İşlem tamamlandı! Artık admin paneline erişebilirsiniz.")
        print("🔄 Değişikliklerin etkili olması için çıkış yapıp tekrar giriş yapın.")
        
    except SQLAlchemyError as e:
        db.rollback()
        print(f"❌ Veritabanı hatası: {e}")
    except KeyboardInterrupt:
        print("\n\n⚠️  İşlem kullanıcı tarafından iptal edildi.")
    except Exception as e:
        print(f"❌ Beklenmeyen hata: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    create_superuser()
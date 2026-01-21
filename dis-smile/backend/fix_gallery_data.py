#!/usr/bin/env python3
"""
🔧 GALERİ VERİ TAMIRI
Bozuk galeri verilerini temizler
"""
import sys
import os

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database import SessionLocal
from models import ProcessedImage

def fix_gallery_data():
    """🔧 Galeri verilerini tamir et"""
    
    print("🔧 GALERİ VERİ TAMIRI")
    print("=" * 60)
    
    db = SessionLocal()
    
    try:
        # Tüm işlenmiş resimleri al
        all_images = db.query(ProcessedImage).all()
        print(f"📊 Toplam kayıt: {len(all_images)}")
        
        # Bozuk kayıtları bul
        broken_records = []
        valid_records = []
        
        for img in all_images:
            is_broken = False
            
            # Bozuk kayıt kontrolü
            if not img.original_path or img.original_path == "0" or img.original_path == "":
                is_broken = True
            elif not img.processed_path or img.processed_path == "0" or img.processed_path == "":
                is_broken = True
            else:
                # Dosya var mı kontrol et
                orig_path = os.path.join("uploads", img.original_path)
                proc_path = os.path.join("uploads", img.processed_path)
                
                if not os.path.exists(orig_path) and not os.path.exists(proc_path):
                    is_broken = True
            
            if is_broken:
                broken_records.append(img)
                print(f"❌ Bozuk kayıt: ID={img.id}, Original={img.original_path}, Processed={img.processed_path}")
            else:
                valid_records.append(img)
                print(f"✅ Geçerli kayıt: ID={img.id}, Shade={img.shade}")
        
        print(f"\n📊 Sonuç:")
        print(f"   ✅ Geçerli kayıt: {len(valid_records)}")
        print(f"   ❌ Bozuk kayıt: {len(broken_records)}")
        
        # Bozuk kayıtları sil
        if broken_records:
            print(f"\n🗑️ {len(broken_records)} bozuk kayıt siliniyor...")
            
            for broken in broken_records:
                db.delete(broken)
            
            db.commit()
            print("✅ Bozuk kayıtlar silindi!")
        
        # Son durum
        remaining = db.query(ProcessedImage).count()
        print(f"\n🎯 Kalan geçerli kayıt: {remaining}")
        
        # Örnek geçerli kayıtları göster
        if remaining > 0:
            print("\n📸 Örnek geçerli kayıtlar:")
            samples = db.query(ProcessedImage).limit(5).all()
            for sample in samples:
                print(f"   ID: {sample.id}, Shade: {sample.shade}, User: {sample.user_id}")
        
    except Exception as e:
        print(f"❌ Hata: {e}")
        db.rollback()
    finally:
        db.close()
    
    print("\n" + "=" * 60)
    print("🎉 GALERİ VERİ TAMIRI TAMAMLANDI!")
    print("🌐 Galeri URL: http://localhost:3000/gallery")

if __name__ == "__main__":
    fix_gallery_data()
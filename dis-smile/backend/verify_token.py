import os
import sys
from dotenv import load_dotenv
import replicate
from replicate.exceptions import ReplicateError

# Renkli çıktılar için
GREEN = '\033[92m'
RED = '\033[91m'
YELLOW = '\033[93m'
BLUE = '\033[94m'
RESET = '\033[0m'

def test_token():
    print(f"{BLUE}🔍 Replicate Token Doğrulanıyor...{RESET}")
    print("=" * 50)
    
    # 1. .env Yükle
    load_dotenv()
    token = os.getenv("REPLICATE_API_TOKEN")
    
    if not token:
        print(f"{RED}❌ HATA: .env dosyasında REPLICATE_API_TOKEN bulunamadı!{RESET}")
        print(f"{YELLOW}👉 Lütfen .env dosyasına REPLICATE_API_TOKEN=your_token_here ekleyin.{RESET}")
        return
    
    # Token bilgisini güvenli şekilde göster
    if len(token) > 10:
        masked_token = f"{token[:8]}...{token[-4:]}"
    else:
        masked_token = f"{token[:3]}..."
    
    print(f"🔑 Okunan Token: {masked_token} (Uzunluk: {len(token)})")
    print()
    
    # 2. Replicate client'ı ayarla
    try:
        client = replicate.Client(api_token=token)
        print(f"{BLUE}📡 API bağlantısı test ediliyor...{RESET}")
        
        # 3. Basit bir model bilgisi çekmeyi dene (Kredi harcamayan okuma işlemi)
        model = client.models.get("stability-ai/stable-diffusion")
        
        print(f"{GREEN}✅ BAŞARILI! Token geçerli ve çalışıyor!{RESET}")
        print(f"   📋 Erişilen Model: {model.owner}/{model.name}")
        print(f"   🏷️  Model Açıklaması: {model.description[:100]}..." if model.description else "")
        print()
        print(f"{GREEN}🎉 Token doğrulaması tamamlandı. Backend'i güvenle başlatabilirsiniz!{RESET}")
        
    except ReplicateError as e:
        error_msg = str(e).lower()
        if "401" in error_msg or "unauthorized" in error_msg or "unauthenticated" in error_msg:
            print(f"{RED}❌ KRİTİK HATA: Token Geçersiz (401 Unauthorized)!{RESET}")
            print(f"{YELLOW}👉 Lütfen replicate.com adresinden yeni bir token alıp .env dosyasına yapıştırın.{RESET}")
            print(f"{YELLOW}   Token alma adımları:{RESET}")
            print(f"   1. https://replicate.com/account/api-tokens adresine gidin")
            print(f"   2. 'Create token' butonuna tıklayın")
            print(f"   3. Yeni token'ı kopyalayıp .env dosyasındaki REPLICATE_API_TOKEN değerine yapıştırın")
        elif "403" in error_msg or "forbidden" in error_msg:
            print(f"{RED}❌ HATA: Token geçerli ama yetki yok (403 Forbidden)!{RESET}")
            print(f"{YELLOW}👉 Token'ınızın model erişim yetkisi olmayabilir.{RESET}")
        else:
            print(f"{RED}❌ REPLICATE API HATASI: {str(e)}{RESET}")
            
    except ImportError:
        print(f"{RED}❌ HATA: 'replicate' kütüphanesi yüklü değil!{RESET}")
        print(f"{YELLOW}👉 Lütfen şu komutu çalıştırın: pip install replicate{RESET}")
        
    except Exception as e:
        print(f"{RED}❌ BEKLENMEYEN HATA: {str(e)}{RESET}")
        print(f"{YELLOW}👉 Lütfen internet bağlantınızı kontrol edin ve tekrar deneyin.{RESET}")

if __name__ == "__main__":
    print(f"{BLUE}🚀 Replicate Token Doğrulama Scripti{RESET}")
    print(f"{BLUE}   Versiyon: 1.0{RESET}")
    print()
    test_token()
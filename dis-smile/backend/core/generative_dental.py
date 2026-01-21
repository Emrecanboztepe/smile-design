import os
import requests
import uuid
import time
import base64
import replicate
from dotenv import load_dotenv
from io import BytesIO
from PIL import Image

load_dotenv()
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env'))

class GenerativeDentalProcessor:
    def __init__(self):
        self.stability_key = os.getenv("STABILITY_API_KEY")
        self.replicate_token = os.getenv("REPLICATE_API_TOKEN")
        
        print("🚀 AI Motoru Başlatılıyor (PRODUCTION MODE)...")
        if self.stability_key: 
            print("✅ Stability AI: AKTİF")
        else: 
            print("❌ Stability AI: Key Yok!")
        
        if self.replicate_token: 
            print("✅ Replicate: AKTİF")
        else: 
            print("❌ Replicate: Token Yok!")
    
    def pil_to_base64(self, image):
        try:
            buffered = BytesIO()
            image.save(buffered, format="JPEG", quality=95)
            img_str = base64.b64encode(buffered.getvalue()).decode("utf-8")
            return f"data:image/jpeg;base64,{img_str}"
        except Exception as e:
            print(f"⚠️ Base64 Hatası: {e}")
            return None
    
    def image_to_base64_input(self, image_bytes):
        return f"data:image/jpeg;base64,{base64.b64encode(image_bytes).decode('utf-8')}"
    
    # --- MOTOR A: STABILITY AI (Search & Replace) ---
    def generate_with_stability(self, image_path):
        if not self.stability_key: 
            raise ValueError("Stability API Key eksik")
        
        print("🚀 Stability AI Gönderiliyor...")
        url = "https://api.stability.ai/v2beta/stable-image/edit/search-and-replace"
        headers = {
            "Authorization": f"Bearer {self.stability_key}",
            "Accept": "image/*"
        }
        
        with open(image_path, "rb") as img_file:
            files = {"image": img_file}
            data = {
                "search_prompt": "teeth",
                "prompt": "Perfect white porcelain veneers, straight aligned teeth, bright white hollywood smile, high resolution, realistic dental texture, professional photography.",
                "negative_prompt": "braces, gold teeth, cavities, yellow teeth, rotting teeth, distorted lips, gum covering teeth, blur, cartoon, painting, bad anatomy, extra teeth",
                "output_format": "jpeg",
                "grow_mask": 3
            }
            
            response = requests.post(url, headers=headers, files=files, data=data)
            
            if response.status_code == 200:
                print("✅ Stability AI Başarılı!")
                return Image.open(BytesIO(response.content))
            else:
                error_msg = response.text
                print(f"⚠️ Stability API Hatası: {error_msg}")
                raise Exception(f"Stability API Error: {error_msg}")
    
    # --- MOTOR B: REPLICATE (Nano-Banana) ---
    def generate_with_nanobanana(self, image_path):
        if not self.replicate_token: 
            raise ValueError("Replicate Token eksik")
        
        print("🍌 Replicate (Yedek) Devrede...")
        
        with open(image_path, "rb") as f: 
            img_bytes = f.read()
        
        output = replicate.run(
            "google/nano-banana",
            input={
                "image": self.image_to_base64_input(img_bytes),
                "prompt": "Make existing teeth look like white porcelain veneers. Dental photography.",
                "negative_prompt": "skin change, lip change, eye change, distorted face, cartoon, blur",
                "prompt_strength": 0.35,
                "output_format": "jpg"
            }
        )
        
        url = str(output[0] if isinstance(output, list) else output)
        return Image.open(BytesIO(requests.get(url).content))
    
    # --- ANA YÖNETİCİ ---
    def generate_new_smile_cloud(self, image_path, mask_path_dummy=None, shade="A1", style="natural", provider="stability"):
        print(f"🔄 GERÇEK İŞLEM BAŞLIYOR... Hedef: {provider}")
        
        processed_image = None
        used_engine = "Stability AI"
        
        # 1. Stability Dene
        try:
            processed_image = self.generate_with_stability(image_path)
        except Exception as e:
            print(f"⚠️ Stability Hata: {e}. Replicate'e geçiliyor...")
            
            # 2. Replicate Dene (Fallback)
            try:
                processed_image = self.generate_with_nanobanana(image_path)
                used_engine = "Replicate"
            except Exception as e2:
                print(f"❌ TÜM MOTORLAR BAŞARISIZ: {e2}")
                # BURADA ARTIK DEMO YOK, HATA DÖNÜYORUZ
                return {
                    "success": False, 
                    "message": f"AI İşlemi Başarısız: {str(e2)}"
                }
        
        # 3. Sonuç Hazırla
        if processed_image:
            try:
                # Uploads dizinini kontrol et
                uploads_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
                if not os.path.exists(uploads_dir):
                    os.makedirs(uploads_dir)
                
                # Dosya kaydet
                filename = f"processed_{uuid.uuid4().hex[:8]}.jpg"
                save_path = os.path.join(uploads_dir, filename)
                processed_image.save(save_path, quality=95)
                
                # Base64 oluştur
                base64_str = self.pil_to_base64(processed_image)
                
                print(f"✅ {used_engine} ile işlem tamamlandı: {filename}")
                
                return {
                    "success": True,
                    "output_path": save_path,
                    "method": f"{used_engine} - {shade} Tone",
                    "filename": filename,
                    "url": f"/uploads/{filename}",
                    "image_base64": base64_str
                }
                
            except Exception as save_error:
                print(f"❌ Kaydetme Hatası: {save_error}")
                return {
                    "success": False,
                    "message": f"Dosya kaydetme hatası: {str(save_error)}"
                }
        
        return {
            "success": False,
            "message": "Bilinmeyen hata oluştu"
        }
    
    # --- YARDIMCI FONKSİYONLAR ---
    def get_cloud_status(self):
        return {
            "stability_ai": "active" if self.stability_key else "inactive",
            "replicate": "active" if self.replicate_token else "inactive",
            "current_engine": "Production Mode - Real AI Processing"
        }
    
    def get_available_shades(self):
        return {
            "Natural": "Doğal Beyaz",
            "A1": "Açık Beyaz", 
            "OM1": "Hollywood Beyazı",
            "BL1": "Ekstra Beyaz"
        }
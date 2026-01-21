"""
Dental Analysis AI Module
Google Gemini-based dental health analysis and reporting
"""
import os
import logging
from typing import Optional, Dict, Any
from PIL import Image
import google.generativeai as genai
import base64
import io

logger = logging.getLogger(__name__)

class DentalAnalysisProcessor:
    """Google Gemini-based dental health analysis"""
    
    def __init__(self):
        """Initialize Gemini AI for dental analysis"""
        self.api_key = os.getenv("GEMINI_API_KEY")
        self.model = None
        self._initialize_gemini()
    
    def _initialize_gemini(self):
        """Initialize Gemini AI model"""
        try:
            if not self.api_key:
                logger.warning("GEMINI_API_KEY not found - Analysis service disabled")
                self.model = None
                return
            
            # Configure Gemini API
            genai.configure(api_key=self.api_key)
            
            # Initialize Gemini Pro Vision model for image analysis
            self.model = genai.GenerativeModel('gemini-1.5-flash')
            
            logger.info("✅ Gemini AI initialized for dental analysis")
            
        except Exception as e:
            logger.error(f"Failed to initialize Gemini AI: {e}")
            self.model = None
    
    def analyze_dental_health(self, image_path: str) -> Dict[str, Any]:
        """
        Analyze dental health from uploaded image using Gemini AI
        
        Args:
            image_path: Path to the dental image
            
        Returns:
            Dictionary containing analysis results
        """
        try:
            if not self.model:
                return {
                    "status": "disabled",
                    "message": "Analiz servisi devre dışı - Gemini API anahtarı bulunamadı",
                    "analysis": None
                }
            
            # Load and prepare image
            image = Image.open(image_path)
            
            # Dental analysis prompt in Turkish
            prompt = """
            Bu diş fotoğrafını analiz et ve aşağıdaki konularda kısa, profesyonel bir değerlendirme yap:

            1. GENEL DİŞ SAĞLIĞI: Dişlerin genel durumu nasıl?
            2. RENK ANALİZİ: Diş rengi ve lekelenme durumu
            3. DİŞ DİZİLİMİ: Çapraşıklık, aralık (diastema) var mı?
            4. DİŞ ETİ SAĞLIĞI: Diş etlerinin görünümü
            5. ÖNERİLER: Hangi tedavi seçenekleri uygun olabilir?

            Lütfen:
            - Kısa ve anlaşılır ol (maksimum 200 kelime)
            - Profesyonel ama dostane bir dil kullan
            - Kesin teşhis koyma, sadece genel gözlemler paylaş
            - Mutlaka bir diş hekimine başvurmasını öner
            """
            
            logger.info("🔍 Analyzing dental health with Gemini AI...")
            
            # Generate analysis
            response = self.model.generate_content([prompt, image])
            
            if response and response.text:
                analysis_text = response.text.strip()
                
                logger.info("✅ Dental analysis completed successfully")
                
                return {
                    "status": "success",
                    "message": "Analiz başarıyla tamamlandı",
                    "analysis": analysis_text,
                    "recommendations": self._extract_recommendations(analysis_text)
                }
            else:
                logger.error("No response from Gemini AI")
                return {
                    "status": "error",
                    "message": "Analiz sırasında hata oluştu",
                    "analysis": None
                }
                
        except Exception as e:
            logger.error(f"Dental analysis failed: {e}")
            return {
                "status": "error",
                "message": f"Analiz hatası: {str(e)}",
                "analysis": None
            }
    
    def _extract_recommendations(self, analysis_text: str) -> list:
        """Extract key recommendations from analysis text"""
        try:
            # Simple keyword-based recommendation extraction
            recommendations = []
            
            text_lower = analysis_text.lower()
            
            if "beyazlatma" in text_lower or "leke" in text_lower:
                recommendations.append("Diş beyazlatma tedavisi düşünülebilir")
            
            if "diastema" in text_lower or "aralık" in text_lower or "boşluk" in text_lower:
                recommendations.append("Ortodontik tedavi veya porselen veneer ile aralıklar kapatılabilir")
            
            if "çapraş" in text_lower or "düzensiz" in text_lower:
                recommendations.append("Ortodontik tedavi ile diş dizilimi düzeltilebilir")
            
            if "diş eti" in text_lower or "gingivit" in text_lower:
                recommendations.append("Diş eti sağlığı için profesyonel temizlik önerilir")
            
            if "veneer" in text_lower or "porselen" in text_lower:
                recommendations.append("Estetik iyileştirme için porselen veneer uygun olabilir")
            
            return recommendations if recommendations else ["Genel diş kontrolü önerilir"]
            
        except Exception as e:
            logger.error(f"Failed to extract recommendations: {e}")
            return ["Detaylı değerlendirme için diş hekimine başvurun"]
    
    def generate_treatment_suggestions(self, shade: str, style: str = None) -> Dict[str, Any]:
        """
        Generate treatment suggestions based on selected shade and style
        
        Args:
            shade: Selected dental shade
            style: Treatment style (implant, natural, etc.)
            
        Returns:
            Treatment suggestions and information
        """
        try:
            if not self.model:
                return {
                    "status": "disabled",
                    "suggestions": "Tedavi önerileri servisi devre dışı"
                }
            
            # Treatment suggestion prompt
            prompt = f"""
            Bir hasta diş estetiği için "{shade}" tonunu ve "{style}" stilini seçti.
            
            Bu seçime göre:
            1. Bu tedavinin faydaları neler?
            2. Hangi durumlar için uygun?
            3. Tedavi süreci nasıl işler?
            4. Dikkat edilmesi gerekenler neler?
            
            Kısa ve bilgilendirici bir açıklama yap (maksimum 150 kelime).
            """
            
            response = self.model.generate_content(prompt)
            
            if response and response.text:
                return {
                    "status": "success",
                    "suggestions": response.text.strip(),
                    "selected_shade": shade,
                    "selected_style": style
                }
            else:
                return {
                    "status": "error",
                    "suggestions": "Tedavi önerileri oluşturulamadı"
                }
                
        except Exception as e:
            logger.error(f"Treatment suggestion generation failed: {e}")
            return {
                "status": "error",
                "suggestions": f"Hata: {str(e)}"
            }
    
    def is_available(self) -> bool:
        """Check if Gemini analysis service is available"""
        return self.model is not None
    
    def get_service_status(self) -> Dict[str, Any]:
        """Get current service status"""
        return {
            "gemini_available": self.is_available(),
            "api_key_configured": bool(self.api_key),
            "service_name": "Google Gemini AI Dental Analysis"
        }
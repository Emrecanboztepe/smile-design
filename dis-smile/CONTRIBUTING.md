# 🤝 Katkıda Bulunma Rehberi

Dentalux projesine katkıda bulunmak istediğiniz için teşekkür ederiz! Bu rehber, projeye nasıl katkıda bulunabileceğinizi açıklar.

## 📋 İçindekiler

- [Davranış Kuralları](#davranış-kuralları)
- [Nasıl Katkıda Bulunurum?](#nasıl-katkıda-bulunurum)
- [Geliştirme Ortamı Kurulumu](#geliştirme-ortamı-kurulumu)
- [Kod Standartları](#kod-standartları)
- [Commit Mesajları](#commit-mesajları)
- [Pull Request Süreci](#pull-request-süreci)

---

## 📜 Davranış Kuralları

Bu proje ve topluluğu herkes için açık ve misafirperver bir ortam sağlamayı taahhüt eder. Lütfen:

- Saygılı ve yapıcı olun
- Farklı bakış açılarına açık olun
- Yapıcı eleştiri kabul edin
- Topluluk için en iyisine odaklanın

---

## 🚀 Nasıl Katkıda Bulunurum?

### Bug Raporlama

1. GitHub Issues'da benzer bir issue olup olmadığını kontrol edin
2. Yoksa, yeni bir issue açın
3. Aşağıdaki bilgileri ekleyin:
   - Bug'ın açık bir tanımı
   - Yeniden üretme adımları
   - Beklenen davranış
   - Gerçek davranış
   - Ekran görüntüleri (varsa)
   - Ortam bilgileri (OS, browser, versions)

### Özellik İsteği

1. GitHub Issues'da "Feature Request" etiketi ile yeni bir issue açın
2. Özelliği detaylı açıklayın
3. Kullanım senaryolarını belirtin
4. Varsa, mockup veya örnek ekleyin

### Kod Katkısı

1. Bir issue seçin veya oluşturun
2. Issue'yu kendinize atayın
3. Fork yapın ve branch oluşturun
4. Kodunuzu yazın
5. Test edin
6. Pull request açın

---

## 🔧 Geliştirme Ortamı Kurulumu

### Gereksinimler

- Python 3.8+
- Node.js 18+
- Git

### Kurulum

```bash
# Repository'yi fork edin ve klonlayın
git clone https://github.com/YOUR_USERNAME/dentalux.git
cd dentalux

# Backend kurulumu
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Frontend kurulumu
cd ../frontend
npm install

# .env dosyalarını oluşturun
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local
```

---

## 📝 Kod Standartları

### Python (Backend)

- **Style Guide**: PEP 8
- **Formatter**: Black
- **Linter**: Flake8
- **Type Hints**: Kullanın

```python
# İyi örnek
def process_image(image: np.ndarray, shade: str) -> dict:
    """
    Process image with teeth whitening.
    
    Args:
        image: Input image array
        shade: Whitening shade (A1, B1, Natural)
        
    Returns:
        dict: Processing results
    """
    # Implementation
    pass
```

### TypeScript (Frontend)

- **Style Guide**: Airbnb
- **Formatter**: Prettier
- **Linter**: ESLint

```typescript
// İyi örnek
interface ProcessImageParams {
  image: File;
  shade: 'A1' | 'B1' | 'Natural';
}

async function processImage(params: ProcessImageParams): Promise<ProcessResult> {
  // Implementation
}
```

### Genel Kurallar

- Anlamlı değişken isimleri kullanın
- Fonksiyonları küçük ve odaklı tutun
- Kod tekrarından kaçının (DRY)
- Yorumları güncel tutun
- Test yazın

---

## 💬 Commit Mesajları

### Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: Yeni özellik
- `fix`: Bug düzeltme
- `docs`: Dokümantasyon
- `style`: Kod formatı
- `refactor`: Kod yeniden yapılandırma
- `test`: Test ekleme/düzeltme
- `chore`: Bakım işleri

### Örnekler

```bash
feat(smile): add new whitening shade option

Add "Hollywood White" shade with 50% brightness increase.
Includes UI updates and backend processing logic.

Closes #123
```

```bash
fix(auth): resolve token expiration issue

Fixed bug where JWT tokens were expiring too early.
Updated token lifetime to 24 hours.

Fixes #456
```

---

## 🔄 Pull Request Süreci

### 1. Branch Oluşturma

```bash
git checkout -b feature/your-feature-name
# veya
git checkout -b fix/bug-description
```

### 2. Değişiklikleri Yapma

- Kod yazın
- Test ekleyin
- Dokümantasyonu güncelleyin

### 3. Test Etme

```bash
# Backend testleri
cd backend
pytest

# Frontend testleri
cd frontend
npm test
```

### 4. Commit ve Push

```bash
git add .
git commit -m "feat: your feature description"
git push origin feature/your-feature-name
```

### 5. Pull Request Açma

1. GitHub'da repository'nize gidin
2. "New Pull Request" butonuna tıklayın
3. Base branch: `main`, Compare branch: `your-branch`
4. PR template'i doldurun:

```markdown
## Açıklama
Bu PR'ın amacını açıklayın.

## Değişiklikler
- Değişiklik 1
- Değişiklik 2

## Test Edildi
- [ ] Backend testleri geçti
- [ ] Frontend testleri geçti
- [ ] Manuel test yapıldı

## Ekran Görüntüleri
(Varsa ekleyin)

## İlgili Issue
Closes #123
```

### 6. Code Review

- Maintainer'lar kodunuzu inceleyecek
- Gerekirse değişiklik isteyebilirler
- Tartışmalara katılın ve geri bildirimleri uygulayın

### 7. Merge

- Onaylandıktan sonra PR merge edilecek
- Branch'iniz silinebilir

---

## 🧪 Test Yazma

### Backend Test Örneği

```python
def test_process_image_success():
    """Test successful image processing."""
    # Arrange
    image = load_test_image()
    shade = "A1"
    
    # Act
    result = process_image(image, shade)
    
    # Assert
    assert result["success"] is True
    assert "processed_image" in result
```

### Frontend Test Örneği

```typescript
describe('UploadButton', () => {
  it('should upload image successfully', async () => {
    // Arrange
    const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
    
    // Act
    render(<UploadButton />);
    const input = screen.getByLabelText('Upload');
    await userEvent.upload(input, file);
    
    // Assert
    expect(screen.getByText('Upload successful')).toBeInTheDocument();
  });
});
```

---

## 📚 Ek Kaynaklar

- [Python Style Guide (PEP 8)](https://pep8.org/)
- [TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html)
- [Conventional Commits](https://www.conventionalcommits.org/)
- [GitHub Flow](https://guides.github.com/introduction/flow/)

---

## ❓ Sorular

Sorularınız için:
- GitHub Discussions kullanın
- Issue açın
- Maintainer'lara ulaşın

---

**Katkılarınız için teşekkür ederiz! 🎉**

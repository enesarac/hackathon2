# AI Router - Intelligent LLM Selection

AI Router, kullanıcı bütçesi ve kalite tercihlerine göre en uygun LLM modelini (Gemini, OpenAI GPT, xAI Grok) otomatik olarak seçen akıllı bir web uygulamasıdır.

## Özellikler

- **Akıllı Model Seçimi:** LangChain tabanlı router, kullanıcı gereksinimlerini analiz eder
- **Dinamik Fiyatlandırma:** Güncel model fiyatlarına göre maliyet tahmini
- **Bütçe Optimizasyonu:** Belirlenen bütçeye en uygun modeli önerir
- **Onay Mekanizması:** Çalıştırmadan önce kullanıcı onayı alır
- **Modern UI:** React + Tailwind CSS ile şık arayüz

## Desteklenen Modeller

| Sağlayıcı | Modeller |
|-----------|----------|
| OpenAI | GPT-4o, GPT-4-Turbo, GPT-3.5-Turbo |
| Google | Gemini Pro, Gemini Flash |
| xAI | Grok-2, Grok-Beta |

## Kurulum

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac
pip install -r requirements.txt
```

### Frontend

```bash
cd frontend
npm install
```

### Ortam Değişkenleri

`backend/.env.example` dosyasını `backend/.env` olarak kopyalayın ve API anahtarlarınızı girin:

```bash
cp backend/.env.example backend/.env
```

## Çalıştırma

### Backend (Terminal 1)

```bash
cd backend
uvicorn main:app --reload --port 8000
```

### Frontend (Terminal 2)

```bash
cd frontend
npm run dev
```

Uygulama `http://localhost:5173` adresinde açılacaktır.

## API Endpointleri

- `POST /estimate` - Model önerisi ve maliyet tahmini al
- `POST /execute` - Seçilen model ile sorguyu çalıştır
- `GET /models` - Mevcut modellerin listesi ve fiyatları

## Lisans

MIT

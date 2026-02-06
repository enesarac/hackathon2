import json
import os
import pandas as pd
from sklearn.linear_model import LinearRegression
import joblib # Modeli kaydetmek için standart kütüphane

# Script'in bulunduğu klasör (backend) - nereden çalıştırılırsa çalıştırılsın doğru yolu bulur
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

def train_and_save():
    # 1. Dosyaları Yükle - backend klasöründeki JSON'ları script dizinine göre aç
    l40s_path = os.path.join(SCRIPT_DIR, 'l40s_benchmark_2026-02-06_06-16-28.json')
    rtx_path = os.path.join(SCRIPT_DIR, 'rtx4090_benchmark_2026-02-06_04-47-39.json')
    try:
        with open(l40s_path, 'r', encoding='utf-8') as f:
            l40s_data = json.load(f)
        with open(rtx_path, 'r', encoding='utf-8') as f:
            rtx4090_data = json.load(f)
    except FileNotFoundError as e:
        print("Hata: JSON dosyaları bulunamadı. Dosya yollarını kontrol edin.")
        print(f"  Aranan: {l40s_path}")
        print(f"  Aranan: {rtx_path}")
        print(f"  Detay: {e}")
        return

    dataset = []

    # --- L40S Veri İşleme ---
    # Tekil Testler (Concurrency = 1)
    for test in l40s_data['detailed_benchmark_results']:
        dataset.append({
            'prompt_tokens': test['prompt_tokens'],
            'output_tokens': test['output_tokens'],
            'concurrency': 1,
            'gpu_model': 'L40S',
            'total_time_ms': test['total_time_ms']
        })
    
    # Concurrent Test (L40S dosyasında sadece özet var, onu çoğaltıyoruz)
    conc_l40s = l40s_data['concurrent_test']
    for _ in range(conc_l40s['num_parallel_requests']):
        dataset.append({
            'prompt_tokens': conc_l40s['prompt_tokens'],
            'output_tokens': conc_l40s['max_output_tokens'],
            'concurrency': conc_l40s['num_parallel_requests'], # Genelde 10
            'gpu_model': 'L40S',
            'total_time_ms': conc_l40s['avg_response_time_ms']
        })

    # --- RTX 4090 Veri İşleme ---
    # Tekil Testler
    for test in rtx4090_data['detailed_benchmark_results']:
        dataset.append({
            'prompt_tokens': test['prompt_tokens'],
            'output_tokens': test['output_tokens'],
            'concurrency': 1,
            'gpu_model': 'RTX4090',
            'total_time_ms': test['total_time_ms']
        })
        
    # Concurrent Testler (RTX dosyasında detaylar var)
    if 'detailed_concurrent_results' in rtx4090_data:
        for test in rtx4090_data['detailed_concurrent_results']:
            dataset.append({
                'prompt_tokens': test['prompt_tokens'],
                'output_tokens': test['output_tokens'],
                'concurrency': 10, # Rapordan bildiğimiz değer
                'gpu_model': 'RTX4090',
                'total_time_ms': test['total_time_ms']
            })

    # 2. DataFrame Oluşturma
    df = pd.DataFrame(dataset)

    # 3. Feature Engineering (GPU Modelini Sayısallaştırma)
    # One-Hot Encoding yapıyoruz: gpu_model_L40S ve gpu_model_RTX4090 sütunları oluşur
    df_encoded = pd.get_dummies(df, columns=['gpu_model'])

    # Girdiler (X) ve Hedef (y)
    # Modelin hangi sırayla feature beklediğini kaydetmek çok önemlidir!
    feature_cols = [col for col in df_encoded.columns if col != 'total_time_ms']
    X = df_encoded[feature_cols]
    y = df_encoded['total_time_ms']

    # 4. Modeli Eğitme
    model = LinearRegression()
    model.fit(X, y)

    # Başarı skorunu kontrol et (R-kare)
    print(f"Model Eğitildi. R² Skoru: {model.score(X, y):.4f}")

    # 5. Modeli ve Sütun Bilgisini Kaydetme
    # Sadece modeli değil, eğitimde kullanılan sütun isimlerini de kaydediyoruz.
    # Bu, web serviste veri sırasının karışmasını engeller.
    artifact = {
        'model': model,
        'features': feature_cols
    }
    
    model_path = os.path.join(SCRIPT_DIR, 'gpu_latency_model.pkl')
    joblib.dump(artifact, model_path)
    print(f"Model ve parametreler '{model_path}' olarak kaydedildi.")

if __name__ == "__main__":
    train_and_save()
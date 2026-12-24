# Detona · Performans ve regresyon raporu

**24 Aralık 2026 · 0.0.2 · `prototype` · 6.4.6.1–6.4.6.5.2.1**

## 6.4.6.5.2.1 · Nomad efektlerinin ilk çizim maliyeti

**Öncelik enerji çubuğunun ve rüzgâr okunun parlaması.** İki öğenin yalnızca `drop-shadow` kısmını kapatınca yürüyüşün sonunda görülen uzun kareler kayboldu. Şimşek simgesinin parlaması, sayaçlar, ok dönüşü ve parçacıklar bu deneyde çalışmaya devam etti. Test sırasında oyun kodu ve görsel dosyaları değiştirilmedi.

### Yöntem

[GPU testi](../tests/browser/qa/gpu.mjs) her denemeye yeni bir Chrome süreci ve geçici profille başlıyor. Windows, Chrome 159.0.8154.113, GTX 1660 SUPER, NVIDIA 32.0.16.1088, Graphite/Dawn D3D11. Tarayıcıda GPU rasterleştirme ve birleştirme açıktı. Bu çalışmada 1920×1080 masaüstü, Nomad Nightmare 40×40 ve 2,2× yakınlaştırma kullanıldı.

Ön tarama ve doğrulama boyunca 68 ayrı Chrome oturumunda 187 yürüyüş kaydedildi. Ana karşılaştırmada önce boş koridorda yüründü. Ardından y = 20 satırında x = 1'den 36'ya aynı yol efektlerle art arda yüründü. Kristaller 6, 28 ve 36'da, iki enerji kalan kamp 31'deydi. Başlangıç yönü North olarak animasyonsuz ayarlandı. Her birleşik yürüyüşte East yönü, 42 enerji, 3 kristal, boş kamp ve aynı varış noktası doğrulandı.

Her yürüyüş yaklaşık 2,45 saniye sürdü. FPS ve kare aralıkları `requestAnimationFrame` ile ölçüldü. Chrome izinde `CrGpuMain` ve `DawnPlatformImpl::RunWorkerTask` kayıtları incelendi. Bunlar tarayıcının GPU sürecinde ve yardımcı iş parçacıklarında geçen süreler. Ekran kartının salt işlem süresini veya kullanım yüzdesini ölçmüyorlar. Örtüşen süreler toplanmadı. Yeni tarayıcı açmak sürücü önbelleğinin sıfırlandığı anlamına gelmiyor.

Bu deneyde araçlar ve test sırası önceki 27 senaryolu performans turundan farklı. Önceki 44,05 FPS ölçümü tarihsel karşılaştırma için aşağıda duruyor. Aynı test içindeki kontrol koşusu, aşağıdaki değişikliklerin karşılaştırma noktasıdır.

### Aynı rotada gölgeleri tek tek kapatma

Her satır aynı ayarlarla açılan üç ayrı Chrome oturumunun medyanı. İlk FPS aralığı bu üç oturumun en düşük ve en yüksek değerlerini gösteriyor. Tablodaki gölge değişiklikleri yalnızca ölçüm için yapıldı.

| Deney | İlk FPS | İlk FPS aralığı | İlk geçişte ≥50 ms kare | İlk geçişte en uzun kare | İkinci FPS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tüm efektler | **37,93** | 37,11–37,93 | 7 | 200,2 ms | 55,88 |
| Çubuğun gölgesi kapalı | **44,05** | 44,04–44,45 | 4 | 216,9 ms | 59,95 |
| Çubuğun ve rüzgâr okunun gölgeleri kapalı | **48,94** | 48,53–50,17 | 2 | 216,8 ms | 59,95 |
| Ayrıca şimşek, kamp ve kristal gölgeleri kapalı | **50,57** | 49,76–54,24 | 2 | 216,7 ms | 59,95 |

Çubuk ve ok birlikte sınandığında ilk geçişte ortanca FPS yaklaşık %29 arttı. En uzun kare hâlâ 200 ms'nin üzerinde. Değişikliklerin etkileri örtüşebildiği için satırlar arasındaki farklar bağımsız maliyetler olarak toplanamaz. İlk iki tam efektli geçişin ardından üçüncü yürüyüşü de ölçtüğümüz iki oturumda 59,95 FPS gördük.

### Gecikme hangi anda oluştu?

- **Başlangıç** · Tam sahnede ilk kristal yaklaşık 203. ms'de alındı. 233. ms civarında başlayan kare 200–233 ms sürdü. İlk kristali `x = 6` konumundan `x = 13` konumuna taşıdığımızda da ilk uzun kare toplama efektinden önce oluştu. Dokuz efekt grubu kapalıyken 200 ms'lik bir bekleme kaldı. Bu nedenle tüm maliyeti kristal toplamaya bağlamadık.
- **Yolun ortası** · Tam sahnede 1.084–1.101 ms civarında başlayan kareler 167–200 ms sürdü. Bu sırada kamp görüş alanında, son dolum henüz başlamadı. Kamp simgesi ve üzerindeki animasyonlar kapalıyken iki denemede de bu aralıkta 33,4 ms'yi aşan kare görülmedi. Yalnızca kampın gölgesini kaldırmak yeterli olmadı. Kamp SVG'sinin çizimi ve simgenin hareketi ayrı ölçülmeli.
- **Varış** · Rüzgâr oku yaklaşık 1.505 ms'de dönüyor. Enerji çubuğunun parlaması 390 ms gecikmeli başlıyor. Tam sahnede yaklaşık 1.950, 2.150 ve 2.350 ms'de arka arkaya üç uzun kare görüldü. Çubuğun gölgesi kapalıyken yaklaşık 1.970 ms'de bir uzun kare kaldı. Okun gölgesi de kapalıyken üç denemede de son 950 ms'de 33,4 ms'yi aşan kare görülmedi.

Üç tam sahne kaydında en uzun GPU ana iş parçacığı görevinin medyanı 219,67 ms, en uzun Dawn görevininki 216,77 ms oldu. Uzun karelerle aynı zamana denk geldiler. Sayfada 50 ms ve üzerinde ana iş parçacığı görevi kaydedilmedi. İz, tek bir GPU komutunu veya shader derlemesini kesin neden olarak göstermiyor.

### İlk kamp başarımının etkisi

[Home Sweet Home](../src/services/NomadAchievementService.ts) ilk kamp dolumunda açılıyor. [Oyun motoru](../src/game/GameEngine.ts) yürüyüşün sonucunu başta hesaplıyor ve [bildirim](../src/ui/components/Toast.ts) ilk birkaç milisaniyede ekleniyor. Bu nedenle aynı yolu ikinci kez yürürken iki şey değişiyor. Tarayıcı efektleri önceden çizmiş oluyor ve yeni bir başarım bildirimi oluşmuyor.

| Üçer yeni oturumun medyanı | İlk FPS | İlk 800 ms içinde en uzun kare | Tüm yürüyüşte en uzun kare |
| --- | ---: | ---: | ---: |
| Yeni profil, tüm efektler | 37,93 | 200,1 ms | 200,2 ms |
| Başarım önceden kazanılmış, tüm efektler | 43,35 | 49,9 ms | 216,7 ms |
| Yeni profil, çubuk ve ok gölgeleri kapalı | 48,94 | 216,8 ms | 216,8 ms |
| Başarım önceden kazanılmış, çubuk ve ok gölgeleri kapalı | **54,65** | 49,9 ms | 166,8 ms |

Ek kontrollerde, yeni profilde bildirimin rozetini kaldırmak ilk gecikmeyi gidermedi. Bildirimi sadece görünmez yapmak da yeterli olmadı. Başarım yine kazanılırken bildirim katmanını yerleşimden çıkarmak (`display: none`) ilk 800 ms içindeki en uzun kareyi 50 ms'ye indirdi. Bu bulgu bildirim katmanının çizimine işaret ediyor. Hangi çizim işleminin pahalı olduğunu henüz ayırmadık.

**Sonraki deney önerisi** · Önce enerji çubuğu ve ok için aynı parlama görünümünü önceden hazırlanan katmanlarla karşılaştır. Sonra başarım bildiriminin girişini ve kamp simgesini ayrı incele. Yeni ve mevcut profil sonuçlarını ayrı tut. 58 FPS ve 50 ms altında en uzun kare hedefi, tüm efektler açıkken henüz karşılanmadı.

### Tek efekt taraması

Boş koridor yürüyüşü eklenmeden önce yapılan bu ön taramada her satır yeni bir tarayıcıda tek deneme. Bu rotada ilk kamp başarımı da tetikleniyor. Kontrol satırında dokuz efekt grubu kapalı. Diğer satırlarda bunlardan yalnızca biri açıldı. Tablodaki süreler yürüyüş sırasında görülen kare aralığını gösteriyor. Bu nedenle başlangıçtaki ortak duraklamayı her efektin maliyeti saymadık.

| Tek başına açılan grup | İlk FPS | En uzun kare | Başlangıçtan sonraki ≥100 ms kareler |
| --- | ---: | ---: | --- |
| Kontrol | 54,65 | 216,9 ms | Yok |
| Enerji çubuğu parlaması | 46,08 | 216,8 ms | 183,4 ve 183,5 ms |
| Şimşek simgesi | 54,65 | 233,5 ms | Yok |
| Kristal simgesi ve toplanma | 53,84 | 216,8 ms | Yok |
| Kamp simgesi ve ateş | 53,83 | 216,9 ms | Yok |
| Rüzgâr oku | 48,53 | 250,2 ms | 216,6 ms |
| Enerji parçacıkları | 54,24 | 216,8 ms | Yok |
| Halkalar, kıvılcımlar, kamp ışığı ve duman | 54,65 | 200,1 ms | Yok |
| Rüzgâr çizgileri ve atkı | 55,05 | 216,9 ms | Yok |
| Sayaçlar ve dolum | 54,65 | 200,3 ms | Yok |

Son sütun ilk 800 ms sonrasında başlayan kareleri kapsıyor. Tam sahnede yalnızca şimşeği kapatınca 37,67 FPS, yalnızca oku kapatınca 38,74 FPS, yalnızca kristal simgesi ve toplanma görüntüsünü kapatınca 39,56 FPS görüldü. Bütün parçacıkları, rüzgâr çizgilerini ve atkı tepkisini birlikte gizlemek 41,19 FPS verdi. Uzun kareler devam etti. Bu tekil örnekler öncelik belirlemeye yardımcı oluyor.

### Tekrar çalıştırma

`npm run test:qa -- gpu` dört temel gölge koşulunu üçer kez çalıştırır. Bu uzun test varsayılan taramadan ayrı tutuldu. `GPU_ISOLATE=1` tek efekt taramasını seçer. `GPU_CASES` virgülle ayrılmış koşul adları, `GPU_REPEATS` tekrar sayısı alır. Örneğin PowerShell'de aşağıdaki komutlar ayrı Chrome profilleriyle başarım etkisini ölçer.

```powershell
$env:GPU_CASES = 'full,earned,no-track-arrow,no-track-arrow-earned'
$env:GPU_REPEATS = '3'
npm.cmd run test:qa -- gpu
Remove-Item Env:GPU_CASES, Env:GPU_REPEATS
```

Kare aralıkları, GPU görevleri, çizim zamanı işaretleri ve tekrarlar `build/qa646/gpu.json` içine yazılır. Sonuçlar bu bilgisayarda başsız Chrome'a ait. Fiziksel telefon ve Tauri kare süreleri bu testte ölçülmedi.

## 6.4.6.5.2 · Nomad birleşik görsel efektleri

**Masaüstünde ilk kullanım 35,65 FPS'den 44,05 FPS'ye çıktı. İki tekrarda da 59,95 FPS ölçüldü.** İlk kullanımda 58 FPS'ye ulaşma ve her kareyi 50 ms'nin altında tutma hedefleri hâlâ açık. İkinci ve üçüncü geçişte en uzun kare 16,9 ms sürdü. Mobil emülasyonda ilk geçiş 59,54 FPS'ye ulaştı.

### Aynı rotada önce ve sonra

[Performans testinin](../tests/browser/qa/performance.mjs) 27 senaryosu değişiklikten hemen önce ve sonra aynı sırada çalıştırıldı. Windows, i5-11400F, 16 GiB, Chrome 159.0.8154.113. Masaüstü 1920×1080, dokunma emülasyonu 390×844. Nomad Nightmare'da 40×40 tahtada y = 20 satırında x = 1'den x = 36'ya 35 adım atıldı. Üç kristal toplandı, son iki enerjisi alınan kamp söndü, rüzgâr döndü ve enerji göstergesi güncellendi. Her örnek yaklaşık 2,45 saniye. İlk geçiş aynı tarayıcı oturumunda birleşik efektlerin ilk kez çalışmasıdır. Öncesinde normal yürüyüş vardır.

| Birleşik yürüyüş | FPS önce → sonra | Kare p95 (ms) | En uzun kare (ms) | 33,4 ms üstü kare | ≥50 ms ana iş parçacığı görevi |
| --- | ---: | ---: | ---: | ---: | ---: |
| Masaüstü 1 | 35,65 → **44,05** | 50,1 → 33,3 | 250,2 → **200,2** | 12 → 5 | 2 → 0 |
| Masaüstü 2 | 56,69 → **59,95** | 16,9 → 16,8 | 66,7 → **16,9** | 3 → 0 | 1 → 0 |
| Masaüstü 3 | 56,69 → **59,95** | 16,9 → 16,8 | 66,6 → **16,9** | 2 → 0 | 1 → 0 |
| Mobil 1 | 58,32 → **59,54** | 16,8 → 16,8 | 33,4 → 33,3 | 1 → 0 | 0 → 0 |
| Mobil 2 | 59,55 → **59,95** | 16,8 → 16,8 | 33,2 → 16,9 | 0 → 0 | 0 → 0 |
| Mobil 3 | 59,54 → **59,95** | 16,8 → 16,8 | 33,5 → 16,9 | 1 → 0 | 0 → 0 |

İlk masaüstü geçişinde FPS %23,6 arttı. Ana iş parçacığının meşgul olduğu süre %59,01'den %41,54'e indi. Tekrarlarda %59,03 ve %59,58'den %37,30 ve %37,67'ye indi. Girdi kilidinin etkin olduğu son kare her iki sürümde de yaklaşık 1.485 ms'de görüldü. Tek bir test turunda ilk kullanıma ait yalnızca bir örnek var. Önceki bölümdeki 38,34 FPS ayrı bir koşudan geliyor.

### Neler değişti?

1. [Parçacık havuzları](../src/effects/Burst.ts) tur boyunca aynı öğeleri kullanıyor. Kapasite dolduğunda aktif parçacıklar tamamlanıyor. Fazla öğeler bitişte bırakılıyor. İptal olayının geç gelmesi yeni animasyonu silemiyor.
2. [NomadFeedback](../src/effects/NomadFeedback.ts) enerji tutarlarını yerleştirip gösterge, hücre ve ekran ölçülerini animasyon başlamadan birlikte okuyor. Her durakta güncel kamera konumu kullanılıyor. [Bildirimlerin](../src/styles/main.css) boyutları CSS değişkenleriyle aktarılıyor. Chrome'da tahtaya tek öğe ekleyip yerleşimi okumak yaklaşık 14 ms'den 1 ms'ye indi. Önceki bildirim seçicileri yaklaşık 5.000 öğenin stilini tekrar hesaplatıyordu.
3. [NomadParticles](../src/effects/NomadParticles.ts) halkaların, kıvılcımların, kamp ışıklarının ve dumanın eğrilerini saklıyor. Enerji ve rüzgâr için konumdan bağımsız örnekler hazır. Her durakta güncel başlangıç, bitiş ve yön değerleri kullanılıyor.
4. İlk hücre açıldıktan sonra tarayıcının boş zamanında havuzlar ve eğriler hazırlanıyor. Oyuncu daha erken hareket ederse efekt hemen başlıyor. Menüye dönmek veya yeniden başlatmak bekleyen hazırlığı iptal ediyor.

Boş zaman hazırlığı altı turda 0,2–0,3 ms sürdü. Bu değer JavaScript süresidir. Hazırlıktan önce tetiklenen kristalde 13 kıvılcım ve 8 enerji parçacığı hemen göründü. Aynı anda yeniden başlatınca bekleyen görev iptal edildi. `requestIdleCallback` bulunmadığında zamanlayıcıyla hazırlık da doğrulandı.

**Kalan takılma.** Tarayıcı izinde ilk çizim sırasında GPU sürecinde ve Dawn görevlerinde uzun beklemeler görüldü. Ayrı tanı denemelerinde enerji göstergesinin ve simgelerin gölge filtrelerini devreden çıkarmak yürüyüş sonundaki bazı gecikmeleri kaldırdı. Daha erken takılmalar da var. Tüm maliyeti tek bir filtreye bağlayamıyoruz. Görünmez deneme çizimleri beklemeyi hazırlık anına taşıyabildiği için oyuna eklenmedi. Sonraki deneyde enerji çubuğu ve şimşek parlamasını ayrı ayrı ölçüp mevcut görünümle karşılaştırmak yararlı olur.

### Açılış, bellek ve diğer kontroller

Nomad Nightmare'da 20 açılışta ilk hücrenin işlem süresi medyanı 3,6 → 2,9 ms, sonraki kareye kadar geçen süre medyanı 43,5 → 38,2 ms ve p95 değeri 55,7 → 41,9 ms oldu. Yeniden başlatma medyanı 33,9 → 24,0 ms. Bu ölçüm oyun içindeki ilk hücreye ait. Uygulamanın diskten yüklenme süresini kapsamıyor.

[Efekt testinde](../tests/browser/qa/feedback.mjs) masaüstünde ve dokunma emülasyonunda ikinci gösterimde **83/83** geçici öğe tekrar kullanıldı. Beş kristal aynı anda 40 enerji parçacığı gönderdi. Bir sonraki kullanım için 16 tanesi saklandı. Normal bitiş, aynı karede iptal ve yeniden oynatma, hareket azaltma, ekran boyutu değişimi ve yeniden başlatma kontrolleri geçti.

Sabit kamera ile iki sürümde birleşik toplama, kamp kurma ve Chord karşılaştırıldı. Sırasıyla 90, 19 ve 10 animasyonun hedef sınıfları, satır içi stilleri, kare tanımları ve zamanlamaları eşleşti. 185. ms'de durdurulan üç 1920×1080 görüntüde en fazla 13 pikselde tek renk kademesi fark görüldü. Bu karşılaştırmada avatar ve saat gizlendi. Menü, Classic ve Nomad için altı ekran ölçüsünde bildirim genişlikleri ve konumları da eşleşti.

Ayrı bir karşılaştırmada orta boy tahtada 51 birleşik gösterim başlatılıp iptal edildi. Bellek temizliğinden sonra ilk ve son ölçümde eski sürüm 3,77 → 3,87 MiB, yeni sürüm 3,81 → 3,90 MiB JavaScript belleği kullandı. Yeni sürümde tarayıcının saydığı düğüm sayısı her iki ölçümde de 2.062, dinleyici sayısı 88'di. Havuzun sabit bir bellek maliyeti var. Bu kısa test uzun süreli bellek sızıntısını tek başına dışlamıyor.

[Stres testinde](../tests/browser/qa/stress.mjs) Classic ve Nomad 50'şer kez yeniden başlatıldı. Nomad'ın dört ölçümünde 6.173 düğüm ve 86 dinleyici vardı. Menüye dönünce değerler 1.004 ve 50'ye indi. İlk ve son Nomad ölçümünde JavaScript belleği 4,57 → 4,78 MiB oldu. Önceki stres testinin son ölçümü 4,60 MiB idi. Üç dakika beklerken bellek 5,02 → 5,05 MiB, düğümler 6.180 → 6.189 oldu. Dinleyici sayısı 86'da kaldı. On animasyon kesintisi ve 30 ekran boyutu değişikliği geçti.

| Diğer Nightmare senaryoları | FPS önce | FPS sonra |
| --- | ---: | ---: |
| Masaüstü yürüyüş, medyan | 59,54 | 59,95 |
| Yalnız rüzgâr, medyan | 58,73 | 59,95 |
| Yalnız kamp, medyan | 59,14 | 59,95 |
| Yalnız kristaller, medyan | 57,50 | 59,95 |
| Classic doğal açılış, 257 hücre | 49,13 | 56,62 |
| Nomad doğal açılış, 237 hücre | 54,12 | 54,11 |
| Classic yapay toplu açılış, 2.497 hücre | 2,31 | 3,16 |
| Nomad yapay toplu açılış, 1.597 hücre | 41,63 | 39,14 |

Kampın ilk ayrı ölçümünde en uzun kare 50,0 ms'den 83,3 ms'ye çıktı. Yapay Nomad açılışında en uzun kare 100,2 → 150,1 ms oldu. Bu iki sonuç izlenmeli. Toplu açılış animasyonuna müdahale edilmedi. Kısa ve uzun rota önizlemelerinin üçer koşuluk medyanı 59,95 FPS kaldı.

**Regresyon** · 194 birim testi, 4 rehber testi, 248 oyun yerleşimi, oynanış ve mekanik kontrolleri geçti. Mini harita Chrome dokunma emülasyonunda 25/25 denemede ilk dokunuşta açıldı. Windows Tauri release ve WebView2 159.0.4402.78 dokunma kontrolü geçti. Bu ölçümlerden fiziksel telefon veya Tauri FPS'i çıkarılamaz.

## 6.4.6.5.1 · İkinci optimizasyon ve mobil mini harita

**Nomad Nightmare'da imleci sürekli hareket ettirirken kısa ve uzun rotalar yaklaşık 60 FPS'ye ulaştı.** Eşit tahminlerde [enerji çubuğu](../src/ui/components/StaminaMeter.ts) ve [rota özeti](../src/ui/components/RouteSummary.ts) aynı değerleri tekrar yazmıyor. Hedef işareti ve mini harita her yeni hedefe göre güncelleniyor. Görsel tasarım, rota maliyetleri ve girdi sıklığı korundu. Kare başına tek güncellemeye geçilmedi.

### Rota sonuçları

İlk optimizasyonun uygulandığı sürüm ve ikinci optimizasyonun son hali aynı bilgisayarda Chrome 159.0.8154.113, 1920×1080 ve 40×40 tahta üzerinde karşılaştırıldı. [Her ölçümde](../tests/browser/qa/hover.mjs) üç tekrar yapıldı. Koşu başına 80 kısa ve 80 uzun hedef değişimi var. Tabloda üç koşunun ortanca değeri kullanıldı.

| Ölçüm | 2–9 adım, önce | Sonra | 30–37 adım, önce | Sonra |
| --- | ---: | ---: | ---: | ---: |
| Sürekli önizleme FPS | 48,94 | **59,95** | 50,49 | **59,95** |
| Kare aralığı medyanı | 16,7 ms | 16,7 ms | 16,7 ms | 16,7 ms |
| Kare aralığı p95 | 33,4 ms | **16,8 ms** | 33,4 ms | **16,8 ms** |
| Olay işleme medyanı | 0,3 ms | 0,4 ms | 0,4 ms | 0,4 ms |

İşlem süresi 2 ms hedefinin altında kaldı. Akıcılık, olay işlendikten sonraki tarayıcı işi azaldığı için arttı. Önceki oturumda ilk optimizasyonun ardından 52–54 FPS ölçülmüştü. Bu tablonun başlangıç değerleri değişiklikten hemen önce tekrarlanan testten geliyor.

**Ne yavaşlatıyordu?** Yalnızca aynı değerleri atlamak küçük bir kazanım sağladı. Chrome izinde metin veya çizgi düğümleri eklenip çıkarıldığında yaklaşık 5.000 öğenin stili yeniden hesaplanıyordu. Kontrollü denemede aynı düğümleri tekrar kullanmak, kare başına stil hesaplama süresini yaklaşık 14 ms'den 0,9 ms'ye düşürdü.

[Rota çizimi](../src/ui/board/RoutePreview.ts) önizleme açıkken hedef işaretini ve çizgileri yerinde güncelliyor. Rota kısaldığında fazlalıklar görünmez oluyor, tekrar uzadığında kullanılabiliyor. Önizleme kapandığında tüm çizgiler bırakılıyor. Eşit maliyetli iki hedef arasında 80 geçişte enerji göstergesi, dönüş izi bilgisi ve özette gözlenen DOM değişikliği 480'den sıfıra indi. 80 uzunluk değişiminde mevcut çizgiler ve özet metinleri yeniden oluşturulmadı.

### Hızlı sürükleme sonrasında ilk dokunuş

Hızlı sürüklemeyi izleyen ilk dokunuşta Chrome `pointerdown` ve `pointerup` gönderdiği halde `click` üretmiyordu. Oyun yürüyüşü tamamlamış ve girdi kilidini bırakmıştı. Haritaya dokunmadan önce fazladan 1,1 saniye beklemek sorunu çözmedi. Oyun içermeyen HTML sayfasında da düğme 5/5 ilk dokunuşu kaçırdı.

[NomadNavigation](../src/ui/board/NomadNavigation.ts) artık yalnızca tahta üzerinde rota sürükleme etkinken iptal edilebilir `touchmove` olayının tarayıcıdaki varsayılan hareketini engelliyor. Bu işlem Classic'in kullandığı yöntemle uyumlu. [Mini harita](../src/ui/board/Minimap.ts) yine tek bir `click` ile açılıyor. Yürüyüş kilidi korunuyor.

| [Chrome dokunma deneyi](../tests/browser/qa/touch.mjs) | Önce ilk dokunuş | Sonra ilk dokunuş |
| --- | ---: | ---: |
| Dokunarak yürüme | 5/5 | 5/5 |
| Yavaş sürükleme | 5/5 | 5/5 |
| Hızlı sürükleme | 0/5 | 5/5 |
| İptal ve hızlı sürükleme | 0/5 | 5/5 |
| Hızlı sürükleme ve ek bekleme | 0/5 | 5/5 |
| **Toplam** | **10/25** | **25/25** |

**Son kontroller** · 25 denemenin her birinde tek bir `click` geldi. 390×844 ve 844×390 ölçülerinde önizlemedeki enerji değeri, sürüklemeyi iptal etme, hareket sürerken haritanın kilitli kalması ve açılan haritayı kapatma kontrol edildi. [Windows Tauri release testi](../tests/browser/qa/tauri.mjs) iki Nightmare tahtasını ve WebView2 159.0.4402.78 dokunma emülasyonunda hızlı sürükleme sonrası ilk dokunuşla açıp kapatmayı geçti. Bağlı bir fiziksel telefon bulunamadı. Gerçek Android ve iOS cihazlarındaki davranış doğrulanmadı.

194 birim testi, 4 rehber testi ve 27 performans senaryosu geçti. Tam performans turu iki rota uzunluğunda da 59,95 FPS verdi. Bu değerler sürekli rota önizlemesine özgü. Üç efektli yürüyüş ilk çalışmada 38,34 FPS verdi ve ayrı bir inceleme konusu olarak kaldı.

Aşağıda önceki ölçümler karşılaştırma için korunuyor.

## 6.4.6.5.1 · İlk rota optimizasyonu

**İlk optimizasyonla önizlemenin işlem süresi yaklaşık %97 azaldı.** [Enerji göstergesi](../src/ui/components/StaminaMeter.ts) artık [dolum başladığında](../src/effects/NomadFeedback.ts) o animasyonu saklıyor. Geçerli bir rota gösterilirken dolum sürüyorsa yalnızca onu durduruyor. Bitince veya iptal edilince referansı bırakıyor. Yeni animasyon başlamışsa eskisinin iptali yenisini etkilemiyor.

### Aynı bilgisayarda önce ve sonra

Nomad Nightmare, 40×40 tahta, 1920×1080, Chrome 159.0.8154.113. [Kısa ve uzun rota testi](../tests/browser/qa/performance.mjs) değişiklikten hemen önce ve sonra aynı koridorda üçer kez çalıştırıldı. Her koşuda 80 kısa ve 80 uzun hedef değişimi ölçüldü. Tabloda üç koşunun ortanca sonuçları var. FPS her koşuda toplam kare sayısının geçen süreye bölünmesiyle hesaplandı.

| Ölçüm | 2–9 adım, önce | Sonra | 30–37 adım, önce | Sonra |
| --- | ---: | ---: | ---: | ---: |
| Olay işleme medyanı | 13,2 ms | **0,3 ms** | 13,4 ms | **0,4 ms** |
| Olay işleme p95 | 15,0 ms | 0,5 ms | 15,0 ms | 0,6 ms |
| Kare aralığı medyanı | 33,4 ms | 16,7 ms | 33,4 ms | 16,7 ms |
| Kare aralığı p95 | 33,6 ms | 33,4 ms | 33,5 ms | 33,4 ms |
| Sürekli önizleme FPS | 32,19 | **52,13** | 31,98 | **53,89** |

[Ayrı süre ölçümünde](../tests/browser/qa/hover.mjs) 80 karma hedef için dolum öğesine yapılan `getAnimations()` çağrısı 80'den sıfıra, ortanca toplam işlem süresi 13,3 ms'den 0,4 ms'ye düştü. Enerji ve konum değişmedi.

**2 ms işlem hedefi karşılandı.** Ortanca kare aralığı 16,7 ms'ye indi. Kare aralığının p95 değeri 33,4 ms olduğundan bazı kareler hâlâ iki ekran yenilemesi sürüyor. Sürekli 60 FPS hedefi açık kaldı. Aynı değerleri yazmayı engelleme ve kare başına tek önizleme önerileri uygulanmadı.

**Tam performans turu** da 27 senaryoyu hatasız tamamladı. İlk tarama ile aynı koşullarda, kısa ve uzun rota işlem süreleri p95'te sırasıyla 16,5 → 0,5 ms ve 14,7 → 0,6 ms oldu. İki rotada da kare aralığı p95 değeri 50,0 → 33,4 ms oldu. Bu tek koşunun başlangıç değerleri yukarıdaki üç tekrardan bağımsızdır.

**Regresyon kontrolü** · 194 birim ve 4 rehber testi geçti. [Yeni oynanış testi](../tests/browser/qa/gameplay.mjs) art arda başlayan dolumları, önizleme sırasında yalnızca aktif dolumun durmasını, enerji tahminini ve biten animasyonun bırakılmasını doğruladı. Oynanış grubunda toplam beş senaryonun dördü geçti ve mobil mini harita senaryosu iki kez zaman aşımına uğradı. [Dokunma deneyi](../tests/browser/qa/touch.mjs) önceki sonucu tekrarladı. Her iki sürümde de hızlı sürükleme sonrasında 15 ilk dokunuş kaçtı. Oyun kodu bulunmayan kontrol sayfasında da 5/5 ilk dokunuş kaçtı. Fiziksel cihaz ve Tauri bu değişiklikten sonra sınanmadı.

Rota ölçümünü tekrarlamak için `npm run test:qa -- hover` çalıştırılabilir. Ölçümler `build/qa646/hover.json` içine yazılır. Test, önizleme sırasında dolum öğesinin `getAnimations()` metodu çağrılırsa hata verir.

## 6.4.6.1–4 · Optimizasyon öncesi sonuçlar

Oynanış ve yerleşim kontrolleri geçti. **Normal yürüyüş 59,5 FPS** seviyesindeydi. Özellikle rota önizlemesinde, birkaç efekt birleştiğinde ve tek seferde çok hücre açıldığında akıcılık düştü. Aşağıdaki bölümler ilk taramayı ve o sıradaki önerileri kaydediyor.

| Öncelik | Bulgu | Önerilen doğrulama |
| --- | --- | --- |
| 1 | Nomad Nightmare'da imleç sürekli hareket ederken kare aralığı p95 50 ms. | Enerji önizlemesinin tarayıcıya yaptırdığı işi incele. Kısa ve uzun rota ölçümlerini birlikte tekrarla. |
| 2 | 35 adımda üç kristal, kamp ve rüzgâr birleştiğinde masaüstünde ilk koşu 39,2 FPS. En uzun kare 216,8 ms. | İlk kullanımı ve sonraki kullanımları ayrı kaydet. Enerji aktarımı, rüzgâr ve hücre efektlerini aynı rotada karşılaştır. |
| 3 | Normal üretimde büyük açılışlar Classic'te 48,3, Nomad'da 51,6 FPS. | Aynı tohumlarla toplu açılma animasyonlarını karşılaştır. Yapay sınırı ayrıca izle. |
| Cihaz kontrolü | Chrome dokunma emülasyonunda hızlı sürükleme sonrası mini harita ikinci dokunuşta açıldı. | Gerçek telefonda aynı hareketi dene. İlk dokunuşta gelen olayları karşılaştır. |

İki modda toplam 100 yeniden başlatmada oyun ekranına bağlı öğelerin veya olay dinleyicilerinin turlar boyunca biriktiğine dair bulgu yok. Nomad beklerken Classic'e göre daha çok işlemci kullanıyor. Bu durum ve 50 ms hedefine yakın Nightmare ilk açılışı izlemeye değer.

## 6.4.6.1 · Performans

Ölçümler Windows 10.0.26300, Intel Core i5-11400F, 16 GiB RAM ve Chrome 159.0.8154.113 ile alındı. Masaüstü 1920×1080, dokunmatik görünüm 390×844. [Test derlemesi](../tests/browser/qa/run.mjs) Vite üretim optimizasyonlarını ve yalnızca yerel test çıktısına eklenen bir tur referansını kullanıyor. Normal `dist/` ve Tauri paketine test referansı eklenmedi.

Hedefler 60 FPS civarı akıcılık (kare başına yaklaşık 16,7 ms), ilk yanıtta 50 ms'nin ve rota önizlemesinde 16 ms'nin altı. **p95**, örneklerin %95'inin aşmadığı değerdir. Elimizdeki veriler bu bilgisayardaki sürümü karşılaştırmak için bir başlangıç ölçümü sağlar. Önceki sürüm aynı koşullarda ölçülmedi.

### İlk hücre ve yeniden başlatma

[Her birleşimde](../tests/browser/qa/performance.mjs) bir ısınma turundan sonra farklı tohumlarla 20 merkez açılışı yapıldı. İlk iki süre hücrenin `pointerdown` olayını işleyip oyun durumunu ve DOM'u güncelleyen kodu ölçüyor. Sonraki kare süresi bu işi de içeriyor. Yeniden başlatma sütununda yeni tahtayı oluşturan kodun süresi var. Tüm süreler ms cinsinden.

| Mod | Zorluk | Girdi medyanı | Girdi p95 | Sonraki kare p95 | Yeniden başlatma p95 | En çok açılan hücre |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Classic | Easy | 1,3 | 1,8 | 17,1 | 2,4 | 64 |
| Classic | Normal | 1,3 | 2,5 | 17,6 | 3,3 | 139 |
| Classic | Hard | 1,0 | 2,3 | 17,2 | 4,3 | 109 |
| Classic | Nightmare | 1,4 | 2,2 | 33,7 | 11,8 | 127 |
| Nomad | Easy | 1,7 | 2,3 | 18,4 | 8,2 | 66 |
| Nomad | Normal | 2,1 | 4,7 | 27,4 | 17,3 | 141 |
| Nomad | Hard | 2,5 | 3,7 | 37,0 | 25,8 | 131 |
| Nomad | Nightmare | 3,2 | 4,2 | **47,5** | 36,3 | 138 |

Tüm gruplarda sonraki kare p95 değeri 50 ms altında kaldı. Nomad Nightmare'da pay dar. Sentetik girdiden sonraki `requestAnimationFrame` çağrısına kadar geçen süre yalnızca bir göstergedir. Fiziksel dokunuşun ekranda görünmesine kadar geçen son aşamayı ölçmüyor.

### Nightmare hareket ve efektler

Nomad'da 40×40 tahtada aynı 35 adımlık koridor kullanıldı. Her yürüyüş yaklaşık 1,5 saniye sürdü. Kalan efektleri de ölçmek için örnekleme 2,45 saniye devam etti. Kamp senaryosunda son iki enerji alındı. Kristaller 6, 28 ve 36. sütunlara (sıfır tabanlı) yerleştirildi. Rüzgâr hamle sonunda değişti. Bekleme 3, teleport ölçümü 1,6 saniye sürdü.

| Senaryo | Tekrar | FPS | Kare p95 (ms) | En uzun kare (ms) | Ana iş parçacığı (%) | CPU | ≥50 ms görev |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Classic bekleme | 1 | 60,0 | 16,8 | 16,9 | 2,5 | 0,06 | 0 |
| Nomad bekleme | 1 | 60,0 | 16,8 | 16,9 | 12,4 | 0,25 | 0 |
| Yürüyüş | 3 | 59,5 | 16,8 | 33,5 | 41,1 | 0,91 | 0 |
| + Rüzgâr | 3 | 58,7 | 16,8 | 83,4 | 53,8 | 1,09 | 3 |
| + Kamp | 3 | 57,9 | 16,8 | 66,6 | 46,7 | 0,95 | 1 |
| + Üç kristal | 3 | 56,7 | 33,3 | 50,0 | 59,4 | 1,10 | 3 |
| + Üç etki birlikte | 3 | 52,2 | 33,4 | 216,8 | 58,9 | 1,21 | 3 |
| Teleport | 1 | 60,0 | 16,8 | 16,9 | 15,9 | 0,38 | 0 |
| Dokunmatik, yürüyüş | 1 | 60,0 | 16,8 | 16,9 | 58,0 | 0,97 | 0 |
| Dokunmatik, üç etki birlikte | 3 | 59,1 | 16,8 | 100,1 | 54,0 | 1,05 | 0 |
| Dokunmatik, teleport | 1 | 60,0 | 16,8 | 16,9 | 18,3 | 0,38 | 0 |

Tekrarlı satırlarda FPS, kare p95, işlemci ve ana iş parçacığı için koşuların medyanı verildi. En uzun kare tüm koşuların en yükseği, uzun görevler ise toplam sayıdır.

**En belirgin düşüş masaüstündeki birleşik efektlerde.** Üç koşu sırasıyla 39,17, 56,29 ve 52,20 FPS verdi. İlk koşuda en uzun kare 216,8 ms sürdü. Ön taramada da bu sahne 38,77 FPS ve 200,2 ms en uzun kareyle benzer davrandı. Tek tek denenen efektlerde düşüş daha sınırlı. İlk kullanım maliyeti ve aynı anda ekrana çizilen öğelerin maliyeti ayrı ayrı incelenmeli. Bu deney tek bir efekti kök neden olarak belirlemiyor.

[Ölçüm aracı](../tests/browser/qa/metrics.mjs) zaman damgalarından kare aralıklarını ve Chrome süreçlerinin işlemci zamanını alır. FPS, tarayıcının pencere göstermeden çalıştığı sıradaki kare çağrılarının hızıdır. Ana iş parçacığı yüzdesi duvar saati süresinin ne kadarının görevler ile geçtiğini gösterir. CPU sütunu ölçüm başında ve sonunda var olan Chrome süreçlerinin toplam yükünü mantıksal çekirdek eşdeğeriyle verir. Örneğin 1,0 tek bir çekirdeğin tam yükü kadardır.

### Rota, mini harita ve sis

İmleci her karede farklı bir hedefe götüren iki denemede 80'er geçiş ölçüldü. Ölçüm her hücrenin gerçek `pointerover` dinleyicisini çalıştırıyor. Rotalar sentetik bir koridor üzerinde. Uzun rota hedefleri mevcut zoom düzeyinde ekranın dışında kalabilir.

| Adım | Olay medyanı | Olay p95 | En yüksek | Kare medyanı | Kare p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2–9 | 13,4 ms | **16,5 ms** | 18,9 ms | 33,4 ms | 50,0 ms |
| 30–37 | 13,2 ms | 14,7 ms | 17,5 ms | 33,4 ms | 50,0 ms |

Kısa rotada p95, 16 ms hedefini 0,5 ms geçti. İki durumda da imleç sürekli hareket ederken kare aralığı uzadı. Enerji ve konum değişmedi. Ayrı ölçülen rota hesabı p95 0,1 ms, mini harita çizimi 0,2 ms ve sis güncellemesi 0,1 ms sürdü.

[Ek ölçümde](../tests/browser/qa/hover.mjs) kısa ve uzun hedefleri sırayla kullanan 80 geçiş izlendi. Toplam işlem medyanı 13,8 ms iken [StaminaMeter.preview](../src/ui/components/StaminaMeter.ts) içindeki `fill.getAnimations()` çağrısında **13,4 ms** geçti. Bu çağrı p95'te 15,6 ms, en yavaş örnekte 29,7 ms sürdü. Rota çiziminin p95'i 0,3 ms idi. İç içe ölçülen süreler toplanmamalı. Tarayıcı, çağrı sırasında daha önce değişen stilleri de hesaplayabilir. Bu nedenle ilk incelenecek yer rota çiziminin ardından enerji çubuğundaki aktif animasyonların sorgulanması.

### Büyük açılışlar

Her modda Nightmare ayarlarıyla 1–1.000 arasındaki tohumlar merkezden açıldı. En çok hücre açan tahta seçilip bir kez ekranda ölçüldü. İkinci deneyde tek mayın, bir işaretli güvenli hücre ve açık merkez bırakılarak geri kalan alan tek hamlede açıldı. Bu son durum normal tahta üretiminde oluşmayan bir üst sınırdır.

| Nightmare | Yeni hücre | İşleme (ms) | FPS | Kare p95 (ms) | En uzun kare (ms) | ≥50 ms görev |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Classic, tohum 556 | 257 | 4,1 | 48,30 | 50,0 | 66,7 | 0 |
| Nomad, tohum 989 | 237 | 5,8 | 51,62 | 33,4 | 33,5 | 0 |
| Classic, yapay sınır | 2.497 | 36,7 | 2,46 | 1.200,9 | 1.200,9 | 5 |
| Nomad, yapay sınır | 1.597 | 23,6 | 39,13 | 66,9 | 133,5 | 7 |

Classic'in yapay sınırında hücreler oyun mantığında açılmıştı. İlk 1,2 saniyelik eşiği geçen karede hâlâ 2.496 görsel kapak vardı. Son kapak yaklaşık 2,04 saniyede temizlendi. Bu dar aralıkta sadece beş kare örneği var. Diğer üç senaryoda ilk kontrol sırasında kapak kalmadı. [Hücre başına animasyonların](../src/ui/board/CellReveal.ts) maliyetini önce gerçek 257 ve 237 hücrelik örneklerle karşılaştırmak daha yararlı.

## 6.4.6.2 · Oynanış ve regresyon

| Kontrol | Kapsam | Sonuç |
| --- | --- | --- |
| [Vitest](../tests/) | 21 dosyada oyun kuralları, sayaçlar, profil, başarımlar, görünüm ve animasyon hesapları | 194/194 geçti |
| [How to Play](../tests/browser/guide.mjs) | 2 masaüstü ve 7 dokunmatik ölçüde 128'er rehber adımı, kısayollar, döndürme, yeniden oynatma, rehberden oyuna geçiş | 4/4 geçti, 1.152 adım |
| [Nomad denge](../tests/nomad-balance.test.ts) | 40.000 tahta, 4.000 uzun rota, 800 oyun simülasyonu | 12/12 geçti |
| [Oynanış](../tests/browser/qa/gameplay.mjs) | Classic, Classic Nightmare kamera, Nomad ve dokunmatik hareketler | 4/4 geçti |
| [Özel hücreler](../tests/browser/qa/mechanics.mjs) | İki mod × dört zorluk | 8/8 geçti |

- **Classic** · Bayrak, orta tuşla Insight, tamamlanmış Chord'a ikinci basışta hamle sayacı, mayın, kazanma, yeniden başlatma, tekerlekle zoom, Space ile kaydırma ve 0 ile sıfırlama kontrol edildi. Hareketli mayın, sabit işaret ve Distortion süre kuralları birim testlerinde de var.
- **Nomad** · Rota önizlemesi, yürüyüş, numaralı hedefte küçülme, geri izleme, kristal, kamp kurma ve dolum, rüzgâr, Chord iadesi, T ile teleport, M ile harita, tünelden gidiş ve dönüş, son enerjiyi harcamayı iptal ve onay, kaybetme ve kazanma kontrol edildi. View Board'dan özete dönüşte değerler korundu.
- **Giriş yöntemleri** · Fare ve klavyeye ek olarak dokunarak açma, basılı tutarak bayrak, iki parmakla zoom, Fit, sürüklerken iptal, bırakınca yürüme ve harita açma denendi. Hızlı sürüklemenin hemen sonrası ayrıca ölçüldü.
- **Özel hücreler** · Sekiz birleşimde kalkan toplama ve tüketme, mıknatısın mayını işaretlemesi, kazanma, kaybetme ve saatin durması doğrulandı. Classic’te Distortion ve zaman aşımı, Nomad’da Fuzzy, Mutation önceliği ve beş farklı simgenin yanındaki sayıların yazı tipi, kalınlığı, gölgesi, rengi ve boyutu kontrol edildi.
- **Kapsam sınırı** · Normal oynanış senaryoları ağırlıklı olarak Normal zorlukta çalıştı. Sekiz mod ve zorluk birleşiminde gerçek ilk açılıştan sonra belirli sonuçları üretmek için test hücreleri hazırlandı. Testler her zorlukta baştan sona insan oyunu simüle etmiyor.

### Nomad denge kontrolü

| Zorluk | Tahta üretimi p95 | Uzun rota p95 | Chord kapalı | Chord açık |
| --- | ---: | ---: | ---: | ---: |
| Easy | 0,051 ms | 0,051 ms | 100/100 | 100/100 |
| Normal | 0,120 ms | 0,151 ms | 100/100 | 100/100 |
| Hard | 0,215 ms | 0,302 ms | 100/100 | 100/100 |
| Nightmare | 0,651 ms | 0,960 ms | 33/100 | 100/100 |

Her zorlukta 10.000 tohumun tamamı bağlantı, güvenli açılış, eşya ve tünel yerleşimi kontrollerini geçti. Her onuncu tahtada güvenli alanlar açılarak uzun rota hesaplandı. Bu süreler yalnızca oyun motorunu ölçüyor. [Bot](../tests/balance/expedition.ts) mayınları biliyor. Nightmare farkı [önceki denge ölçümüyle](nomad-balance.md) tutarlı ve doğrudan oyuncu kazanma oranına çevrilemez.

## 6.4.6.3 · Stres ve bellek

[Stres testi](../tests/browser/qa/stress.mjs) her modun Nightmare tahtasını dört tur ısıttı. Her yeniden başlatmada aynı tohumla merkez açıldı. Eski turun iptal sinyali, yeni turun temiz sayacı, tek tahta bulunması ve yeniden başlama kontrol edildi. Her örnekten önce 1,2 saniye beklendi ve Chrome'un çöp toplayıcısı çalıştırıldı.

| Mod | Başlangıç → 10 → 25 → 50. tur, JS MiB | DOM düğümü, ilk → son | Olay dinleyicisi, ilk → son | Windows çalışma kümesi, ilk → son |
| --- | --- | --- | --- | --- |
| Classic | 3,81 → 3,91 → 3,93 → 3,93 | 6.052 → 5.907 | 69 → 69 | 324,80 → 357,52 MiB |
| Nomad | 4,41 → 4,56 → 4,58 → 4,60 | 6.076 → 6.076 | 84 → 84 | 348,75 → 369,94 MiB |

- Menüye dönünce iki modda da 50 dinleyici kaldı. JS belleği Classic'te 3,61, Nomad'da 4,21 MiB'ye düştü. Windows ölçümü Chrome'un üç görüntüleme sürecinin toplamıdır. Paylaşılan sayfalar ve önbellekler dahildir. Çalışma kümesi tur boyunca yükseldi ve menüde 329,44 / 348,46 MiB'ye geriledi.
- **10 mod geçişi** sırasında yürüyüş, teleport veya Insight sürerken 50'şer ek girdi gönderildi. Beşinde yeniden başlatıldı, beşinde menüye çıkıldı. Eski tur iptal edildi. Kontrollerde açık kalmış diyalog, takılı girdi veya artık tahta görülmedi.
- **Yürüyüş sırasında** 100 ek girdi, 30 ekran boyutu değişikliği ve 240 tekerlek olayı gönderildi. Karakter (1, 20) noktasından (35, 20) noktasına ulaştı. 60 enerjiden 26 kaldı, bayrak eklenmedi ve avatar görünür kaldı.
- **180 saniye bekleme** boyunca Nomad Nightmare'da 6.083 düğüm ve 84 dinleyici sabit kaldı. Temizlik sonrası JS belleği 4,82 → 4,90 → 4,90 → 4,86 MiB, çalışma kümesi 380,02 → 372,46 MiB oldu. Dakikalık ortalamalarda ana iş parçacığının meşgul olduğu süre %11,2–11,9, Chrome'un işlemci kullanımı 0,22–0,24 mantıksal çekirdek eşdeğeriydi. Tur ve enerji durumu değişmedi, oyun saati etkin kaldı.

Bu sürede her turla büyüyen bir DOM veya dinleyici birikimi görülmedi. Çalışma kümesindeki artışı ve beklemedeki işlemci yükünü daha uzun bir ölçümde izlemek anlamlı. Üç dakikalık pencere saatler süren bir oturumdaki tüm sızıntıları dışlayamaz.

### Hızlı sürüklemeden sonra mini harita

[Dokunma deneyi](../tests/browser/qa/touch.mjs) Nomad Normal'de aynı üç adımlık yürüyüşten sonra mini haritaya dokundu. Her denemede 25 enerjiden 22 kaldığı ve yürüyüş kilidinin kalktığı doğrulandı.

| Hareket | İlk dokunuşta açıldı | Tekrarla açıldı |
| --- | ---: | ---: |
| Dokunarak yürüme | 5/5 | Gerekmedi |
| Altı ara adımlı yavaş sürükleme | 5/5 | Gerekmedi |
| Tek hareketli hızlı sürükleme | 0/5 | 5/5 |
| İptalden sonra hızlı sürükleme | 0/5 | 5/5 |
| Hızlı sürükleme ve ek 1,1 sn bekleme | 0/5 | 5/5 |

15 kaçırılan dokunuşun tamamında `pointerdown` ve `pointerup` geldi. [Mini haritanın](../src/ui/board/Minimap.ts) dinlediği `click` oluşmadı. Oyun kodu içermeyen düz HTML sayfasında aynı hızlı hareket ardından **5/5 denemede** düğme ilk dokunuşu kaçırdı, ikincisinde çalıştı. Bulguyu Chrome emülasyonu için uyarı olarak kaydettik. Gerçek telefonda doğrulamadan girdi davranışını değiştirmek erken olur.

## 6.4.6.4 · Ekran ve platform uyumluluğu

[Oyun ekranı taraması](../tests/browser/qa/layouts.mjs) iki modu ve dört zorluğu 31 ölçüde kontrol etti. **248/248 görünüm geçti.** Her birleşimde ilk hücre açıldıktan sonra tahta oranı, beklenen yerleşim, ekran dışına taşma, görünür kontrollerin çakışması, düğme merkezlerine erişim, avatarın tahtayla kesişimi ve görsel yükleme hataları denetlendi.

| Sınıf | CSS pikseli cinsinden ölçüler | Geçen |
| --- | --- | ---: |
| Masaüstü | 1280×720, 1366×768, 1920×1080, 1920×1200, 1600×1200, 2560×1440, 3840×2160, 2560×1080, 3440×1440, 3840×1080 | 80/80 |
| Dikey dokunmatik | 320×568, 360×780, 375×667, 390×844, 393×852, 412×915, 430×932, 744×1133, 820×1180, 1024×1366 | 80/80 |
| Yatay dokunmatik | Dikey ölçülerin tamamının yatay karşılığı ve 640×280 | 88/88 |

İlk taramada 80 masaüstü görünümünde logonun şeffaf kenarı ekran dışına uzanıyordu. Görünen piksellerin sınırlarını ölçerek taramayı tekrarladık. Taşma kalmadı. Bu kontrolde hareket azaltma açık, zaman ölçümlerinde kapalıydı. Seçili görüntüler gözle incelendi. Geometri testi tüm metinleri veya bütün animasyon karelerini piksel düzeyinde karşılaştırmıyor.

**Windows Tauri** · [Ayrı profilli test](../tests/browser/qa/tauri.mjs) release derlemesini gizli pencerede WebView2 ile açtı. Classic Nightmare'da 2.500, Nomad Nightmare'da 1.600 hücre doğrulandı. İlk açılış, yeniden başlatma, menüden diğer moda geçiş ve kamp kurunca enerjinin 60'tan 57'ye düşmesi kontrol edildi. WebView2 159.0.4402.78 üzerinde 2560×1440 ölçüsünde sayfa hatası görülmedi.

**Sınırlar** · Telefon ve tabletlerde Chrome dokunma emülasyonu kullanıldı. Fiziksel Android, iOS ve iPadOS cihazları, Safari, farklı cihaz piksel oranları ve ekran çentikleri doğrulanmadı. Tauri'de DOM olaylarıyla çalışıldı. Yerel pencere FPS'i, fiziksel dokunuş, ses kalitesi ve NSIS kurulum süreci bu ölçümlerin dışında kaldı.

## Tekrar çalıştırma

Node, projenin bağımlılıkları ve yerel Chrome kurulu olmalı. Windows uygulaması ayrıca Rust, Tauri ve WebView2 gerektirir.

```sh
npm test
npm run test:guide
npm run balance:nomad
npm run test:qa
npm run test:qa:tauri
```

[Tarayıcı testleri](../tests/browser/qa/run.mjs) sırayla çalışır. Sadece bir bölüm için örneğin `npm run test:qa -- performance` kullanılabilir. Bölümler `layouts`, `gameplay`, `mechanics`, `feedback`, `touch`, `performance`, `hover` ve `stress`. Yerel çıktılar Git dışında kalan `build/qa646/` altında bölüm başına JSON ve seçili PNG dosyalarıdır. Tauri testinin ayrı derlemesi `tauri/target/qa646/` altındadır. Ölçümleri karşılaştırırken aynı bilgisayarı, tarayıcıyı ve pencere boyutunu kullanıp yük oluşturan diğer testleri bitirmek gerekir.

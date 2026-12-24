# Nomad denge ölçümleri

`npm run balance:nomad` dört zorlukta aynı başlangıç tohumlarıyla ölçümleri tekrarlar. `npm test` günlük kontroller için daha küçük bir örnekle çalışır. Simülasyon kodu yalnızca testlerde bulunur.

## Tahta üretimi

Her zorlukta 10.000 farklı tahta üretildi. 40.000 tahtanın tamamında ilk hücre ve komşuları güvenliydi. Güvenli hücreler sekiz yönde yürüyerek birbirine bağlıydı. Mayın, tünel ucu, kristal, kalkan ve mıknatıs sayıları ayarlarla eşleşti ve bu öğeler aynı hücrede çakışmadı.

| Zorluk | İlk açılışta görünen ortalama kristal | Başlangıçta kamp kurulabilen tahta | Tünel uçları arası ortalama mesafe |
| --- | ---: | ---: | ---: |
| Easy | 0,945 | 9.442 | 4,87 |
| Normal | 0,601 | 9.817 | 8,69 |
| Hard | 0,296 | 9.874 | 13,63 |
| Nightmare | 0,217 | 9.931 | 21,82 |

Kampı oyuncu kurar. Test, başlangıç hücresi uygunsa kamp kurma maliyetini, rezervi ve aynı hücreye ikinci kez kamp kurma engelini doğrular. Tünel mesafesi iki eksendeki farkların büyüğüdür. Kristalin ilk açılışta görünmesi enerji kazanıldığı anlamına gelmez.

## Enerji

Her zorlukta aynı 100 tahta iki kez oynandı. Bot gizli mayınların yerini bilir, yakındaki güvenli hücreleri açar ve gerektiğinde açık hücrelerde yürür. Yürüyüş en az 6 enerjiye mal olduğunda veya uygun rota bulamadığında varsa Teleport kullanır. Kamp ve Insight kullanmaz. İkinci strateji, güvenilir sayılarda mayınları doğru işaretleyip Chord kullanır. Bot son enerjisini harcamaz. İlerleyemediğinde simülasyon durur.

| Zorluk | Chord | Tamamlanan / 100 | Yürüyüş maliyeti | Kristalden kazanım | Chord kazanımı | Kalan enerji |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Easy | Kapalı | 100 | 7,14 | 3,55 | 0 | 11,41 |
| Easy | Açık | 100 | 14,45 | 2,08 | 21,73 | 24,36 |
| Normal | Kapalı | 100 | 14,72 | 6,05 | 0 | 16,33 |
| Normal | Açık | 100 | 52,73 | 1,34 | 75,30 | 48,91 |
| Hard | Kapalı | 100 | 30,08 | 14,60 | 0 | 24,52 |
| Hard | Açık | 100 | 156,33 | 2,94 | 191,90 | 78,51 |
| Nightmare | Kapalı | 33 | 75,42 | 24,15 | 0 | 8,73 |
| Nightmare | Açık | 100 | 425,99 | 4,87 | 465,36 | 104,24 |

Enerji değerleri, tamamlanamayanlar dahil 100 turun ortalamalarıdır. Her yürüyüşte tahmin ile gerçek tüketim, her turun sonunda da enerji hesabı kontrol edilir. Chord stratejisi daha fazla hücreyi uzaktan açtığı için daha çok yürür. Bu örneklerde Chord kazancı ek yürüyüş maliyetini karşılıyor.

Botun bilgisi ve tercihleri nedeniyle bu sayılardan gerçek oyuncuların kazanma oranı çıkarılamaz. Özellikle Nightmare'da bitirilemeyen 67 tahta başka stratejilerle tamamlanabilir. Gerçek oyun testlerinde Chord'u seyrek kullananların ve kamplardan yararlananların deneyimini karşılaştırmak öncelikli.

## Performans

Yerel Node ölçümünde üretim süresine oyun motorunun kurulması ve ilk açılış dahildir. Rota süresi için her onuncu tahtada tüm güvenli hücreler açılıp karşı kenara rota aranır. Süreler milisaniyedir. P95, ölçümlerin %95'inin altında kaldığı süreyi gösterir. Cihaz ve sistem yükü sonucu etkiler. Tarayıcı çizim süresi bu ölçümün dışındadır.

| Zorluk | Üretim medyan | Üretim P95 | Rota medyan | Rota P95 |
| --- | ---: | ---: | ---: | ---: |
| Easy | 0,033 | 0,054 | 0,036 | 0,054 |
| Normal | 0,083 | 0,136 | 0,131 | 0,175 |
| Hard | 0,179 | 0,265 | 0,293 | 0,402 |
| Nightmare | 0,432 | 0,634 | 0,761 | 1,002 |

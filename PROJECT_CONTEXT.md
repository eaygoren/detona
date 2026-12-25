# Detona | Proje bağlamı ve devam notları

**Son güncelleme** 25 Aralık 2026 · **Sürüm** 0.1.0 · **Dal** `prototype`

## 1. Yeni konuşmada ilk okunacak bölüm

Detona, HTML, CSS ve TypeScript ile geliştirilen, tarayıcıda ve Tauri masaüstü uygulamasında çalışan bir mayın tarlası oyunu. **Classic** değişen mayın yerleri ve süre baskısı, **Nomad** ise keşif, rota ve enerji yönetimi üzerine kurulu. Oyuncu iki modda da tüm güvenli hücreleri açmaya çalışır.

| Konu | Son durum |
| --- | --- |
| Son tamamlanan iş | Ana menü, Select Mode ve Select Difficulty için B+C Hibrit tasarımı masaüstü, telefon ve tablete uygulandı. |
| En son kullanıcı kararı | Hard kartında Köprü ve toz seçildi. UI çalışmaları bitene kadar sürüm `0.1.0` kalacak. |
| Sıradaki görüşme adayı | [Menü yenilemesine](docs/TODO.md#menü-yenilemesi) How to Play önizlemeleriyle devam etmeyi öner. Sıra henüz kesinleşmedi. |
| Açık performans konusu | [6.4.6.5.2.5 ölçümünde](docs/performance.md) ilk yürüyüşte 50 ms'yi aşan kareler kaldı. 390×844 emülasyonda 3,4× yakınlaştırmayla kampa yaklaşma ve dolum anını ayrı incele. |
| Diğer açık işler | `6.3` ileri mekanikler, `6.4.2` kalıcı istatistikler ve `6.4.4.5` oyun içi ipuçları [TODO'da](docs/TODO.md) ertelendi. |
| Aktif geliştirme | Bu belgenin yazıldığı anda uygulanması onaylanmış, yarım kalmış bir özellik yok. Yeni kullanıcı mesajı öncelikli. |

**Çalışma ağacı.** Geliştirme `prototype` dalında sürüyor.

1. `git worktree list` ile `prototype` çalışma ağacını bul. Bu ölçümde klasörün adı `detona`. `git status --short --branch` ile dalı ve izlenmeyen dosyaları kontrol et.
2. [Giriş dosyasını](src/main.ts), [paket komutlarını](package.json) ve çalışacağın özelliğin kaynaklarını diskten oku. Yeni dosyalar görünmüyorsa önce doğru çalışma kopyasında olduğunu doğrula.
3. Mevcut değişiklikleri koru. Eski konuşmadaki discard isteği, `prototype` dalını oluştururken yapılan tek seferlik bir işlemdi. Yeni bir talimat olmadan `git clean`, `reset --hard` veya toplu geri alma yapma.
4. Yeni bir klasöre veya bilgisayara geçilecekse izlenmeyen dosyaların da taşındığını doğrula. Bu belge çalışma kopyasının yedeği değildir.

**Yeni sohbete yapıştırılabilecek mesaj**

> Kanka, önce PROJECT_CONTEXT.md ve docs/TODO.md içindeki menü notlarını oku. Select Difficulty tamamlandı. B+C Hibrit tasarımını kalan menülere nasıl taşıyabiliriz, önce konuşalım.

## 2. Kullanıcıyla çalışma biçimi

- Türkçe, samimi ve doğrudan iletişim kur. Oyuncuya görünen metinler İngilizce. Kullanıcı objektif değerlendirme ve gerekçeli tasarım seçenekleri istiyor.
- Sürüm artışı gerektiren her işin sonunda [sürüm hatırlatmalarını](AGENTS.md) uygula.
- “Önce konuşalım”, “planlayalım” veya “uygulamadan önce göster” dendiğinde öneri ya da önizleme sun. Kullanıcının seçtiği alternatifi ve istediği kapsamı uygula. Özellikle yeni SVG'lerde önce görsel karşılaştırma tercih ediliyor.
- Hangi modun, hangi görünümün ve hangi zorlukların değişeceğini ayır. Yalnızca Nomad isteniyorsa Classic'i, yalnızca portrait isteniyorsa desktop ve landscape'i koru. Ortak kod değişirse etkilenen tüm görünümleri test et.
- Kullanıcı mevcut tasarıma ve bakımı kolay mimariye önem veriyor. Kural, sunum ve animasyon sorumluluklarını ayrı tut. Sırf yeni bir efekt için maliyeti, ödülü, tur sayısını veya girdi davranışını değiştirme.
- Sonuçta neyin değiştiğini, hangi komutların geçtiğini, nelerin fiziksel cihazda veya Tauri'de doğrulanmadığını belirt. Sunucuya bağlantı vereceksen çalıştığını kontrol et.

## 3. Çalıştırma ve ortam

Ana kaynaklar [README](README.md), [mimari rehberi](docs/architecture.md), [TODO](docs/TODO.md) ve [Nomad denge raporu](docs/nomad-balance.md). Eski fikirlerle çalışan uygulama arasında fark varsa gerçek davranışı kaynak kodu ve testlerle doğrula. Özellikle TODO'nun başındaki mekanik havuzu ürün yol haritasının tamamı değildir.

| Komut | Kullanım |
| --- | --- |
| `npm ci` | Temiz kurulum. Çalışan ve bağımlılıkları kurulu dizinde her sohbette yeniden kurulum gerekmez. |
| `npm run dev` | [Vite geliştirme ekranı](http://localhost:8081/). `npm start` aynı komutu çağırır. |
| `npm test` | Vitest ile oyun, arayüz yardımcıları ve veri kuralları. |
| `npm run build` | TypeScript kontrolü ve `dist/` üretim çıktısı. |
| `npm run test:guide` | Üretim derlemesi ve dört How to Play tarayıcı testi. Ayrı bir geçici yerel port kullanır. |
| `npm run test:qa` | [Tarayıcı kontrolleri](tests/browser/qa/run.mjs). Tek bölüm için örneğin `npm run test:qa -- performance`. |
| `npm run test:qa -- gpu` | [GPU analizi](tests/browser/qa/gpu.mjs) her koşulu yeni bir Chrome sürecinde karşılaştırır. Varsayılan test turundan ayrı çalışır. |
| `npm run test:qa:tauri` | Windows'ta ayrı profille gizli Tauri release penceresinde iki modun Nightmare kontrolü. |
| `npm run balance:nomad` | 40.000 tahta ve 800 simülasyon içeren kapsamlı denge ölçümü. |
| `npm run tauri:dev` | Masaüstü geliştirme. Kendi Vite sunucusunu başlattığı için 8081'i kullanan mevcut sunucuyla çakışabilir. |
| `npm run tauri:build` | Masaüstü derlemesi ve Windows paketleme. Çıktılar `releases/` altında. |

- **Portlar** · 8080 başka proje için ayrılmıştı. [Vite](vite.config.ts) ve [Tauri](tauri/tauri.conf.json) 8081 kullanıyor. 8082 eski Pixi sürümünü ayrı klasörden karşılaştırmak için kullanıldı. Bu sunucuların yeni oturumda açık olduğunu varsayma.
- **Araçlar** · Vite 6, TypeScript 5.7 strict, GSAP, Howler, Tauri 2 ve plugin-store. Bu kontrolde Node 24 kullanıldı. Rehber testleri için Node 20+ ve yerel Chrome gerekiyor. Edge için PowerShell'de `$env:GUIDE_BROWSER = 'msedge'` ayarlanabilir. Gerekirse `npm.cmd` kullan.
- **Sürüm** · [package.json](package.json) sürümü esas. [sync-version.mjs](scripts/sync-version.mjs) Tauri komutlarından önce sürümü eşitler. Depoda hem npm hem pnpm kilit dosyası var. Bağımlılık değişiminde ilgisiz sürüm güncellemelerinden kaçın.
- **DevTools** · Geliştirme adresi üstte cihaz ve çözünürlük araç çubuğu olan bir önizleme açar. Oyun bir iframe içindedir. Üretim derlemesinde oyun doğrudan açılır. [DevPreview](src/dev/DevPreview.ts), [cihaz listesi](src/dev/viewports.ts) ve [görünüm seçimi](src/ui/viewport.ts) ilgili kaynaklar. Üretimde dokunmatik düzen `pointer: coarse` ile, önizlemede çerçevenin `data-mode` değeriyle seçilir. Pencereyi daraltmak tek başına mobil görünümü garanti etmez.
- **Dev Mode** · İlk açılıştan sonra gizli hücreleri gösterir, Nomad sisini görsel olarak kaldırır ve kilitli başarımların içeriğini önizler. Bu önizleme gerçek başarım kazanımı veya keşif ilerlemesi üretmez. Oyunu normal görünümde de kontrol et.

## 4. Mimari ve veri akışı

Eski PixiJS sürümü HTML/CSS/TS'ye taşındı. Ana tahta her hücre için bir HTML düğmesi ve CSS Grid kullanır. Küçük ve genişletilmiş Nomad haritaları 2D canvas ile çizilir. Rota çizgileri SVG'dir.

| Nereden başlanır? | Sorumluluk |
| --- | --- |
| [main.ts](src/main.ts), [ScreenManager](src/app/ScreenManager.ts), [Services](src/app/Services.ts) | Başlatma, servisler, ekran geçişleri, masaüstü ölçeği ve kalıcı bildirim katmanı. |
| [MainMenu](src/ui/screens/MainMenu.ts), [GameScreen](src/ui/screens/GameScreen.ts) | Menü sayfaları, geri dönüş, yeni tur, yeniden başlatma ve menüye çıkış. |
| [GameController](src/app/GameController.ts) | Girdiyi komuta çevirme, geçici girdi kilidi, kamera, ses, efektler, HUD ve tur sonu sunumu. |
| [GameEngine](src/game/GameEngine.ts), [GameTimer](src/game/GameTimer.ts) | Komutları doğrulama, zaman, sonuçlar ve olaylar. Tarayıcı olmadan test edilebilir. |
| [Board](src/game/board/Board.ts), [Grid](src/game/board/Grid.ts), [BoardGenerator](src/game/board/BoardGenerator.ts) | İlk üretim, hücreler, komşuluk, zincirleme açılma, Chord, Insight, kazanma ve kaybetme. |
| [NomadMode](src/game/modes/NomadMode.ts), [Nomad modülleri](src/game/nomad/) | Konum, rota, iz, görüş, kaynaklar, rüzgâr, bağlantı ve tur raporu. |
| [BoardView](src/ui/board/BoardView.ts), [CellView](src/ui/board/CellView.ts), [bileşenler](src/ui/components/) | Hücre görünümü, ipuçları, HUD ve modlara özel yerleşimler. |
| [Stiller](src/styles/main.css), [efektler](src/effects/), [servisler](src/services/) | CSS giriş noktası, GSAP zaman çizelgeleri, ses, profil ve başarım servisleri. |

**Bir hamlenin yolu**

1. [BoardInput](src/ui/board/BoardInput.ts), Classic [MobileInput](src/ui/board/MobileInput.ts) veya [NomadNavigation](src/ui/board/NomadNavigation.ts) hedefi belirler. `GameController` uygun komutu iletir.
2. `GameEngine.act` komutu uygular. Reddedilen işlem `null` dönebilir. `noStamina` kullanıcıya açıklanacak ayrı bir sonuçtur. Geçerli komutlar `open`, `flag`, `insight`, `teleport`, `chord` ve `camp`.
3. Motor `Outcome` döndürür ve gerektiğinde [EventBus](src/core/EventBus.ts) üzerinden olay yayımlar. Önizleme, tooltip, haritadan hedef seçimi veya kamerayı kaydırma bu olayları taklit etmemeli.
4. `GameController.present` sonucu görselleştirir. Yürüyüş rotası veya Insight varsa sunum animasyonun ilgili noktasında yapılır. Bir efekt bitti diye aynı hamleyi ikinci kez çalıştırma.
5. [Scope](src/core/Scope.ts) ekran ve tur ömürlerini ayırır. Yeni tur kendi motorunu ve kapsamını alır. DOM dinleyicilerinde `signal`, EventBus aboneliklerinde `scope.onDispose` kullan. Zamanlayıcıları ve GSAP/WAAPI animasyonlarını kendi kapsamlarında temizle. Yeniden başlatma sırasında eski callback'ler yeni tura taşınmamalı.

## 5. Oyun kuralları ve zorluklar

Sayısal değerlerin kaynağı [presets.ts](src/config/presets.ts). Arayüz sırası Easy / Normal / Hard / Nightmare, kod anahtarları sırasıyla `small` / `medium` / `large` / `massive`. Tablodaki güçlendirme sayıları her bir tür için ayrı ayrı geçerlidir.

### Ortak kurallar

- İlk açılışta hedef ve sınır içindeki komşuları mayınsızdır. Komşuluk çaprazları da kapsar. Her güvenli hücreyi açmak oyunu kazandırır.
- **Shield ve Magnet** yalnızca doğrudan açılan hücreden kazanılır. Zincirleme açılma, Chord veya Insight ile açıkta kalmaları oyuncuya hak vermez. Nomad kristallerinin toplama kuralı farklıdır.
- **Shield** bir mayın isabetini otomatik karşılar, mayını kaldırır ve sayıları günceller. Distortion isabetine karşı da çalışır.
- **Magnet** bir tarama hazırlar. Sonraki geçerli kapalı hücre açma girişimi hedefi açmadan merkezdeki 3×3 alanı tarar. Uygun gizli mayınlardan en fazla birini işaretleyip sabitler. Bayraklı ve zaten sabitlenmiş mayınları atlar. İşaret konması hedefin güvenli olduğunu kanıtlamaz.
- **Insight** bir hak harcar. Mayını bayraklar veya güvenli hücreyi açar. Uygun yer varsa başka bir mayın ekler. Nomad'da oyuncu yerinde kalır. Modlara özel yerleştirme kurallarını birleştirme.
- **Mutation Zone** Normal ve üstünde `Board.moveCount` 15'e ulaşınca başlar. 3×3 alan her 5 sayımda bir yarıçap büyütür, en çok 9×9 olur. Kenarlarda tahta sınırı geçerlidir. Yeşil sayı güvenli komşuları gösterir. Mayın sayısı gerçek komşu sayısından yeşil sayı çıkarılarak bulunur. [MutationZone](src/game/mechanics/MutationZone.ts) ve `Board.finishTurn` birlikte okunmalı. Her oyuncu girdisi bu sayacı artırmaz.

### Classic

| Zorluk | Tahta | Mayın | Hareket bütçesi | Distortion | Shield / Magnet / Insight |
| --- | --- | ---: | ---: | ---: | --- |
| Easy | 9×9 | 10 | 1 | 1 | 1 / 1 / 1 |
| Normal | 16×16 | 40 | 2 | 2 | 2 / 2 / 2 |
| Hard | 25×25 | 125 | 3 | 3 | 3 / 3 / 3 |
| Nightmare | 50×50 | 500 | 5 | 5 | 5 / 5 / 5 |

- **Bayrak kareye aittir.** [MovingMines](src/game/mechanics/MovingMines.ts) uygun bir mayını bayraklı kareden çıkarabilir veya bayrağın altına taşıyabilir. Insight bayrağı da buna dahildir. Hareket bütçesi üst sınırdır. Uygun adaylar ve hedefler sınırlı olabilir. Distortion ve mıknatısla işaretli mayınlar sabit kalır.
- Hareket gerçekleşince ipuçları güncellenir. Bayrak koymak mayın hareketi başlatmaz. Chord için bayrak sayısı eşleşmeli ve en az bir kapalı, bayraksız komşu kalmalıdır. Tüm komşular açık veya bayraklıysa tıklama süre kazandırmaz, Magnet duraklamasını bozmaz, mayınları hareket ettirmez ve Mutation sayacını ilerletmez. Yanlış bayrak yüzünden mayın açılması bilinçli bir risktir. Otomatik doğrulama ekleme. Classic Insight bayraklı bir kareye de mayın ekleyebilir.
- **Distortion** korumasız ilk isabette mayını kaldırır ve 30 saniyelik geri sayımı başlatır. Yakındaki gizli güvenli hücrelerde soru işaretleri oluşabilir. Sonraki korumasız Distortion isabeti 5 saniye düşürür. `safe` sonucunda normal hücre +3, karışmış hücre +5, kalkan toplama +15 saniye verir. Magnet saati duraklatır. Tarama saati devam ettirir. Bayrak koyma ile normal açma girişimi aynı davranmaz. Süre sıfırlandığında kalkan kurtarmaz. [SpecialCells](src/game/mechanics/SpecialCells.ts) ve [GameTimer](src/game/GameTimer.ts) esas alınır.
- Masaüstünde sol tık Reveal, sağ tık Flag, orta tık Insight. Açık numaraya tıklama Chord için kullanılır. Nightmare'da tekerlekle 1–4× zoom, Space + sürüklemeyle kaydırma, 0 ile sığdırma var. [ClassicZoom](src/ui/board/ClassicZoom.ts) Nomad kamerasından ayrıdır.
- Mobilde Reveal / Flag / Insight araçları, Reveal modunda kapalı hücrede uzun basarak bayrak, iki parmakla zoom ve sürükleme var. Başlangıç zoom'u Easy ve Normal 1×, Hard 2×, Nightmare 5×. Mobil üst sınır 8×.

### Nomad

| Zorluk | Tahta | Mayın | Stamina | Teleport | Tünel çifti | Kristal | Kamp | Fuzzy | Wind aralığı | Shield / Magnet / Insight |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| Easy | 9×9 | 10 | 15 | 5 | 2 | 2 | 1 | 3×3 | Kapalı | 1 / 1 / 1 |
| Normal | 16×16 | 40 | 25 | 5 | 2 | 3 | 2 | 4×4 | 8 | 2 / 2 / 2 |
| Hard | 25×25 | 125 | 40 | 4 | 3 | 5 | 2 | 5×5 | 7 | 3 / 3 / 3 |
| Nightmare | 40×40 | 320 | 60 | 3 | 4 | 8 | 3 | 6×6 | 6 | 4 / 4 / 4 |

**Tahta ve hareket**

- Nomad'da Moving Mines ve Distortion kapalı. [BoardValidator](src/game/nomad/BoardValidator.ts) güvenli hücrelerin sekiz yönde bağlı kalmasını üretimde ve Insight sonrasında kontrol eder. Insight ek mayın için yalnızca uygun gizli hücrelere bakar. Tünel, kalkan, mıknatıs ve kristal korunur.
- İlk açılış avatarı yerleştirir. Sonrasında komşu bir kapalı hücreyi güvenle açmak avatarı oraya ücretsiz taşır. Uzaktaki açık hücreye gitmek yürüyüştür. Bayrak ve Insight için komşuluk gerekir.
- [Pathfinding](src/game/nomad/Pathfinding.ts) çok kaynaklı Dijkstra ile önce en düşük stamina tüketimini, eşitlikte en kısa yolu seçer. **Trail** son 3 adımı tutar. İzden geri dönüş ücretsizdir ve kullanılan iz silinir. Rüzgârla ücretsiz ileri adım yeni iz oluşturur.
- `NomadMode.planWalk` rota önizlemesinin, son enerji uyarısının ve gerçek yürüyüşün ortak kaynağıdır. `ready` geçerli, `blocked` yol yok, `short` enerji yetmiyor, `last` ise toparlanma dahil son enerji sıfır olacak demektir. Son durumda oyuncudan onay alınır. Bir adımın maliyeti önce ödenir, ardından o hücrenin kazanımı hesaplanır. Son noktadaki kristal oyuncuyu kurtarabilir.
- **Chord** yalnızca avatarın durduğu hücrede, uygun sayı ve bayraklarla çalışır. Yeni açılan hücre başına kapasite sınırına kadar 1 stamina kazandırır. Özel Chord düğmesi tünelde de yerinde kalmaya izin verir.
- **Fuzzy Zone** kehribar ipuçlarında mayın sayısını bir eksik veya fazla gösterebilir. Görünen değer 1–8 aralığına sınırlanır. Chord bu bölgede görüntülenen sayıya göre izin verir. Mutation ile kesişimde yeşil kural önceliklidir. [Board.canChord](src/game/board/Board.ts) ve [clueValue](src/ui/board/CellView.ts) birlikte kontrol edilmeli.
- **Tüneller** çiftler halindedir. Bir ucu görünür olunca diğer uç da açılır. Girişte biten yürüyüş geçişi tetikler. Üzerindeyken hücreyi seçmek de geçiş sağlar. Geçiş ücretsizdir ve izi temizler.
- **Teleport** başka bir açık, güvenli hücreye 1 hakla atlar. İzi temizler ve yalnız varış hücresindeki kaynağı toplar. Geçersiz hedef hak harcamaz. T hedeflemeyi açıp kapatır. Masaüstü küçük haritasından doğrudan ışınlanılabilir. M veya genişletme düğmesi büyük haritayı açar. Mobilde mini haritaya dokunulur. Büyük haritada hedef değiştirmek ücretsizdir, Teleport ile onaylanır.

**Kaynaklar, görüş ve kamera**

- [Supplies](src/game/nomad/Supplies.ts) enerji kazanımını kapasiteyle sınırlar. Kapasite başlangıç stamina değerinin iki katıdır. Energy Crystal varışta bir kez, en fazla 5 stamina verir. Doğrudan açma varış sayılır. Zincir, Chord veya Insight ile görünen kristal toplanana kadar kalır.
- Campfire, uygun açık hücrede Expedition Kit üzerinden 1 kit ve 3 stamina harcar. Kurulumdan sonra en az 1 stamina kalmalıdır. Başlangıç rezervi 6'dır. Her dönüş en fazla 2 stamina kazandırır. Rezerv bitse de kampta görüş bir halka genişler.
- [Wind](src/game/nomad/Wind.ts) yönünde adım 0, ters yönde 2, yanda ve çaprazda 1 stamina tutar. İz dönüşü daima ücretsizdir. Tüm yürüyüş boyunca aynı rüzgâr yönü kullanılır ve bir tur sayılır. Bayrak, geçersiz giriş ve yetersiz enerji rüzgârı ilerletmez. Wind ve Mutation farklı sayaçlardır.
- [Exploration](src/game/nomad/Exploration.ts) ilk 3 halkayı net, sonraki 2 halkayı giderek soluk çizer. Uzak keşfedilmiş hücreler silüet olarak kalır. Kamera, rota önizleme ve Dev Mode kalıcı keşif üretmez. [MapRenderer](src/ui/board/MapRenderer.ts) iki harita boyutunda aynı görüş verisini kullanır.
- Masaüstünde açık hedef üzerinde beklemek, mobilde Reveal ile açık hedefi basılı tutup kaydırmak rota önizlemesi verir. Tahta dışında bırakmak iptal eder. [RoutePreview](src/ui/board/RoutePreview.ts) adımları turkuaz, altın ve turuncuyla gösterir. Kırmızı erişilemeyen yolu, turuncu hedef çizgisi son enerji uyarısını belirtir.
- [Camera](src/ui/board/Camera.ts) ve [NomadFraming](src/ui/board/NomadFraming.ts) odak, zoom ve mini harita çerçevesini birlikte hesaplar. Tahta 1× açılır. İlk hücre açıldığında Easy / Normal / Hard / Nightmare için masaüstünde 1× / 1× / 1.4× / 2.2×, mobilde 1× / 1.6× / 2.4× / 3.4× kullanılır. Önceden seçilen zoom veya Fit (1×) otomatik ayarın önüne geçer. Üst sınır 3.5×. Yön değişiminde manuel mobil seçim korunur. Tahtayı inceleme kamerası gerçek avatar konumundan ayrıdır.

## 6. Görsel dil ve yerleşim kararları

- Onaylanan **B6 Kehribar** stili yerel Exo 2, krem metin, kehribar vurgu, koyu lacivert zemin ve hafif kabartmalı başlıklardan oluşur. Sayaç değişimlerinde metin kaymamalı. [setCounter](src/ui/dom.ts) ve mevcut sayı stillerini kullan.
- Menü ve oyun ikonları [yerel SVG setinde](public/assets/icons/). Normal mayın kırmızı çekirdekli B tasarımı, bayrak B, Distortion ise şimşeğin iki yanındaki üçgenler kaldırılmış B1. Sayaç altın kronometre, Minimap onaylanan B. Yeni ikonları 64×64 viewBox ve 32×32 doğal boyutla hazırla. [İkon kataloğunu](src/config/icons.ts), [ikon yardımcısını](src/ui/icon.ts), lisansları ve [ikon testlerini](tests/icons.test.ts) birlikte kontrol et.
- Masaüstü ana sahne 1920×1080. Ölçek `min(innerWidth / 1920, innerHeight / 1200)` ile hesaplanıyor. Mobil menüler ekranı doğrudan kullanır. Portrait ve landscape menülerinde üst ve alt boşluk hedefi %5. Giriş ve geri dönüş geçişleri [transitions.ts](src/ui/menus/transitions.ts) üzerinden yönetiliyor.
- **Classic desktop** tahtayı ortalar. Power-ups ve Field zorluklar arasında konumunu korur. Her zorlukta hücrelerin yatay, dikey ve dış kenar boşlukları birbirine eşit olmalı. Tahta köşeleri hücre boyutuyla uyumlu kalmalı. Mobil portrait'te logo, sayaçlar, tahta ve araçlar ortak dış hizaya oturur. Ses + Menü grubunun genişliği zoom grubuyla eşleşir. Landscape yan paneller kullanır.
- **Nomad** için [NomadLayout](src/ui/components/NomadLayout.ts), `NomadDesktop`, `NomadMobile`, `NomadPortrait` ve `NomadLandscape` aynı turdaki haritayı, araçları ve sayacı yeniden yerleştirir. [StaminaMeter](src/ui/components/StaminaMeter.ts) rota tahminini gösterir. Portrait'te tahmin rota özetinde, landscape'te mevcut enerjinin yanındadır. Mobil güvenli alanları ve küçük ekran düzenlerini koru.
- Opak tooltip tahtada hedefin üzerinde, panelde bir üst ayırıcı hizasında görünür. Bildirimler üst katmandadır. Mayın değişim göstergesi mayın sayacına bağlanır. Reset masaüstünde hover, her cihazda basma geri bildirimi verir.
- [CellReveal](src/ui/board/CellReveal.ts) Classic, Nomad ve rehberde ortak. Açılış tıklanan hücreden dalga şeklinde yayılır. Hücre başına 240 ms, hafif Back Out ve mesafeye bağlı en fazla yaklaşık 320 ms gecikme kullanılır. Bu gecikme görseldir. [LogoDistortion](src/effects/LogoDistortion.ts) hareketli gürültü katmanlarıyla ileri geri salınım hissini azaltır.

## 7. Profil, başarımlar ve Expedition Summary

**Kayıtlar.** Tarayıcı profili bellektedir. Sayfa yenilemesi ile masaüstü kayıt davranışını karıştırma. Tauri, [PlatformService](src/services/PlatformService.ts) üzerinden `player-data.json` kullanır. [StorageService](src/services/StorageService.ts) varsayılanları eski kayıtlarla birleştirir ve yazımları sıraya koyar. `flush()` tamamlanmadan silme veya kapanış yapma. Önceki Prodigy geçişinde yalnız yeni koşulu sağlamayan eski Prodigy kaydı geçersiz kılındı. Tüm profili silme gereği yok.

**Başarımlar.** [Katalog](src/config/achievements.ts) toplam 33 başarım içerir. General 22, Nomad 11. All / General / Nomad sekmeleri ve ilerleme çubuğu vardır. Desktop 4 sütun, mobil portrait tek sütun. Kilitli kartlar normalde `???` gösterir. Scrollbar çıktığında içerik yatay kaymamalı. Prodigy diğer 32 başarımın hepsini gerektirir.

- [AchievementService](src/services/AchievementService.ts) ortak kurallar, tekrar önleme ve kayıtla ilgilenir. Genel zorluk kazanımları iki modda da ilerleyebilir. Classic'te manuel bayraklar hücre indeksine göre takip edilir.
- [NomadAchievementService](src/services/NomadAchievementService.ts) gerçek tur olaylarını dinler. İlk zafer, tek turda tüm kristaller, kamptan enerji alma, tükenme, Teleport kullanmadan kazanma, tek yürüyüşte 5 rüzgâr adımı, tüm tünel çiftleri, 1 stamina ile kazanma, Nightmare zaferi, toplam 25 Nomad zaferi ve 25 tünel geçişi mevcut koşullardır. Trail dönüşleri Tailwind'e eklenmez.

**Tur özeti.** [ExpeditionStats](src/game/nomad/ExpeditionStats.ts) her tur için ayrı tutulur. Kaybetmeden hemen önce açılmış hücre sayısı ve patlayan mayın saklanır. Sonuç ekranı tüm tahta açıldıktan sonra keşif yüzdesini tekrar hesaplamaz. `GameEngine` tur bitince değiştirilemeyen raporu üretir. Bu rapor, ertelenen kalıcı istatistiklerden ayrıdır.

- [ExpeditionSummary](src/ui/components/ExpeditionSummary.ts) bitiş efektlerinden sonra Expedition Complete, Expedition Failed veya Exhausted sonucunu gösterir. Yürüyüş, ücretsiz adımlar, tüneller, teleportlar, harcama, kalan stamina, kaynaklar ve geri kazanılan enerjinin Chord / Crystal / Camp dağılımı bulunur.
- [ExpeditionAwards](src/ui/components/ExpeditionAwards.ts) o turda kazanılan genel ve Nomad başarımlarını sayaç, konum göstergesi ve oklarla sunar. Seçili olmayan kartların da soluk çerçevesi vardır. [Toast](src/ui/components/Toast.ts) mobil tur sonunda özetin üzerine ödül yığılmasını önler.
- Play Again ve Menu eşit genişliktedir. View Board ile inceleme ve Summary'ye dönüş turu, ödülleri veya raporu değiştirmez. Telefon paneli güvenli alanları dikkate alarak eşit dış boşlukla yayılır. Tablet kendi ölçülerinde kalır.

## 8. How to Play ve animasyonlu örnekler

[HowToPlay](src/ui/menus/guide/HowToPlay.ts) seçim ve yerleşimi, [general.ts](src/ui/menus/guide/general.ts) ve [nomad.ts](src/ui/menus/guide/nomad.ts) içerikleri yönetir. Toplam **25 konu ve 128 örnek adımı** var.

| Grup | Konular |
| --- | --- |
| General · 7 | Basics, Moving Mines, Distortion Mines, Shields, Magnets, Insight, Mutation Zone |
| Nomad / Movement · 7 | Getting Started, Walking, Route Preview, Trail, Teleport, Tunnels, Zoom |
| Nomad / Survival · 6 | Stamina, Chord, Energy Crystal, Campfire, Wind, Expedition Kit |
| Nomad / Exploration · 5 | Fog of War, Minimap, Expedition Map, Fuzzy Zone, Mutation Zone |

- General'da Moving Mines ve Distortion Mines **Classic Only**, diğerleri **Both Modes** etiketi taşır. Fare ve dokunma talimatlarını `instructionFor` ile ayır. Örnek açıklamaları iki cihazda ortak, kısa ve o anda görülen sonuçla uyumlu kalmalı.
- Desktop'ta örnek makalenin ortasında açılır. Başlık ve ikonun üst hizası, Tip kutusunun alt hizası sabittir. Mobilde Watch Example bir dialog açar. Dar portrait rehber 679 px'e kadar akordeon kullanır. Scrollbar içerik alanını kırpmamalı.
- Mobil örneklerde oynatıcı düğmeleri üstte, adım noktaları ve sayaç alttadır. Kısa kenarı en çok 579 px olan telefonlarda örnek ve özet panelleri `clamp(8px, 3vmin, 16px)` dış payı ve güvenli alanları kullanır. Tabletlerde bu genişletme uygulanmaz.
- [Örnekler](src/ui/menus/guide/examples/) tam tahta görüntüleriyle tanımlanır. `ExampleScene` senaryoyu, `ExampleStep` hücreleri, açıklamayı, sayaçları ve görsel durumu taşır. `highlight` anlatılan hücreler, `actionCell` gerçek etkileşim noktasıdır. Zincirde açılan her hücreye tıklama efekti verme. `journey` konum ve izi, `warp` tünel veya ışınlanmayı belirtir.
- `GuideExamples` aynı anda tek oyuncu açar. `ExampleView` sunumu, `ExampleBoard` tahtayı, `ExamplePlayer` zamanı, `ExampleControls` düğmeleri, `ExampleProgress` ilerleme dolgusunu yönetir. `ExampleEffects`, `ExampleJourney` ve `ExampleNavigation` yalnızca rehberi canlandırır. Canlı tur, profil ve başarımlar etkilenmemeli.
- Hareket 1,8 sn, normal açıklama 2,4 sn, karmaşık kural 3,2 sn, hesaplama 3,6 sn. Son kare Replay'e kadar kalır. Adım seçmek oynatmayı durdurur. Space oynatır veya duraklatır, sağ ve sol oklar adımı değiştirir. Escape önce örneği kapatır. Arka plana geçiş duraklatır.
- Son düzeltmelerle eski senaryo efektleri iptal edilir, azaltılmış hareketle çizilen kare tercih değişince yeniden canlanmaz ve masaüstünde Escape sonrası odak düğmeye döner. Ekran dönüşünde mobil örneğin adımı korunur.

## 9. Nomad yol haritası ve açık kararlar

| Aşama | Durum | Kapsam |
| --- | --- | --- |
| 1 ve 2 | Tamamlandı | Tahta erişilebilirliği, Insight güvenliği, yürüyüş maliyeti, Trail, Chord, tünel ve son enerji uyarısı. |
| 3 | Tamamlandı | Görüş, sis, avatar, rota önizleme, minimap ve geniş harita. |
| 4 | Tamamlandı | Energy Crystal, Campfire, Wind ve Expedition Kit. |
| 5 | Tamamlandı | Nomad desktop, mobil portrait ve mobil landscape yerleşimleri. |
| 6.1 ve 6.2 | Tamamlandı | Denge ölçümleri, rota performansı, Hard ve Nightmare, mobil otomatik zoom. |
| 6.3 | Ertelendi | Fuzzy Investigation, Worn Path, Watchtower, Sandstorm ve bunların denge ölçümleri. |
| 6.4.1 | Tamamlandı | Tur istatistikleri, Expedition Summary ve View Board. |
| 6.4.2 | Ertelendi | Zorluk bazlı kalıcı Nomad istatistikleri. Ortak Statistics ekranı ayrıca değerlendirilecek. |
| 6.4.3 | Tamamlandı | 9 yeni Nomad başarımı, ikonlar, filtreler, Prodigy ve özet entegrasyonu. |
| 6.4.4.1–3 | Tamamlandı | Rehber içerik mimarisi, masaüstü ve mobil düzenler, 10 yeni ikon. |
| 6.4.4.4.1–5 | Tamamlandı | Örnek oynatıcı, tüm General ve Nomad konularının tahta senaryoları. |
| 6.4.4.4.6.1–5 | Tamamlandı | Hareket ve efektler, anlamlı renkler, oynatıcı, içerik denetimi, responsive ve teknik testler. |
| 6.4.4.5 | Ertelendi | Nomad oyun içi ipuçları. Son karar [TODO'daki beş alt madde](docs/TODO.md). |
| 6.4.5.1 | Tamamlandı | Nomad masaüstünde ilk hücre açıldığında otomatik yakınlaştırma. |
| 6.4.5.2.1–2 | Tamamlandı | Idle, Walking ve Reveal. Yürüyüşte tam boy avatar ve hedefte boyut geçişi. |
| 6.4.5.2.3 | Tamamlandı | Teleport ve Tunnel. |
| 6.4.5.2.4 | Tamamlandı | İlk yerleşme. |
| 6.4.5.3 | Tamamlandı | Kristal, kamp, enerji değişimi, rüzgâr ve kritik enerji efektleri. |
| 6.4.6.1–4 | Testler çalıştırıldı | [Performans, regresyon, stres ve ekran uyumluluğu sonuçları](docs/performance.md). |
| 6.4.6.5.1 | İlk iki optimizasyon tamamlandı | Enerji çubuğu aktif dolumu takip ediyor. Rota özeti ve çizgileri mevcut öğeleri kullanıyor. Girdi sıklığı değişmedi. |
| 6.4.6.5.2 | Dört optimizasyon uygulandı | Parçacık havuzları, toplu yerleşim ölçümü, ortak animasyon eğrileri ve boş zamanda hazırlık. İlk masaüstü geçişinde 200,2 ms'lik kare görüldü. |
| 6.4.6.5.2.1 | Analiz tamamlandı | İlk kamp başarımı, kamp simgesi ve varıştaki gölge filtreleri ayrı incelendi. Yalnızca testte çubuk ve ok gölgelerini kapatınca ilk geçiş medyanı 37,93 → 48,94 FPS oldu. |
| 6.4.6.5.2.2 | Tamamlandı | Çubuk ve ok parlamalarının opaklığı ve ölçeği değişiyor. [GPU testinde](tests/browser/qa/gpu.mjs) eski filtreler tek tek veya birlikte karşılaştırılabiliyor. |
| 6.4.6.5.2.3 | Tamamlandı | Nomad'da `--notifications-position: fixed` kullanılıyor. Başarım koşulu ve dört saniyelik animasyon değişmedi. Classic ve menüler `absolute` kullanıyor. |
| 6.4.6.5.2.4 | Tamamlandı | [Kamp SVG'sinde](public/assets/icons/campfire.svg) odunların renk geçişi ortak desene alındı. Ateş ve tükenme animasyonları değişmedi. |
| 6.4.6.5.2.5 | Tarayıcı ölçümü tamamlandı | [GPU testinde](tests/browser/qa/gpu.mjs) `GPU_MATRIX=1` ile iki boyut ve iki profil karşılaştırılıyor. İlk yürüyüşlerde FPS hedefi sağlandı, 50 ms sınırı aşıldı. 24 tekrarda en uzun kare 34,8 ms oldu. |
| 6.4.6.5 | Kalan kapsam görüşülecek | İlk çizimi ve toplu açılışları değerlendir. Mobil mini harita için fiziksel cihaz kontrolü bekliyor. |

**Numara ayrımı.** İlk rehber taslağında `6.4.4.5` cihaz kontrolleri ve testler olarak anılmıştı. Bunlar rehber çalışmaları içinde ele alındı. Son görüşmede bu numara ertelenen Contextual Hints planına verildi. `6.4.5` ayrı bir başlıktır.

### 6.4.5 Nomad kamerası ve görsel iyileştirmeler

**6.4.5.1 tamamlandı.** Masaüstünde Hard ve Nightmare için kamera ilk açılan hücreye 450 ms içinde yaklaşır. Hareket azaltma tercihinde geçiş anlıktır. Fit tekrar seçildiğinde tahta 1× görünür. Otomatik yakınlaştırma sonraki hamlelerde tekrarlanmaz. Masaüstü ve mobil zoom tercihleri tur boyunca ayrı tutulur.

**6.4.5.2.1–2 tamamlandı.** [NomadAvatar](src/effects/NomadAvatar.ts) aynı [SVG](public/assets/icons/nomad.svg) içindeki ayakları, kolları, başı, gözleri, gövdeyi, atkıyı ve gölgeyi hareket ettirir. Idle sırasında ayaklar sabit kalır. Walking mevcut rota sürelerini izler. Reveal yalnızca avatar yeni açılan hücreye geçtiğinde 200 ms sürer. Üst sırada başın kesilmemesi için sıçrama daha alçaktır. Sayıların yanında avatar küçülür. Hareket azaltma tercihi bu üç animasyonu kapatır. Tur sonu ve yeniden başlatmada eski animasyon durur.

**6.4.5.2.3 tamamlandı.** [NomadWarp](src/effects/NomadWarp.ts) kamera geçişini [avatar hareketleri](src/effects/WarpMotion.ts) ve [ışık efektleriyle](src/effects/WarpLights.ts) eşler. Teleport 300 ms sürer. Avatar turkuaz halkanın içinde incelir ve kamera 108. ms'de hedefe geçer. Tunnel 450 ms sürer. Avatar 150 ms'de tünele dönerek girer, diğer uçtan 208 ms'de sıçrar ve 92 ms'de dengesini bulur. Girdap tünel çiftinin rengini kullanır ve numaralı hücrede küçük simgeye hizalanır. Hareket azaltma açıkken efektler kapanır ve geçiş süreleri korunur.

**6.4.5.2.4 tamamlandı.** [NomadLanding](src/effects/NomadLanding.ts) ilk hücrede 168 ms'lik inişi ve 152 ms'lik toparlanmayı hesaplar. Ayaklar yere değdiğinde altı küçük toz tanesi dağılır. Hücre çerçevesi ve gölge yerinde kalır. Üst sırada avatar kapüşon hizasından büyüyerek iner, sol kenarda atkı daha az savrulur. Yeni hareket inişi kesebilir. Hareket azaltma açıkken avatar doğrudan yerleşir.

**Yürüyüş ve hücre sayıları.** [Camera](src/ui/board/Camera.ts) yürüyüş başlarken karakteri 37 px boyutunda ortalar. Küçük başlayan avatar tek adımda 44 ms, uzun yürüyüşte 65 ms içinde büyür. Ara hücrelerde boyutu değişmez. [NomadOverlay](src/ui/board/NomadOverlay.ts) hedefte sayı, tünel, kamp, kalkan veya mıknatıs kaldıysa avatarı 100 ms içinde 24 px boyutunda sağ üste alır. Boş hücrede büyük kalır. Kısa rotanın sonunda tünel geçişi varsa küçülme tünele girişle birleşir. Hareket azaltma açıkken boyut geçişleri anlıktır. [Simgeli hücrelerdeki sayılar](src/styles/nomad.css) beyaz ve 21 px boyutundadır. Sol üstteki simgeye yer bırakır ve normal hücrelerle aynı yazı tipini, kalınlığı ve gölgeyi kullanır.

Önce [Camera](src/ui/board/Camera.ts), [NomadFraming](src/ui/board/NomadFraming.ts), [NomadLayout](src/ui/components/NomadLayout.ts), [GameController](src/app/GameController.ts) ve [NomadControls](src/ui/components/NomadControls.ts) dosyalarını incele. Merkez ve köşelerde ilk açılışı, yürürken yeniden boyutlandırmayı, teleport ve tünel geçişini, mini harita çerçevesini ve View Board'u kontrol et.

**6.4.5.3 tamamlandı.** [NomadFeedback](src/effects/NomadFeedback.ts) ve [NomadParticles](src/effects/NomadParticles.ts) efektleri hamle sonucuna ve yürüyüşte ziyaret edilen hücreye göre oynatır. Hareket azaltma açıkken sayılar, düşük enerji rengi ve yön bilgisi korunur. Efektler yeni bir girdi kilidi oluşturmaz.

- Kristal parlayarak toplanır. Enerji kazandırdıysa turkuaz parçacıklar göstergeye ulaşır. Depoda iki birim yer kaldığında kazanım +2 olur. Dolu depoda kristal sayılır ve enerji aktarımı yapılmaz.
- Kamp kurulduğunda ateş tutuşur, her dolumda parlar ve rezerv bitince dumanla söner.
- `Outcome.energy` gerçek harcamayı ve kazanımı ayrı taşır. Gösterge harcamayı kehribar, kazanımı yeşil gösterir. Chord ile açılan komşulardan enerji çubuğuna yeşil parçacıklar gider. Alan darsa sayılar kısa süreliğine Stamina etiketinin yerini alır.
- Rüzgâr değiştiğinde ok kısa yoldan döner, tahta üzerinde yeni yönde çizgiler geçer ve atkı savrulur.
- 2–3 enerjide gösterge 1110 ms aralıkla nabız atar. Son enerjide aralık 710 ms'ye düşer. Tur bitince nabız durur.

### Ertelenen işlerin sınırları

- **6.3** · Fuzzy Investigation tüm zorluklar, Worn Path ve Watchtower Hard/Nightmare, Sandstorm yalnız Nightmare için düşünüldü. Kurallar ve eşikler [TODO](docs/TODO.md) içinde. Bunları mevcut oyun anlatımına ekleme.
- **6.4.2** · Profilde bazı başarım sayaçları mevcut. Tam tur geçmişi ve zorluk bazlı Nomad istatistikleri henüz yok. Oyuncunun yarım bıraktığı veya yeniden başlattığı turun nasıl sayılacağı açık karar. Rapor tekrar açıldığında sonuç ikinci kez işlenmemeli.
- **6.4.4.5** · İlk karşılaşmada kısa ipucu, tek bildirim sırası, gizli bilgi vermeme, erken kapatma, Gameplay Tips ve Reset Tips önerildi. Bugünkü tooltip ve geri bildirim sistemi çalışıyor. Yeni ipucu servisi ve tercihleri henüz eklenmedi. İleride uygulanırsa hangi olayların mevcut [EventBus](src/core/EventBus.ts) ile algılanabildiğini kontrol et. Sadece oyuncunun görebildiği bilgiyi kullan.

## 10. Doğrulama ve devam kontrolü

Menü yenilemesinde `npm run build`, `npm test` (197 test) ve `npm run test:qa -- effects modes difficulty gameplay` kapsamındaki dört tarayıcı paketi geçti. Zorluk ekranı 26 ekran ölçüsünde kontrol edildi. Sekiz mod ve zorluk birleşimi masaüstünde ve tablet emülasyonunda doğru tahtayı açtı. Fiziksel cihaz ve Tauri doğrulaması bekliyor.

**24 Aralık 2026'da Classic Chord, Nomad kamerası, avatar hareketleri ve görsel geri bildirimler sonrasında çalıştırılan kontroller**

| Kontrol | Sonuç |
| --- | --- |
| `npm test` | 21 dosyada 194 test geçti. [Keşif testleri](tests/nomad-expedition.test.ts) çoklu toplama, kapasite, harcama, kamp ve Chord kazanımını da kapsıyor. [Avatar](tests/nomad-avatar.test.ts) ve [geçiş](tests/nomad-warp.test.ts) testleri hareketleri, süreleri, hedefteki boyutu ve kısa rotadan tünele girişi kontrol ediyor. |
| `npm run test:guide` | TypeScript ve Vite üretim derlemesi başarılı. 4 tarayıcı testi geçti. |
| Rehber kapsamı | Her birinde 128 adım olmak üzere 2 masaüstü ve 7 dokunmatik ekran ölçüsü. Ayrıca klavye, erişilebilirlik, senaryo temizliği, yön değişimi, tekrar oynatma ve her iki modda ilk hücre açılışı. |
| Nomad kamera | Üretim derlemesinde geçici Chrome testleriyle dört zorlukta masaüstü ve mobil zoom, merkez ve köşede ilk açılış, mini harita, hareket azaltma, manuel seçim, Fit, mobil yön değişimi, yürüyüş sırasında pencere boyutu değişimi ve teleport doğrulandı. |
| Nomad avatar | Geçici Chrome testlerinde önizlemenin Hard tahtalarıyla bekleme, yürüyüş, dönüş, numaralı ve boş hücrelere sıçrama, hızlı giriş, mobil yön değişimi, hareket azaltma, Fit, bayrak, Insight, teleport, yeniden başlatma ve menüye dönüş kontrol edildi. |
| Yürüyüş boyutu ve sayılar | Chrome'da tek ve çok adımlı yürüyüşler, sayılı ve boş hedefler, eşya toplama, köşeler, mobil yön değişimi, hareket azaltma ve tünele kesintisiz giriş kontrol edildi. 3,5× yakınlaştırmada tünel, kamp, kristal, kalkan ve mıknatıs üzerindeki sayılar incelendi. |
| Teleport ve Tunnel | Üretim derlemesinde geçici Chrome testleriyle iki uçtaki efektler, kameranın doğrudan hedefe geçişi, tünele yürüyerek giriş, geri dönüş, tahta kenarları, geçiş sırasında yön değişimi, hareket azaltma, art arda giriş ve yeniden başlatma kontrol edildi. |
| İlk yerleşme | Üretim derlemesinde geçici Chrome testleriyle merkez, dört köşe, tünel üzerinde başlangıç, erken yürüyüş ve ışınlanma, hareket azaltma ve yeniden başlatma kontrol edildi. |
| Görsel geri bildirimler | Geçici Chrome testleriyle masaüstü ve iki mobil yönde kristal, kamp, Chord, rüzgâr, düşük enerji, hareket azaltma, ekran döndürme ve yeniden başlatma kontrol edildi. Nightmare'da 35 adımlık rotada iki kristal ve son kamp dolumu ile −35 ve +11 ayrı gösterildi. |

**6.4.6.1–4** · [Toplu test raporu](docs/performance.md) ilk taramayı içerir. Birim ve rehber testleri, 40.000 tahta ve 800 simülasyon, 31 ölçüde 248 oyun görünümü, oynanış, 100 yeniden başlatma ve Windows Tauri kontrolleri çalıştırıldı. Gerçek telefon ve tabletlerde doğrulama ve NSIS kurulumu yapılmadı.

**6.4.6.5.1** · `npm run test:qa -- hover` kısa ve uzun rotaları üçer kez ölçer. [StaminaMeter](src/ui/components/StaminaMeter.ts) dolumu [NomadFeedback](src/effects/NomadFeedback.ts) üzerinden takip ediyor. [RoutePreview](src/ui/board/RoutePreview.ts) mevcut çizgileri kullanıyor ve [RouteSummary](src/ui/components/RouteSummary.ts) değişen metinleri yerinde güncelliyor. İkinci adımda sürekli önizleme iki rota grubunda da 59,95 FPS'ye ulaştı. 194 birim, 4 rehber ve 27 performans senaryosu geçti.

**Mobil mini harita** · [NomadNavigation](src/ui/board/NomadNavigation.ts) yalnızca sürükleme sırasında iptal edilebilir `touchmove` olayının varsayılan davranışını engelliyor. Chrome dokunma emülasyonunda ilk dokunuşla açılma 10/25'ten 25/25'e çıktı. Windows Tauri ve WebView2 dokunma emülasyonu geçti. Fiziksel telefon doğrulaması bekliyor.

**6.4.6.5.2** · [Efekt testi](tests/browser/qa/feedback.mjs) üst üste binen kristal, kamp, rüzgâr ve enerji animasyonlarında yeniden kullanım, fazla öğelerin bırakılması ve iptali denetliyor. [Havuzlar](src/effects/Burst.ts) turla birlikte bırakılır. Bildirim boyutlarını CSS değişkenleriyle aktar. `#app:has(...) .toast` seçicileri, parçacık eklenip çıkarıldığında tüm tahta için stil hesaplamasına yol açtı. [Raporda](docs/performance.md) aynı 27 senaryonun sonuçları ve ilk çizimde kalan GPU maliyeti var. Testler için `npm run test:qa -- performance hover feedback` kullanabilirsin.

**Denge yorumu.** [Ölçüm raporunda](docs/nomad-balance.md) 40.000 üretilen tahtada erişilemeyen güvenli hücre bulunmadı. Mayınları bilen bot Nightmare'da Chord olmadan 33/100, Chord ile 100/100 tamamladı. Bu oran gerçek oyuncu kazanma olasılığı olarak yorumlanamaz. Yeni mekaniklerden sonra aynı tohumlarla ölçüm ve gerçek oyuncu testi yapılması önerildi.

| Değişen alan | Öncelikli doğrulama |
| --- | --- |
| Ortak oyun kuralları | `tests/game.test.ts`, `tests/classic.test.ts`, `tests/nomad.test.ts` ve `tests/lifecycle.test.ts`. İlk açılış, bayrak, Chord, Insight, yeniden başlatma ve menüye çıkış. |
| Nomad rota ve kamera | `tests/nomad-navigation.test.ts`, `tests/nomad-expedition.test.ts`, `tests/nomad-desktop.test.ts` ve `tests/nomad-portrait.test.ts`. Landscape dahil gerçek görünümü ayrıca aç. |
| Özet, başarımlar, kayıtlar | `tests/nomad-summary.test.ts`, `tests/nomad-achievements.test.ts` ve `tests/profile.test.ts`. Çoklu ödül, View Board dönüşü ve eski profil uyumu. |
| How to Play | `tests/guide*.test.ts`, `tests/nomad-guide-examples.test.ts`, `tests/cell-reveal.test.ts` ve `npm run test:guide`. |
| Stil ve SVG | `tests/icons.test.ts` ve `tests/viewports.test.ts`. Uzun metin, küçük ekran, sayaç kayması, görünüm değişimi ve normal / Dev Mode karşılaştırması. |

Bir aşama tamamlandığında en üstteki son durum tablosunu, ilgili kuralı, yol haritasını ve gerçekten çalıştırılan testleri güncelle. Ertelenen ayrıntıları TODO'da, teknik uygulama ilkelerini mimari rehberinde tut. Yeni konuşmanın ilerleyebilmesi için kararları ve açık soruları burada kısa biçimde koru.

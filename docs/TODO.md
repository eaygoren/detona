# Detona - Mekanik Fikirleri

Aşağıdaki mekanikler henüz implement edilmedi. İleride değerlendirilecek fikirler.

----------

## Oynanış Geliştirmeleri
> **Bombanın radius'u farklı boyutlarda olabilir (2x2, 3x3 gibi)**

## Tur 1

### Echo (Yankı) 🪞
Tıkladığın hücrenin tahtadaki simetrik karşılığı da otomatik açılır (merkeze göre ayna). Her tıklama aslında iki tıklama — hesaplayarak oynamak zorundasın.

### Gravity (Yerçekimi) ⬇️
Her X hamlede tüm mayınlar sütunlarında en alta "düşer". Sayılar yeniden hesaplanır. Üstten açmak avantajlı olur ama timing kritik.

### Blackout (Karartma) 🌑
Her 10 hamlede açılmış sayılar 3 hamle kaybolur. O sürede tamamen hafızana güvenirsin.

### Parasite (Parazit) 🦠
İstemeden toplanan hücre. Bir sonraki açtığın güvenli hücreyi mayına çevirir (o seferlik ölmezsin ama hücre kapanır). Gelecek hamlelerin riskini artırır.

### Tether (Bağ) 🔗
Rastgele hücre çiftleri birbirine bağlı. Birini açınca diğeri de açılır. Hidden haldeyken aynı renk border ipucu verir. Flood fill zincirleme tetikleyebilir.

### Fog of War (Sis) 🌫️
Sadece son tıkladığın hücrenin belirli bir yarıçapındaki (4-5 hücre) açılmış hücreler görünür. Geri kalanı karanlık. Tahtanın tamamını aynı anda göremezsin.

### ~~Debt (Borç)~~ → Insight (İçgörü) 👁️ ✅ IMPLEMENTED
Orta tıkla hidden hücreyi "insight" ile aç. Mayınsa auto-flag, güvenliyse normal reveal + flood fill. Her kullanımda tahtaya +1 rastgele mayın eklenir. Oyun başında preset'e göre verilir (small/medium: 1, large: 2, massive: 3). Animasyon süresince input kilitlenir.

---

## Tur 2

### Tremor (Sarsıntı) 🫨
Her mayına tıklandığında (shield kurtarsa bile) rastgele 3-4 hidden hücrenin sayıları 1 artar veya azalır (gösterilmez, sadece açınca fark edersin). Gerçek bilgiye güvenemezsin.

### Phantom Mine (Hayalet Mayın) 👻
Her 8 hamlede normalde güvenli hücreler 1 turluğuna mayın gibi davranır. O turda açarsan ölürsün ama bir sonraki turda güvenli. Komşu sayılarını da etkiler.

### Fuse (Fitil) 🧨
Board'da rastgele 2-3 hücre "fuse" olarak işaretli (hidden haldeyken kırmızı nokta). Açılmadığı her 5 hamlede yarıçapı 1 artar. Yarıçap 3'e ulaşırsa patlar ve o alandaki her şeyi açar (mayın dahil = game over). Açarsan etkisizleşir.

### Polarity (Kutupluluk) 🔴🔵
Her hücre rastgele kırmızı veya mavi kutuplu (hidden haldeyken köşesinde küçük nokta). Aynı renk komşuları art arda açarsan combo bonusu (+1s, +2s, +3s...). Farklı renk açarsan combo kırılır.

### Mimic (Taklitçi) 🎭
1-2 hücre güvenli gibi görünür — açınca sayı gösterir, flood fill bile çalışır — ama aslında gizli mayın. 3 hamle sonra kendini gösterir, etrafındaki sayıları bozar ve mini countdown (10sn) başlatır.

### Siphon (Emici) 🕳️
Toplanabilir hücre. Topladığında bir sonraki mayın seni öldürmek yerine komşu hidden hücrelerin hepsini flagler (doğru yanlış farketmez). Hem kurtarır hem kaos yaratır.

### Anchor (Çapa) ⚓
Açtığın bir hücreye sağ tıkla + shift ile "anchor" koyabilirsin (oyun başına 1-2 hak). 3x3 alanına moving mine giremez, tremor/phantom etkilemez. Güvenli bir ada yaratırsın.

### Glitch Cell (Bozuk Hücre) ⚡
Board'da 2-3 hücre açıldığında rastgele bir efekt tetikler: +5s, -5s, fazladan shield, moving mine dondurma, 3x3 reveal... Ne olacağını bilemezsin.

---

## Tur 3

### Mutation Zone (Mutasyon Bölgesi) 🧬 ✅ IMPLEMENTED
15 hamle sonra rastgele bir revealed hücre merkezli 3×3 alan aktifleşir. İçindeki sayılar "güvenli komşu sayısı" gösterir (mayın yerine). Her 5 hamlede +1 radius büyür (max 9×9). Yeşil tonlu sayılar, kesikli yeşil sınır ve yarı-saydam overlay ile gösterilir. Flood fill: adjacentSafe === totalNeighbors ise yayılır. Chord: normal adjacentMines ile çalışır. Sol tarafta 🧬 indicator.

### Prediction Window (Öngörü Penceresi) 🎲
Kısa süreliğine geleceği görürsün: moving mine nereye gidecek, fuse ne zaman patlayacak gibi. Oyuncu bu bilgiyle plan yapar.

### Trade System (Takas Sistemi) ⚖️
Oyuncu anlık trade yapar: "şunu ver, bunu al". Örneğin: süreye +5 saniye ekle (countdown'da -5) → 3 hücre reveal, veya 1 shield ver → 1 mine disable. Stratejik ekonomi yaratır.

### Rule Drift (Kural Kayması) 🌊
Oyun kuralları yavaş yavaş değişir ama aniden değil. İlk 20 hamle klasik, sonra köşegenler de sayılır, sonra bazı mine'lar çift sayılır. Oyuncu fark edip adapte olmak zorunda.

---

## Tur 4

### Ripple (Dalga) 🌊
Bir hücreyi açtığında açılma "dalga" şeklinde yayılır — anında değil, her 0.3 saniyede bir halka. Dalga yayılırken araya tıklayıp durdurabilirsin. Flood fill'i kontrol edilebilir yapar.

### Memory Lane (Hafıza Yolu) 🧠
Son 5 açtığın hücre arasında görünmez bir "yol" oluşur. Yol üzerindeki hidden hücreler hafif parlak görünür. Yolun üzerindeki mayını açarsan ölmezsin ama yol kırılır. Bilinçli rota çizmeyi ödüllendirir.

### Pressure (Basınç) 🫧
Her hücrenin gizli bir "basınç" değeri var (açılmamış komşu sayısı). Basınç 7+ olan hücreler kendi kendine açılır (auto-reveal). Kenardan temizlersen basınç artmaz ama ortadan açarsan zincirleme auto-reveal tehlikeli olur.

### Shadow (Gölge) 🖤
Her mayının bir "gölgesi" var — mayından 2 hücre uzakta, belirli bir yönde. Gölge hücresi açılınca normal görünür ama üzerinde küçük siyah nokta olur. Hangi yönde olduğunu bilmezsin ama yakında olduğunu bilirsin.

### Overload (Aşırı Yük) 🔋
Her power-up topladığında "charge" barı dolar. Bar dolunca (3 toplama sonra?) tüm power-up'lar 5 hamle devre dışı kalır — shield korumaz, magnet çalışmaz. Toplama sırasını düşünmek zorundasın.

### Decay (Çürüme) 🍂
Açılmış hücreler 20 hamle sonra "çürür" — sayıları kaybolur ve tekrar hidden gibi görünür (ama tıklanamaz). Tahtanın eskiyen kısımlarını hatırlaman gerekir. Blackout'tan farkı: kalıcı ve hücre bazlı.

### Sonar Ping 📍
Her 10 hamlede otomatik olarak tahtadaki en yakın mayının yönü (↑↓←→↗↘↙↖) HUD'da 2 saniye gösterilir. Tam konum değil, sadece yön. Pasif bilgi.

### Split (Bölünme) ✂️
Belirli hamle sayısından sonra tahta ortadan ikiye bölünür (dikey veya yatay). İki taraf bağımsız hale gelir — flood fill diğerine geçmez, sayılar sadece kendi tarafındaki komşuları sayar.

### Bounty (Ödül) 🎯
Oyun başında rastgele 3 hücre "bounty" olarak işaretlenir (hidden haldeyken altın köşe). Üçünü de açarsan bonus: +1 shield veya tüm moving mine'lar 10 hamle durur. Bounty hücreleri mayın yakınında yerleştirilir.

### Inversion (Ters Çevirme) 🔄
Toplanabilir nadir hücre. Kullanınca 5×5 alandaki mantık tersine döner: mayınlar güvenli, güvenli hücreler tehlikeli. 3 hamle sürer. Doğru zamanda kullanırsan mayın dolu bölgeyi güvenle temizlersin.

---

## Tur 5

### Heartbeat (Nabız) 💓
Tahta canlı. Mayınlara yakın hidden hücreler birkaç saniyede bir hafifçe "nabız atar" (subtle throb animasyonu). Mayına ne kadar yakınsa nabız o kadar hızlı. Hesaplama değil, gözlem — ekranı izleyerek mayın tahmin edersin. Real-time, turn-based değil.

### Tide (Gelgit) 🌊⬅️
Bir "su çizgisi" yavaşça tahtanın bir kenarından diğerine ilerler. Çizginin geçtiği hidden hücreler 3 saniye içinde otomatik açılır. Su gelmeden mayınları flag'lemen gerek. Su bir mayını açarsa = game over. Zamana karşı mekansal baskı.

### Scent Trail (Koku İzi) 👃
Mayınlar etraflarındaki hidden hücrelere "koku" bırakır. Mayın ne kadar uzun süredir aynı yerdeyse koku o kadar güçlü (ısı haritası gibi gradient). Moving mine'lar yer değiştirince eski yerlerinde soluk iz kalır. Mayınları izleyerek bulursun.

### Nomad Game Mode (Göçebe) 🧭 ✅ IMPLEMENTED
İlk hücreyi seçtikten sonra yalnızca avatarın komşularını açabilirsin. Açık bir hücreye dokununca oyun en az enerji harcayan yolu seçer. Maliyet eşitse daha kısa yolu kullanır. Kamera avatarı izler. Fare tekerleği veya − / + ile yakınlaştırabilirsin. Üç hücreden sonra görüş kademeli olarak azalır.

**Aktif alt mekanikler**
- **Tahta üretimi** tüm güvenli hücreleri yürüyerek ulaşılabilir tutar. Insight yeni mayın eklerken bu bağlantıyı, tünelleri ve güçlendirmeleri korur. Uygun yer yoksa mayın eklemez.
- **Stamina (⚡)** açık hücrelerde yürüdüğün her ücretli adımda 1 azalır. Son enerjini harcamadan önce oyun onay ister. Enerji tükenince tur biter. Bulunduğun hücrede Chord ile açılan her hücre 1 enerji kazandırır. Üst sınır başlangıç değerinin iki katıdır.
- **Tüneller (🕳️)** Easy ve Normal'da iki, Hard'da üç, Nightmare'da dört çift oluşturulur. Bir ucu keşfedilince diğer uç da açılır. Tünele yürümek normal hareket kurallarına tabidir. Geçiş ücretsizdir. Tüneldeyken aynı hücreye dokunarak karşıya geçebilir veya Chord düğmesiyle komşuları açabilirsin.
- **Fuzzy Zone (🎲)** içindeki sayılar bir eksik veya fazla olabilir. Chord görünen sayıyı kullandığı için risklidir. Mutation ile kesiştiğinde Mutation kuralları geçerlidir.
- **İz (👣)** son üç adımı gösterir. Geri yürümek ücretsizdir ve kullanılan kısmı siler. Tünel geçişi ve teleport izi sıfırlar.
- **Teleport** için T tuşu veya Teleport düğmesiyle hedef seçimini açabilirsin. Masaüstünde küçük haritadan da doğrudan seçim yapabilirsin. Başka bir açık hücreye ışınlanmak bir hak harcar.
- **Keşif** sırasında ilk üç halka aydınlıktır. Dördüncü ve beşinci halkalar kararır. Daha uzakta görülen yerler silüet olarak kalır. M tuşu veya büyütme düğmesiyle haritayı açabilirsin. Mobilde mini haritaya dokun. Büyük haritada hedef seçip Teleport ile onayla.
- **Rota önizlemesi** açık hücreye geldiğinde adım sayısını, enerji maliyetini ve ücretsiz adımları gösterir. Mobilde basılı tut, hedefi kaydır ve yürümek için bırak. Tahta dışında bırakarak iptal edebilirsin.

**4. aşamada eklenen mekanikler**

- **Energy Crystal** zorluk sırasıyla 2, 3, 5 ve 8 adet bulunur. Doğrudan açınca veya kristalin üzerine gidince tek seferde en fazla 5 enerji verir. Zincirleme açılışta kristal tahtada kalır.
- **Campfire** Easy'de 1, Normal ve Hard'da 2, Nightmare'da 3 kez kurulabilir. Kurulum 3 enerji harcar. Her dönüşte 6 birimlik rezervden en fazla 2 enerji verir. Kamptayken görüş bir halka genişler.
- **Wind** Normal'da 8, Hard'da 7, Nightmare'da 6 geçerli hamlede bir yön değiştirir. Rüzgâr yönünde 0, ters yönde 2, yan ve çapraz yönlerde 1 enerji harcanır. İzden dönüş ücretsiz kalır.

#### 6.3 — Planlanan Nomad mekanikleri

Bu dört mekanik henüz oyunda yok. Uygulama ertelendi. 6.4 çalışmaları mevcut oyun kurallarını temel alacak.

- [ ] **6.3.1 · Fuzzy Investigation — Tüm zorluklar**
  - Oyuncu, üzerinde bulunduğu veya komşu olduğu açık bir Fuzzy hücresini 1 Insight hakkıyla doğrulayabilsin. Enerji harcanmasın, avatar hareket etmesin ve yeni mayın eklenmesin.
  - Tur boyunca gerçek sayı gösterilsin ve Chord bu sayıyı kullansın. Çevredeki mayınlar değişirse sayı güncellensin. Mutation ile kesiştiğinde Mutation önceliğini korusun.
  - Doğrulanmış hücreye küçük, turkuaz bir onay işareti ekle.

- [ ] **6.3.2 · Worn Path — Hard ve Nightmare**
  - Aynı hücreye yapılan ücretli yürüyüşleri say. Hard'da 3., Nightmare'da 4. ücretli girişten sonraki tüm girişler rüzgâra karşı bile ücretsiz olsun.
  - Yeni hücre açmak, Trail üzerinden dönmek, rüzgârla ücretsiz yürümek, ışınlanmak ve tünelden geçmek sayacı artırmasın.
  - İkinci geçişte hafif bir iz göster. Tamamlanmış komşu patikaları tahta ve mini haritada altın kahverengi çizgilerle bağla. Turkuaz Trail ve hücre sayıları okunaklı kalsın.
  - Rota seçimi, önizleme ve yürüyüş aynı adım maliyetini kullansın.

- [ ] **6.3.3 · Watchtower — Hard ve Nightmare**
  - Hard'da 2, Nightmare'da 4 gizli kuleyi farklı bölgelere, başlangıçtan ve birbirlerinden uzağa yerleştir.
  - Zincirleme açılış kuleyi görünür kılsın. Avatar kuleye ulaştığında ek enerji harcamadan etkinleştirsin.
  - Kulenin çevresindeki 4 hücrelik yarıçapta sis tur sonuna kadar kalksın. Kapalı hücreler kapalı kalsın. Kuleyi ve görüş alanını mini haritada göster.

- [ ] **6.3.4 · Sandstorm — Yalnızca Nightmare**
  - Döngüyü gerçek zamana bağlı olmadan 15–21 normal hamle, 3 uyarı hamlesi ve 4 fırtına hamlesi olarak tekrarla.
  - Fırtınada tam görüş yarıçapı 1 hücreye insin, Campfire üzerinde 2 hücre olsun. Etkin kulelerin görüşü ve mini haritadaki keşif geçmişi korunsun.
  - Wind ve enerji maliyetleri aynı kalsın. Uyarıyı kenarlarda başlat. Hafif kehribar tonu ve rüzgâr yönünde ince kum parçacıkları kullan. Sayıları ve işaretleri görünür tut, etkiyi yumuşakça bitir.

- [ ] **6.3.5 · Denge ve performans**
  - Mekanikleri ekledikten sonra [6.1 denge ölçümlerini](nomad-balance.md) aynı tahtalarla tekrarla. Ücretsiz geçişleri, görüş alanlarının kesişimini ve rota tahminlerini kontrol et. Classic ve diğer zorlukların mevcut davranışını doğrula.

#### 6.4.2 — Nomad kalıcı istatistikleri (ertelendi)

6.4.1'deki Expedition Summary yalnızca o turun sonuçlarını gösteriyor. Aşağıdaki işler sonraya bırakıldı.

- [ ] Easy, Normal, Hard ve Nightmare için Nomad kayıtlarını ayrı tut. Classic istatistiklerini ve mevcut başarımları koru.
- [ ] Oynanan ve kazanılan tur sayılarını, kazanma oranını ve en iyi galibiyet süresini takip et. Enerji tükenmesiyle biten turları ayrıca say.
- [ ] Yürünen toplam adım sayısını, toplanan kristalleri ve kurulan kampları kaydet.
- [ ] Tur sonucunu yalnızca bir kez işle. Tahtayı incelemek veya özeti tekrar açmak sayaçları değiştirmesin. Yarım bırakılan ve yeniden başlatılan turların nasıl sayılacağını uygulama öncesinde netleştir.
- [ ] Mevcut kayıtları veri kaybı olmadan güncelle. Oyunu kapatıp açma ve profil sıfırlama senaryolarını test et.

Classic ve Nomad verilerini gösterecek ortak Statistics ekranını ayrı bir çalışma olarak değerlendir.

#### 6.4.4.5 — Nomad oyun içi ipuçları (Contextual Hints, ertelendi)

Oyuncu bir mekanikle ilk kez karşılaştığında nasıl çalıştığını kısaca anlat. İlk sürümü yalnızca Nomad için planla. Classic ve Nomad oyun kurallarını koru.

- [ ] **6.4.4.5.1 · İlk karşılaşmalar**
  - İlk yürüyüşte açık hücrelerde ilerlemenin stamina harcayabileceğini, ilk Trail oluştuğunda izden dönüşün ücretsiz olduğunu anlat.
  - İlk görünür Energy Crystal için üzerine giderek enerji kazanmayı, ilk açık Tunnel için girişe yürüyerek ücretsiz geçişi açıkla.
  - İlk Chord fırsatında hareket etmeden hücre açıp stamina kazanılabildiğini anlat. Bayrakların doğruluğu hakkında bilgi verme.
  - İlk Wind etkisinde rüzgâr yönündeki ücretsiz adımları, Fuzzy Zone'da kehribar renkli sayıların bir eksik veya fazla olabileceğini, Mutation Zone'da yeşil sayıların güvenli komşuları gösterdiğini açıkla.
  - Stamina ilk kez azaldığında kristal, kamp ve Chord ile enerji kazanma yollarını hatırlat.

- [ ] **6.4.4.5.2 · Görünüm**
  - Mevcut SVG ikonlarını ve renk paletini kullan. İpucu hafif bir animasyonla görünsün, yaklaşık 4 saniye sonra kapansın. Tıklayarak veya dokunarak erken kapatılabilsin.
  - Masaüstü, dikey ve yatay mobil görünümlerde tahtayı ve kontrolleri açıkta bırak.

- [ ] **6.4.4.5.3 · Gösterim sırası**
  - Her ipucunu profil başına bir kez göster. Aynı anda tek ipucu göster, başarım bildirimleriyle çakışmayı önle.
  - Sırası geldiğinde geçerliliğini yitiren ipuçlarını atla. Oyunu durdurma, girdileri kilitleme ve gizli hücreler hakkında bilgi verme.

- [ ] **6.4.4.5.4 · Settings**
  - Gameplay Tips ile ipuçlarını açıp kapat. Reset Tips yalnızca görülmüş ipuçlarını sıfırlasın. Tercihi ve gösterim geçmişini profil kaydında sakla.

- [ ] **6.4.4.5.5 · Mimari ve testler**
  - Mevcut oyun olaylarını dinleyen ayrı bir servis kullan. Gösterim kararlarını arayüzden ayır ve tur kapandığında bekleyen bildirimleri temizle.
  - Tek seferlik gösterimi, bildirim sırasını, kayıt ve sıfırlamayı, ekran dönüşünü ve Classic'te ipucu çıkmadığını test et.

#### 6.4.6.5.2 — Nomad efektlerinin ilk çizim maliyeti

- [x] **6.4.6.5.2.1 · Efekt bazında GPU maliyetini ölç**
  - [GPU analizinde](performance.md) ilk yürüyüşte üç ayrı gecikme görüldü. Başarım bildirimi yürüyüşün başında, kamp simgesi yolun ortasında, enerji çubuğu ve rüzgâr oku varışta etkili oldu. Efektler yalnızca test sırasında kapatıldı.

- [x] **6.4.6.5.2.2 · Enerji çubuğu ve rüzgâr okunun parlamasını optimize et**
  - Nomad göstergeleri sabit ışık katmanlarının opaklığını ve ölçeğini değiştiriyor. Çubuğun 425 ms parlaması, okun 415 ms dönüşü ve 420 ms vurgusu korundu.
  - [Karşılaştırma](performance.md) eski filtreleri, katmanları tek tek ve birlikte ölçüyor. Masaüstü ve iki mobil yönde oyun boyutunda ve büyütülmüş görüntüler incelendi.

- [x] **6.4.6.5.2.3 · İlk kamp başarımı bildiriminin çizim maliyetini azalt**
  - Yeni profilde [ilk 800 ms içindeki en uzun karenin medyanı](performance.md) 277,7 ms'den 62,5 ms'ye düştü. Başarımı önceden kazanmış profilde 62,6 ms ölçüldü.
  - Nomad'da bildirim katmanı ekrana sabitlendi. Kazanım anı, kayma, opaklık ve dört saniyelik süre korundu.

- [x] **6.4.6.5.2.4 · Kamp simgesinin ilk çizimini optimize et**
  - [Karşılaştırmada](performance.md) iki odun için ortak SVG deseni kullanınca kampa yaklaşırken en uzun karenin medyanı 222,2 ms'den 62,4 ms'ye düştü. Ateş, gölge ve tükenme 1×, 2,2× ve 3,5× yakınlaştırmada kontrol edildi.

- [x] **6.4.6.5.2.5 · Performans ve görsel regresyon testlerini tekrarla**
  - [GPU testi](../tests/browser/qa/gpu.mjs) `GPU_MATRIX=1` ile Nomad Nightmare'da yeni ve mevcut profilleri masaüstünde ve dokunma emülasyonunda ayrı ölçüyor. [Raporda](performance.md) 35 adımlık rota, görsel karşılaştırma, zamanlama, açılış ve bellek sonuçları var.
  - İlk geçişte 58 FPS ve tekrarlarda 60 FPS hedefleri aşıldı. 24 tekrarda en uzun kare 34,8 ms oldu.
  - [ ] **Açık hedef** İlk yürüyüşte tüm kareler 50 ms altında kalmalı. En kötü kare masaüstünde 83,4 ms, mobil emülasyonda 118,1 ms oldu. Güncel Tauri testi için Cargo gerekli.

### Resonance (Rezonans) 🔔
Her mayının gizli bir "frekansı" var (1-3). Aynı frekanstaki mayınlar bağlı: birini flag'lersen aynı frekanstakilerin hepsi 1 saniyeliğine parlar. Ama birine basarsan aynı frekanstakiler de patlar. Grupları keşfetmek hem ödül hem risk.

### Layered Board (Katmanlı Tahta) 📚
Tahtanın 2 katmanı var: yüzey ve yeraltı. Sayılar iki katmanın toplam mayınlarını gösterir. Shift+click ile yeraltına geçersin. İki katmanı da temizlemen gerekir. Aynı sayı iki farklı anlama gelebilir.

### Symbiosis (Simbiyoz) 🪢
Tek büyük tahta yerine yan yana iki küçük tahta. A'da bir hücreyi açmak B'deki ayna hücreyi otomatik flag'ler, B'de açmak A'dakileri flag'ler. İki tahtayı eş zamanlı çözersin. Birindeki hata diğerini bozar.

### Voltage (Voltaj) ⚡🔌
Açılan hücreler arasında "akım" akar. Akım en az dirençli yoldan gider (en az mayın komşusu olan hücreler). Akım bir mayına ulaşırsa mayını devre dışı bırakır. Ama çok hızlı açarsan aşırı yüklenme olur ve rastgele hücreler açılır. Açma hızını kontrol etmek zorundasın.

---

## Menü yenilemesi

**Kaldığımız yer** — B+C Hibrit tasarımıyla ana menüden oyun başlangıcına kadar olan akış tamamlandı. Diğer ekranlar için önce masaüstü, telefon ve tablet önizlemelerini karşılaştırıp tasarımı birlikte seçelim.

- [x] **Ana menü** — Start Game dalgaları, büyütülmüş SVG simgeler ve yeni butonlar.
- [x] **Select Mode** — Classic için Gün batımı ve Kor kıvılcımları, Nomad için kar, yıldızlar, göz kırpma ve pelerin hareketi.
- [x] **Select Difficulty** — Dört Diyar tasarımı uygulandı. Easy'de parçacık yok. Normal'da kar ve rüzgâr, Hard'da sallanan köprü ve kanyon tozu, Nightmare'de volkanik korlar var. Hard'daki martılar kaldırıldı. Tahta boyutu solda, ayraç ortada, mayın simgesi ve sayı sağda.
- [ ] **Önerilen sonraki adım** — How to Play için alternatifler hazırla. Classic ve Nomad sayfalarını, gezinmeyi ve animasyonlu örnekleri koru.
- [ ] **Kalan menüler** — Achievements, Settings ve Credits ekranlarını, ardından çıkış ve veri silme onaylarını aynı görsel dille ele al.
- [ ] **Son kontroller** — Fare, klavye, dokunma, ekran yönü ve Effects kapalı durumunu kontrol et. Fiziksel cihaz ve Tauri doğrulamalarını tamamla.
- [ ] **Sürüm** — UI çalışmaları bitince görsel yenilemeler için `0.1.0` → `0.1.1` önerisini kullanıcıyla değerlendir.

## Oyunlar arası ortak çalışmalar

- [ ] **Black Hope Intro · Açılış sekansını diğer oyunlarda kullanma (ertelendi)**
  - Detona’nın [9,4 saniyelik açılışını](../src/ui/splash/SplashScreen.ts) siyah ekran, yıldızlar, yazı geçişi, karadelik animasyonu ve son kararmayla birlikte yeniden kullanılabilir hâle getir. Farklı ekran boyutlarına uyumu ve açılışı atlama seçeneğini koru.
  - Hedef oyun motorları netleşince web için bağımsız JavaScript modülünü ve diğer motorlar için aynı kaynaktan 4K MP4/WebM çıktısı üretmeyi değerlendir.

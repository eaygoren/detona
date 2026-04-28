# Detona - Mekanik Fikirleri

Aşağıdaki mekanikler henüz implement edilmedi. İleride değerlendirilecek fikirler.

----------

## Oynanış Geliştirmeleri
> **Bombanın radius'u farklı boyutlarda olabilir (2x2, 3x3 gibi)**

## Bilinen Buglar
> **Nomad Mode'da magnet alınca tıklanmıyor**

> **Countdownda mayına bastım ana menüye gidince gsap patladı (bir objenin tweeni kill edilmiyor)**

---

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
Tahtada bir avatarın var. Sadece avatarının bitişiğindeki hücreleri açabilirsin. Revealed hücrelere tıklayarak BFS pathfinding ile hareket edersin. Kamera avatar merkezli zoom'lu çalışır (mouse wheel ile 1.0x–3.5x). Fog of War: sadece 3 hücre yarıçapındaki hücreler görünür. Minimap ile genel tablo takip edilir. Minimap'e tıklayarak veya T tuşuyla teleport moduna geçip uzak noktalara atlanır (sınırlı charge). Chord reveal ile yeni hücreler açarak stamina kazanılır.

**Aktif Alt mekanikler:**
- **Stamina (⚡):** Her adım 1 stamina harcar. Stamina bitince game over. Chord reveal ile yeni açılan hücre başına +1 stamina kazanılır (maks: başlangıç × 2). HUD'da renkli gösterge (yeşil → turuncu → kırmızı).
- **Tunnel Portals (🕳️):** Board'da 2 çift portal. Flood fill veya reveal ile keşfedilir, partner otomatik açılır. Üstüne yürüyerek veya üstündeyken tıklayarak ışınlanma (stamina maliyeti yok). Geri dönüş için aynı portale tekrar tıklanabilir. Minimap'te renkli gösterilir.
- **Fuzzy Zone (🎲):** Rastgele kare alan, içindeki sayılar ±1 sapmalı gösterilir (amber arka plan). Chord burada riskli — fuzzy sayıya göre flag eşleşmesi yapılır. Mutation zone ile kesişirse mutation baskın: görsel overlay kesilir, mantık mutation'a tabi olur.
- **Trail (👣):** Son 3 adımın mavi noktalarla işaretlenir (yeni → eski: alpha 0.8 → 0.5 → 0.25). Trail hücrelerine geri yürümek stamina harcamaz. Tunnel/teleport kullanınca trail sıfırlanır.

**Planlanan Nomad alt mekanikleri:**

- **Serap (Mirage) 🏜️**

  - Fog of War'ın kenarındaki (tam görüş sınırında) bazı hidden hücreler sahte sayılarla açılmış gibi görünür. Yaklaştığında (2 hücre mesafe) illüzyon kırılır ve gerçek hali ortaya çıkar. Uzaktan gördüğün bilgiye körü körüne güvenemezsin — yaklaşıp doğrulamak zorundasın. Fog'un yarattığı belirsizliği bilgi katmanına taşır.

- **Rüzgar (Wind) 🌬️**

  - Her ~8 hamlede rastgele bir yön belirlenir (N/S/E/W), HUD'da ok ile gösterilir. O yöne doğru yürümek 0 stamina, ters yöne 2 stamina, yan yönler normal. Pathfinding kararlarını tamamen değiştirir — "kısa yol mu, rüzgar yönünde uzun ama ucuz yol mu?" ikilemi yaratır. Trail + Rüzgar kombinasyonu taktik derinlik katar.

- **Kamp Ateşi (Campfire) 🏕️**

  - Sınırlı charge (2-3). Bulunduğun hücreye kamp kurarsın. Kamp hücresine her döndüğünde: fog radius +1 (geçici), +2 stamina regen. Ama kamp kurmak 3 stamina harcar. Haritada stratejik "üs"ler yaratırsın — tunnel çıkışlarına veya tehlikeli bölgelerin girişine kamp kurmak oyunu değiştirir. Minimap'te ateş ikonu gösterilir.

- **Patika (Worn Path) 🛤️**

  - Bir hücrenin üzerinden 3+ kez geçersen kalıcı "yol" olur (trail'den farklı: kalıcı, sınırsız). Yol hücreleri 0 stamina. Oyun ilerledikçe kendi yol ağını inşa edersin. Trail geçici (son 3 adım), Patika kalıcı — birbirini tamamlar. Erken yatırım (stamina harcayarak gidip gel) geç oyunda karını verir. Minimap'te yol ağı çizgi olarak görünür.

- **Çığ (Avalanche) 🏔️**

  - Her 15 hamlede tahtanın rastgele bir kenarındaki (üst/alt/sol/sağ) en dış sıra/sütundaki hidden hücreler yok olur — reveal değil, tamamen silinir. Tahta yavaşça küçülür. Kenar hücrelerin komşu sayıları yeniden hesaplanır. Kenarları önce keşfetme baskısı yaratır ama kenarlar genelde mayın yoğun. Geç oyunda alan daralır, fog + küçülen tahta = klaustrofobik final. Silinen hücrede mayın varsa: kaçırdın ama ceza yok. Silinen hücre revealed ise: kayıp yok.

- **İkiz (Doppelganger) 👥**

  - 2 avatar kontrol edersin. Tab ile aktif avatar değişir. Her birinin ayrı stamina havuzu var ama fog paylaşımlı — iki avatarın görüş alanı birleşir. Biri ölürse (mayın) o avatar kaybolur, diğeriyle devam edersin. Pathfinding aktif avatara göre çalışır. Makas hareketi: biri kuzeyden, biri güneyden ilerler, ortada fog kapanır. Tunnel'ı biri keşfedip diğeri kullanabilir. Minimap'te iki farklı renk ikon.

- **Dalga Geçiş (Phase Shift) 🌀**

  - Her 12 hamlede fog tersine döner — 2 hamle boyunca mevcut görüş alanın karanlığa gömülür, normalde fog'da olan hücreler aydınlanır. Kısa bir pencerede ilerisini görürsün ama ayağının altını göremezsin. Rhythm oluşturur: "phase geliyor, pozisyon al → bak → ezberle → geri dön". Countdown HUD'da gösterilir. Phase sırasında hareket edebilirsin ama nereye bastığını göremezsin.

- **Yakıt Deposu (Fuel Cache) ⛽**

  - Tahtada gizli stamina depoları var (+3, +5, +8). Her zaman yüksek mayın yoğunluğuna yakın yerleştirilir (en az 2 komşu mayın olan hücrelerin bitişiğinde). Reveal edilince otomatik toplanır, flood fill ile de bulunabilir. Hidden haldeyken hiçbir ipucu yok. Tehlikeli bölgelere girmenin ödülü. Trail + Cache: trail ile güvenli geri dönüş planla, risk al, cache bul, geri çekil.

- **Karanlık Avcı (Shadow Stalker) 🐺**

  - Tahtada görünmez bir varlık. Her 5 hamlede senin son bilinen pozisyonuna 1 adım yaklaşır (BFS). Seni yakalayınca: stamina yarıya düşer + avcı yeni rastgele noktaya ışınlanır. Fog'da görünmez, ama 2 hücre mesafede hafif kırmızı titreşim ipucu verir. Tek yerde durmayı cezalandırır — sürekli hareket et, avcıyı arkanda bırak. Minimap'te avcının gerçek konumu gösterilmez, sadece "son tespit" noktası (görüş alanına girdiğinde güncellenir).

- **Hatıra Çürümesi (Memory Decay) 🧠**

  - Açtığın hücrelerin sayıları kalıcı değil. Reveal'dan 12 hamle sonra sayı solar ve "?" olur — hücre açık kalır ama bilgi kaybolur. Geri yürüyüp hücrenin fog radius'una girersen sayı yenilenir (12 hamle daha). Devamlı patrol döngüsü yaratır: keşfet → ilerle → geri dön, bilgileri tazele → tekrar ilerle. Fog mekansal sınır koyuyor, bu da zamansal sınır ekler. Chord reveal çürümüş hücrelerde çalışmaz (sayı bilinmiyor). Trail + Decay: trail ile geri dönüş ucuz, çürümeyi yenilemek için kullanırsın.

- **Kayma (Drift) 🧊**

  - Tahtada rastgele bölgeler "buzlu". Buz hücresine girince hareket yönünde kayarsın — buzlu olmayan hücreye veya kenara çarpana kadar durmazsın. Tüm kayma 1 stamina. Stratejik: uzun mesafe ucuz seyahat. Tehlikeli: fog'un arkasına kayabilirsin, hidden hücrelere doğru sürüklenirsin. Buz hücreleri revealed olunca hafif mavi tint. Pathfinding buz bölgelerini hesaba katar — "3 adım normal (3 stamina) mı, yoksa 1 adım buz (1 stamina, ama nereye varacağın belirsiz) mi?"

- **Totem 🗿**

  - Tahtada 3 gizli totem (tunnel gibi, flood fill/reveal ile keşfedilir). Her totem kalıcı pasif verir ama aktivasyon için üstüne yürümen gerek: Görüş Totemi (fog radius +1), Dayanıklılık Totemi (her 3. adım 0 stamina), Hakikat Totemi (avatar'ın 2 hücre yakınındaki fuzzy sayılar doğru gösterilir). Üçünü de bulmak = güçlü ama tahtanın tamamını keşfetmen gerek. Minimap'te keşfedilen totemler ikon olarak gösterilir. Oyuna uzun vadeli hedef ve keşif motivasyonu ekler.

- **Hasat (Harvest) 🌾**

  - Görüş alanındaki açık hücreler zaman içinde kaynak üretir (her 8 hamlede rastgele biri filizlenir). Üzerinden geçerek toplarsın: 🟢 Yeşil = +2 stamina, 🔵 Mavi = +1 teleport charge, 🟡 Altın = fog radius +1 (5 hamle geçici). Toplanmazsa 5 hamlede solar. "Keşfet → arkanda kaynaklar çıkar → geri dön topla → tekrar ilerle" döngüsü yaratır. Trail ile geri dönüş ucuz olduğundan trail + hasat doğal sinerji. Geç oyunda kaynak yönetimi derinleşir.

### Resonance (Rezonans) 🔔
Her mayının gizli bir "frekansı" var (1-3). Aynı frekanstaki mayınlar bağlı: birini flag'lersen aynı frekanstakilerin hepsi 1 saniyeliğine parlar. Ama birine basarsan aynı frekanstakiler de patlar. Grupları keşfetmek hem ödül hem risk.

### Layered Board (Katmanlı Tahta) 📚
Tahtanın 2 katmanı var: yüzey ve yeraltı. Sayılar iki katmanın toplam mayınlarını gösterir. Shift+click ile yeraltına geçersin. İki katmanı da temizlemen gerekir. Aynı sayı iki farklı anlama gelebilir.

### Symbiosis (Simbiyoz) 🪢
Tek büyük tahta yerine yan yana iki küçük tahta. A'da bir hücreyi açmak B'deki ayna hücreyi otomatik flag'ler, B'de açmak A'dakileri flag'ler. İki tahtayı eş zamanlı çözersin. Birindeki hata diğerini bozar.

### Voltage (Voltaj) ⚡🔌
Açılan hücreler arasında "akım" akar. Akım en az dirençli yoldan gider (en az mayın komşusu olan hücreler). Akım bir mayına ulaşırsa mayını devre dışı bırakır. Ama çok hızlı açarsan aşırı yüklenme olur ve rastgele hücreler açılır. Açma hızını kontrol etmek zorundasın.
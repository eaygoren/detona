# Detona - Mekanik Fikirleri

Aşağıdaki mekanikler henüz implement edilmedi. İleride değerlendirilecek fikirler.

----------

> **Achivement'lar eklenecek.**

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

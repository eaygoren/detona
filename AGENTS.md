# Detona sürüm hatırlatmaları

- Güncel sürümü `package.json` dosyasından oku. Yalnızca üç sayısal bileşenli `X.Y.Z` biçimini kullan. Dördüncü bileşen veya ön sürüm etiketi ekleme.
- Sürüm artışı gerektiren her işi tamamladığında son yanıtta kullanıcıya mevcut sürümü, önerilen sürümü ve kısa gerekçesini Türkçe hatırlat.
  - **Yama** (`X.Y.Z → X.Y.(Z+1)`) için hata düzeltmelerini, küçük görsel iyileştirmeleri ve mevcut işlevlerin performans iyileştirmelerini değerlendir.
  - **Özellik** (`X.Y.Z → X.(Y+1).0`) için yeni özellikleri, oyun modlarını ve önemli oynanış değişikliklerini değerlendir.
- Aynı işte iki tür değişiklik de varsa tek bir özellik sürümü öner. Yalnızca planlama, belge veya TODO güncellemeleri için sürüm artışı önerme.
- Sürümü yalnızca kullanıcı istediğinde veya öneriyi onayladığında değiştir. İstenen sürüm güncellemesinden sonra uygulanan sürümü bildir.

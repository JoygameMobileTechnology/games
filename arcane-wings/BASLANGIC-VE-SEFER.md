# Arcane Wings · Oyuncu başlangıcı ve sefer

Normal oyun [Sefer](https://joygamemobiletechnology.github.io/games/arcane-wings/#sefer) kaydını kullanır. Yeni oyuncu **1. etapta, Kolay modda, tek binek ve tek açık takım yuvasıyla** başlar. Eski bir seferi olan oyuncu ilerlemesini korur. İlk oturumu yeniden görmek için ayrı bir tarayıcı profili kullanılabilir.

## İlk oturum

| An | Oyuncunun gördüğü ve aldığı |
| --- | --- |
| İlk açılış | Deniz üzerinde 1. seviye Köz Yeleli Grifon. Rütbe Acemi I. 150 mana, 0 altın, 0 kristal, 0 şöhret. Binicinin mavi takımı henüz bonus vermez. Binek teçhizatı, yoldaş, tılsım, mentor ve iksir yok. |
| Uçuş | Bineğe dokununca, sürükleyince veya klavyeyle başlayınca 5 mana harcanır. Ekran açılırken mana harcanmaz. Otomatik ateş ve Alev Nefesi kullanılabilir. |
| 1. etap | 74 düşmandan en az 52’sini yen, ardından Leviathan’ı devir. Kalkanın tükenirse hedef yüzdesine ulaşmış olsan da uçuşu kaybedebilirsin. |
| İlk zafer | 500 altın, 1 kristal, 1 şöhret, 5 parşömen, 1 yıldız ve 1 binici çarkı hakkı. Uçuş altını ayrıca sayılır. Kaynak kayıtta 42 altın toplanmıştı. Aynı miktarı toplarsan toplamın 542 altın olur. |
| Akademi | İlk gün hediyesi 1.000 altın. Örnekteki bakiye hediyeyi alınca 1.542’ye çıkar. Mana 145/100 görünür. Başlangıç fazlası korunur, normal yenilenme 100’ün altında işler. |
| 2. etap | 174 düşmandan en az 122’sini yen. İlk Kolay zafer 520 altın, 1 kristal, 1 şöhret, 5 parşömen ve Yaprak Pelerini verir. |
| 3. etap sonrası | İki Rün Baykuşu birlikte uçar. Kuyruklu Yıldız Örtüsü ikinci yetenek düğmesini açar. Bir yoldaş kaydı iki kanadı temsil eder. |
| 5. yeni yıldız | Beş Kolay zaferle Acemi II olunur. Saldırı ve kalkan bonusu %1’den %3’e yükselir. Sınavlar açılır. |

**Yenilgi ve tekrar.** Uçuşta toplanan altın kalır. Yenilgi, aynı zorluğu tekrar bitirme veya sonuç ekranına ikinci kez dönme yeni yıldız ve ilk zafer ödülü vermez. Yeterli kristal varsa onarım için 5 saniye tanınır. İlk onarım 10, ikincisi 30 kristal tutar. Reklam akışı yoktur.

### Grifonun ilk atışı

Köz Yeleli Grifon, geliştirmesiz bir seferde her **160 ms**’de bir altı ışın atar. Ortadaki iki ışın düz gider. Diğer iki çift her iki yana 1,2° ve 4° açılır. Bineğin 280 oyun birimi önünde dış ışınların arasındaki mesafe, oyun alanı genişliğinin yaklaşık %14’üdür.

İlk etapta Acemi I ve ateş uyumu ile her ışın 2,424 hasar verir. Yalnızca ana atışla `imp` ve `needle` 7, `arrow` 8 isabette düşer. Burada tek tek isabetler sayılır. Aynı salvodan birkaç ışın hedefe değebilir.

**Yeşil küre** ana atışı 6 saniye boyunca iki kat hızlandırır. Standart grifon bu sürede 80 ms arayla 75 salvo atar. Her salvo yine altı ışındır. İkinci küre süreyi 6 saniyeye yeniler. Duraklatma ve lider geçişi süreyi tüketmez. Kalan süre uçuş sırasında sağ altta görünür.

Küre 5 kalkan puanı da yeniler. Baykuş ve Alev Nefesi kendi hızlarında çalışır. Uçuşta toplanan hız iksiriyle küre aynı anda etkinse ana atışta daha güçlü olan küre geçerlidir. Küre bittiğinde iksirin süresi kaldıysa %25 hız bonusu sürer.

### Binek saldırıları

**Akademi → Takım kartındaki binek → Binek bilgisi → Atışı izle** yoluyla 93 bineğin saldırısını izleyebilirsin. Oklarla kilitli bineklere de bakabilirsin. Önizleme mana harcamaz ve kuşandığın bineği değiştirmez. Gösterilen aralık, hız bonusları uygulanmadan önceki süredir.

Her bineğin atış biçimi ve isabet etkisi farklı bir ikili oluşturur. Element uyumu ve nefes yeteneği ayrıca hesaplanır.

| Binek | Ana saldırı | Nasıl kullanılır? |
| --- | --- | --- |
| Kül Yeleli Pegasus | Kül Mızrakları | Üç düşmanı aynı hatta yakalamaya çalış. İkinci ve üçüncü isabette hasar azalır. |
| Fırtına Atı | Gök Gürültüsü | Sık grupları hedefle. Yıldırım ilk isabetten sonra yakındaki iki düşmana sıçrar. |
| Kandil Ankası | Anka Koru | Bir küre çevreye hasar verir. Vurulan hedef hayatta kalırsa iki kez daha yanar. |
| Kırağı Turnası | Buz Saçağı | İğneler seferdeki sıradan düşmanları 0,85 saniye boyunca yarı hızda hareket ettirir. Liderler ve sınav hedefleri bunun yerine %14 ek hasar alır. |
| Bazalt Koçu | Magmanın Kalbi | Öndeki düşmana kaya fırlat. Kaya üçe ayrılıp arkadaki hedefleri vurabilir. |
| Gece Yarasası | Gece Sürüsü | Güdümlü yarasalar hedef düşünce başka bir düşman arar. |
| Bakır Tüylü Kuzgun | Bakır Tüy | Tüyler geri gelirken bineği düşmanın arkasına hizalayarak ikinci kez vur. |
| Mühür Yeleli Kimera | Üçlü Mühür | Solda kırağı, ortada kor, sağda şimşek aynı anda ilerler. |
| Kadim Ejder | Ejder Alevi | Alevi hedefin üzerinde tut veya yana süpürerek birden fazla hedefi yak. |

**Asa** ayrı bir mermi üretmez. Şafak, Alev ve Sarmaşık asaları seviye başına %1,2 temel hasar verir. Kalite ve pasifler diğer ekipmanlarla aynı şekilde işler. Alev Asası’nın eski atış hızı ve Sarmaşık Asası’nın eski kalkan bonusu hasara dönüştü. Mevcut parçaların seviyeleri, kaliteleri ve pasifleri korunur.

## Binici ve binek

Akademide alt sıradaki **şapka** Binici ekranını açar. Rütbe şartı yoktur. Takım kartındaki **bineğe** dokununca binek seçimi kaymadan tam ekran açılır. Burada eyer boştur. Çarpı veya geri düğmesiyle Akademiye dönersin.

- **Ekipman** ekranında büyücünün çevresinde altı yuva, altında kaydırılabilir çanta bulunur. Çantayı yuvaya göre filtreleyebilir, yeniliğe, kaliteye, seviyeye veya türe göre sıralayabilirsin. Bir parçaya dokunarak kuşandığın eşyayla karşılaştır. Kuşanınca önceki eşya çantaya döner. Çantadaki parçaları onay vererek altın karşılığında satabilirsin.
- **Özellikler** ekranında toplam bonuslar, pasiflerin koşulları ve hangi yuvalardan geldikleri görünür. Unvanına dokunarak şöhret ilerlemesini ve ödülleri görebilirsin.
- **Birleştir** ekranında bir ana parça ve aynı yuvaya ait aynı kalitede üç malzeme seç. Örneğin dört bronz pelerin bir gümüş pelerin eder. Renkleri farklı olabilir. Kuşandığın parçayı ana parça olarak seçebilirsin. Malzemeler çantadan gelir ve onaylayınca kalıcı olarak harcanır. Ana parça seviyesini ve pasiflerini korur, yeni bir rastgele pasif kazanır. Dört gümüş parçayla altın kaliteye ulaşabilirsin.

**Uçuş** önizlemesinde büyücüyü seçili binek ve varsa iki yoldaşıyla görürsün. Şapka, pelerin, asa ve çizmeler uçuşta da değişir. Pelerin hareketi dönüşlere ve rüzgâra bağlıdır. Binek, binici ve yoldaşların hareketleri ayrı hesaplanır.

### Eşyalar nereden gelir?

**Binici → Ekipman → Çark → Nereden eşya kazanırım?** yoluyla oyun içinde kaynaklara bakabilirsin.

| Kaynak | Ödül |
| --- | --- |
| Binici çarkı | Her takvim gününde bir ücretsiz çevirme. Önce bu hak kullanılır. Her çevirme altı yuvadan birine bir eşya verir. Bronz, gümüş ve altın olasılıkları sırasıyla 10/15, 4/15 ve 1/15. |
| Sefer zaferi | Tekrarlar dahil her zaferde bir çark hakkı birikir. Yenilgi ve sınavlar hak vermez. Sonuç ekranındaki çark düğmesiyle doğrudan çevirebilirsin. |
| İlk etap zaferleri | Aşağıdaki tablodaki altı yeşil parça kendi etabında birer kez bronz olarak verilir. Sonra çarkta ve rastgele ödüllerde de çıkabilir. |
| Bölüm sandıkları | Her bölgede 10, 20 ve 30 yıldızda sırasıyla bronz, gümüş ve altın eşya. |
| Düello | Her üç galibiyette bir lig yükselirsin. İlk yükselişte bronz, ikincide gümüş, kalan üçünde altın eşya. |
| Etkinlikler → Mühür Takası | 4 mühür karşılığında bir gümüş eşya. |
| Dükkân | Çırak paketi gümüş, Arşimag sandığı altın eşya içerir. Her paket oyun içi kristalle bir kez alınabilir. |

| Yuva | Mavi · başlangıçta kuşanılı | Kızıl · çantada hazır | Yeşil · ilk zaferde açılır |
| --- | --- | --- | --- |
| Şapka | Gökyüzü · hasar | Köz · atış hızı | Koru · kalkan · 4. etap |
| Pelerin | Yıldız · kalkan | Anka · hasar | Yaprak · toplama alanı · 2. etap |
| Asa | Şafak · hasar | Alev · hasar | Sarmaşık · hasar · 6. etap |
| Kolye | Pusula · toplama alanı | Yakut · hasar | Zümrüt · atış hızı · 8. etap |
| Kemer | Ufuk · kalkan | Kor · toplama alanı | Diken · hasar · 10. etap |
| Çizme | Rüzgâr · atış hızı | Ateş · kalkan | Yosun · toplama alanı · 12. etap |

### Seviye, kalite ve pasifler

Aynı eşyadan birden fazla kazanabilirsin. Her kopyanın seviyesi, kalitesi ve pasifleri ayrı kaydedilir. Mavi başlangıç takımı 0. seviyededir. Çantadaki kızıl parçalar ve yeni kazanılan eşyalar 1. seviyeden başlar. Renk, eşyanın görünümünü ve temel özelliğini belirler. Çerçeve kaliteyi gösterir.

- **Seviye** temel bonusu artırır. 10. seviyeye kadar her adım hedef seviyenin 100 katı altın tutar. 0’dan 10’a toplam 5.500 altın gerekir.
- **Kalite** pasif sayısını belirler. Bronz bir, gümüş iki, altın üç farklı pasif taşır. 10. seviyedeki altın parçayı sırasıyla 5, 10, 15, 20 ve 25 kristalle Elit I–V kademelerine çıkarabilirsin. Her kademe temel 10. seviye bonusunun %10’unu ekler.
- **Pasifler** kuşanılan 1. seviye ve üzeri parçalarda birlikte çalışır. Aynı etkiler tüm takımlarda toplanır. Kalkanın en az %90 veya %50’nin altında olmasına bağlı etkiler hasarı, alınan darbeyi ve bekleme süresini değiştirir. Ana atış ve yoldaş atışları için iki veya üç kat hasar şansı her mermide hesaplanır. Uçuş altını bonusu sadece uçuşta toplanan miktara uygulanır.

Eski kayıtlar yüklenirken yüzükler aynı özellikteki asalara dönüşür. Kuşanılan parçalar, seviyeler, elit kademeleri ve seçilmiş pasifler korunur. Önceden tamamlanmış etapların yeşil parçaları aktarılır. Yeni bir `#tam-guc` kaydı 18 parçanın tamamıyla Elit V seviyesinde başlar.

**Referansın sınırları.** Sonar’daki `AccessoryHandler`, `PanelAccesoryMerge` ve ekipman tabloları envanter, birleştirme ve pasiflere kaynak oldu. `SuperWheelRewardSheet` kalite ağırlıklarını, `PvPSeasonRewardSheet` sezon ödüllerini gösteriyor. Referansta normal etaplardan düzenli eşya çıktığı doğrulanmadı. Günlük hak, sefer zaferi başına çevirme, garantili yeşil parçalar, sandıklar, lig eşikleri ve fiyatlar Arcane Wings için belirlendi.

## Zorluk ve ilerleme

Her yeni etap Kolay açılır. Kazanmak bir sonraki etabı ve aynı etabın bir üst zorluğunu açar. 1. etabı Normal bitirmek, 2. etabın Normal kilidini açmaz. Harita, rekorlar, hızlı oyun ve uçuş öncesi kontrolü aynı kurala bağlıdır.

| Zorluk | Koşul | Mana | Hedef | 1. etap için gereken | İlk zaferde altın / kristal / şöhret / parşömen |
| --- | --- | ---: | ---: | ---: | ---: |
| Kolay | Etaba ulaş | 5 | %70 | 52 / 74 | 500 / 1 / 1 / 5 |
| Normal | Aynı etabı Kolay bitir | 6 | %80 | 69 / 86 | 670 / 2 / 1 / 5 |
| Zor | Aynı etabı Normal bitir | 7 | %85 | 85 / 99 | 840 / 4 / 1 / 5 |

Hedef sayısı yukarı yuvarlanır. Boss ve mini boss’lar bu sayıya eklenmez. Ayrı lider karşılaşmaları varsa hepsi kazanılmalıdır. Kolay ve Normal hedefleri 1945 ekranlarında görüldü. **Zor için %85, Arcane Wings’in mevcut kuralıdır.** Sağlanan kayıtlarda Zor yüzdesi doğrulanamadı.

### Erişim koşulları

| Koşul | Açılan özellik |
| --- | --- |
| 2. etaba ulaş | Günlük hediye |
| 3. etaba ulaş | Çırak paketi ayrıntısı. Satın alma ayrıca 3 yıldız ister. |
| 4. etaba ulaş | Yıldız yolu ve görevler |
| 5. etaba ulaş ve Acemi II ol | Etkinlikler |
| 5 toplam şöhret | Acemi II, Kuşatma, Kervan, Ustalık, Kule, Lider Arenası, Adalar, Turnuva ve Konsey |
| 15 toplam şöhret | Acemi III, Görünmezlik Pelerini ve Kraken Avı |
| 30 toplam şöhret | Çırak I, Atölye |
| 45 toplam şöhret | Çırak II, Düello |
| Bir bölgede 10, 20, 30 yıldız | Sırasıyla birinci, ikinci ve üçüncü sandık |

Takım yuvaları sırayla açılır. **İkinci yuva** Çırak II ve 50 kristal, **üçüncü** Büyücü II ve 250 kristal, **dördüncü** Bilge II ve 500 kristal ister. Kilitli düğmeye dokununca eksik koşul görünür. Rütbeye ulaşınca kristaller kendiliğinden harcanmaz.

İlk haftanın hediyeleri sırasıyla 1.000 altın, dört farklı iksir, 6 parşömen, 20 kristal, 6 kadim parşömen, Alev Perisi ve Kül Yeleli Pegasus’tur. 5. gün miktarında `DailyRewardNewSheet` esas alındı. Son iki ödül zaten edinilmişse karşılığı 40 rün tozu ve 24 kristaldir.

### Kayıt ayrımı

- Kök adres ve `#sefer` normal kaydı yükler. Önceden açık kalan test profili bir sonraki normal girişe taşınmaz.
- `#tam-guc` yalnızca özel test adresinde tüm birimleri, yuvaları ve geliştirmeleri açar. Yıldızlar, rekorlar ve para iki profilde ayrı saklanır. Normal menüde test profiline geçiş yoktur.
- Eski sefer kaydı silinmez. Önceki rütbe ve açık yuvalar korunur. Şöhret, elde edilmiş rütbenin yeni eşiğine ve o rütbedeki ilerlemeye göre çevrilir. Daha önce edinilmiş tılsım ve yoldaşlar geri alınmaz.

## 1945 verisi ile eşleşme sınırları

| Alan | Kaynak ve yorum |
| --- | --- |
| İlk atış | 1945’in başlangıç atışı kayıtları ve ilk uçuş görüntüsünden desen, açılar, atış aralığı ve hız bonusu alındı. İlk küçük düşmanlar için 7–8 isabet, 800–1.000 can ve ışın başına 125 hasar varsayımından hesaplanan hedeftir. 1945’te her ışının hasarı ayrı ayrı doğrulanamadı. |
| Düşman sayısı | `EnemyCounterSheet` ilk 100 satır ve üç zorluk. 300 toplam doğrudan eşleşir. Kolay 17.816, Normal 20.984, Zor 23.501 hedef içerir. |
| Ana dalga | `scene:Level1` ile `scene:Level100` arasındaki etkin `SequenceWave` grupları kullanıldı. İlk 10 etapta varsayılan C01 seçildi. İç içe gruplar birleştirildi. 86 bağımsız final çıkarıldı. 424 Kolay, 506 Normal, 585 Zor ana dalga kaldı. |
| Düşman türü | `EnemyMastery_EnemyCount_LevelSheet`, `EnemyMastery_BaseExpSheet`, sahne kayıtları ve tasarım belgesinin `enemies.csv` eşleştirmesi kullanıldı. 39 kimlik doğrudan eşleşiyor. Ortak kimlikler sahneye ve zorluğa göre bölündü. Aynı kimliğe birden çok tür düşebiliyor. 38 ve 96. etaplarda 5 numaralı kimlik için oran kullanıldı. |
| Ustalık ve hedef | Ustalık sayacı yardımcı parçaları ve tehlikeleri de içerebilir. 71.066 kayıt, 62.301 hedefe karşılık gelir. Normal ile Zor arasında 91 etapta ustalık dağılımı, 79 etapta toplam hedef sayısı farklıdır. |
| Formasyon ve zaman | Sahne gruplarındaki etkin kayıt sayısı ve türler, dalga içindeki ağırlığı belirler. Nadir türler korunarak sayılar hedef toplamına dağıtılır. Paralel olayların zamanlaması, tek tek giriş sırası, hareket çizgileri ve atışlar Arcane Wings’e uyarlanmıştır. Ana dalga sayısı ekrandaki her ayrı sürüyü saymaz. |
| Zorluk | `EnemysInfoEasySheet`, `EnemysInfoNormalSheet` ve `EnemysInfoHardSheet` içindeki E2 ailesinin bölüm bazlı can oranları kullanılır. Binek gücü, mutlak hasar ve boss desenleri Arcane Wings ölçeğindedir. |
| Ödül | `LevelRewardSheet` ilk 100 etap, üç mod. Altın, kristal, şöhret ve modül adetleri doğrulandı. Üç modül ailesi tek parşömen cüzdanına gider. Rün tozu, kadim parşömen, yerel ekipman ve sandık içerikleri Arcane Wings ekonomisine aittir. |
| Başlangıç ve rütbe | 1945 ekran kayıtları 1–5, 26–30, 40–47 ve 54 ile `PilotRankSheet`, `SlotInfoSheet` ve `DailyRewardNewSheet` kullanıldı. Rütbe bedelleri birikimli hesaplanır. Son üç satırda bedel -1 olduğundan her biri için son geçerli 250 şöhret bedeli kullanıldı. |

## 100 etabın uçuş planı

Hücrelerdeki ilk sayı toplam düşman, ikinci sayı ana dalga adedidir. Örneğin 5. etapta üç zorluk da 103 düşman içerir. Gruplar 3, 4 ve 5 dalgaya ayrılır. Son sütunda Arcane Wings’in ayrı karşılaşmaları oynanış sırasıyla yer alır.

### 1. Fırtına Denizi

| Etap | Kolay | Normal | Zor | Liderler |
| --- | ---: | ---: | ---: | --- |
| 1. İlk Kanatlar | 74 / 3 | 86 / 4 | 99 / 6 | Leviathan |
| 2. Mercan Geçidi | 174 / 3 | 202 / 4 | 202 / 5 | — |
| 3. Puslu Kayalıklar | 101 / 5 | 133 / 6 | 133 / 7 | — |
| 4. Kızıl Ufuk | 93 / 3 | 93 / 3 | 110 / 4 | Sığlık Bekçisi → Kızıl Harpi |
| 5. Yıldırım Koyu | 103 / 3 | 103 / 4 | 103 / 5 | — |
| 6. Çapraz Akıntı | 100 / 3 | 156 / 4 | 158 / 5 | — |
| 7. Kemik Resifi | 149 / 3 | 171 / 4 | 171 / 5 | Sis Muhafızı → Kemik Wyvern |
| 8. Uçurum | 101 / 3 | 126 / 4 | 126 / 5 | Uçurum Krakeni |
| 9. Sis Ablukası | 78 / 3 | 81 / 4 | 82 / 5 | Sis Muhafızı → Galyon Topları |
| 10. Son Fırtına | 84 / 2 | 84 / 2 | 129 / 4 | Hayalet Galyon |

### 2. Rüzgâr Vadisi

| Etap | Kolay | Normal | Zor | Liderler |
| --- | ---: | ---: | ---: | --- |
| 11. Kanyon Ağzı | 65 / 2 | 68 / 3 | 70 / 3 | — |
| 12. Uğultu Köprüsü | 183 / 4 | 183 / 5 | 183 / 5 | — |
| 13. Şahin Dönüşü | 184 / 4 | 184 / 4 | 187 / 5 | — |
| 14. Üç Göz | 120 / 4 | 135 / 5 | 135 / 6 | Üç Gözlü Nöbetçi |
| 15. Dik Yamaç | 139 / 4 | 195 / 5 | 195 / 6 | — |
| 16. Sisin Ötesi | 108 / 3 | 111 / 3 | 114 / 4 | Sis Muhafızı |
| 17. Diken Çemberi | 104 / 3 | 137 / 4 | 120 / 4 | Roket Dikeni |
| 18. Sarı Şelale | 75 / 3 | 77 / 4 | 116 / 5 | — |
| 19. Cadının İzi | 125 / 4 | 140 / 5 | 141 / 6 | Üç Gözlü Nöbetçi |
| 20. Fırtınanın Kalbi | 75 / 1 | 75 / 1 | 76 / 2 | Fırtına Cadısı |

### 3. Kristal Ovalar

| Etap | Kolay | Normal | Zor | Liderler |
| --- | ---: | ---: | ---: | --- |
| 21. Cam Bahçeler | 161 / 6 | 164 / 7 | 167 / 7 | — |
| 22. Aynalı Yarık | 259 / 6 | 277 / 7 | 278 / 7 | — |
| 23. Sarkıtlar | 176 / 5 | 198 / 6 | 199 / 6 | — |
| 24. Zırhlı Geçit | 177 / 4 | 196 / 5 | 196 / 5 | Zırhlı Golem |
| 25. Donmuş Şafak | 191 / 6 | 204 / 7 | 220 / 7 | Sis Muhafızı |
| 26. Buz İğneleri | 108 / 6 | 223 / 7 | 223 / 8 | — |
| 27. Gece Sürüsü | 131 / 4 | 147 / 5 | 149 / 5 | Dev Yarasa |
| 28. Prizma | 131 / 5 | 165 / 6 | 168 / 6 | — |
| 29. Kırık Taç | 203 / 5 | 204 / 5 | 244 / 6 | Roket Dikeni → Sis Muhafızı |
| 30. Taşın Hafızası | 122 / 2 | 122 / 2 | 122 / 2 | Taş Golem |

### 4. Gizli Orman

| Etap | Kolay | Normal | Zor | Liderler |
| --- | ---: | ---: | ---: | --- |
| 31. Yosun Kapısı | 253 / 5 | 294 / 6 | 254 / 6 | — |
| 32. Fısıltılar | 132 / 5 | 176 / 6 | 117 / 6 | — |
| 33. Kayıp Hat | 125 / 6 | 141 / 7 | 141 / 7 | Üç Gözlü Nöbetçi |
| 34. Kök Kapanı | 104 / 3 | 164 / 4 | 164 / 5 | Roket Dikeni |
| 35. Yaprak Denizi | 185 / 6 | 185 / 6 | 235 / 7 | — |
| 36. Yeşil Labirent | 205 / 4 | 244 / 5 | 254 / 5 | — |
| 37. Kanat Sesi | 111 / 4 | 147 / 5 | 147 / 6 | Dev Yarasa |
| 38. Mavi Mantarlar | 306 / 5 | 308 / 5 | 309 / 6 | Sis Muhafızı |
| 39. Son Tohum | 143 / 4 | 144 / 4 | 144 / 5 | Roket Dikeni |
| 40. Çürük Kalp | 196 / 3 | 239 / 4 | 308 / 5 | Çürük Ağaç Ruhu |

### 5. Kara Liman

| Etap | Kolay | Normal | Zor | Liderler |
| --- | ---: | ---: | ---: | --- |
| 41. Paslı Zincir | 271 / 6 | 318 / 8 | 371 / 9 | — |
| 42. Kırık Çan | 161 / 5 | 164 / 6 | 201 / 7 | Roket Dikeni → Üç Gözlü Nöbetçi |
| 43. Kılavuz Feneri | 203 / 5 | 256 / 6 | 316 / 7 | — |
| 44. Dış Surlar | 129 / 3 | 210 / 4 | 283 / 5 | Yuva Anası → Liman Kalesi |
| 45. Gülle Yağmuru | 172 / 5 | 175 / 6 | 245 / 7 | Roket Dikeni → Galyon Topları |
| 46. Kuru Havuz | 215 / 5 | 269 / 6 | 330 / 7 | — |
| 47. Demir Mendirek | 160 / 3 | 200 / 4 | 243 / 5 | Liman Kalesi |
| 48. Kaçakçılar | 241 / 5 | 273 / 6 | 343 / 7 | Yuva Anası → Akın Gölgesi → Sis Muhafızı |
| 49. Son İskele | 214 / 5 | 268 / 6 | 312 / 7 | — |
| 50. Çan Kulesi | 167 / 3 | 279 / 4 | 279 / 5 | Cam Yusufçuk → Liman Kalesi |

### 6. Kâbus Vadisi

| Etap | Kolay | Normal | Zor | Liderler |
| --- | ---: | ---: | ---: | --- |
| 51. Uyku Eşiği | 284 / 5 | 314 / 6 | 358 / 7 | Cam Yusufçuk → Sis Muhafızı |
| 52. Çifte Yansıma | 219 / 5 | 224 / 6 | 261 / 7 | Üç Gözlü Nöbetçi → Yuva Anası → Cam Yusufçuk |
| 53. Bıçak Sırtı | 349 / 5 | 403 / 6 | 463 / 7 | — |
| 54. Öncü Filo | 132 / 3 | 155 / 4 | 192 / 5 | Cam Yusufçuk → Sis Muhafızı → Spektral Mantikor → Kâbus Armadası Amiral Gemisi |
| 55. Sessiz Çığlık | 229 / 5 | 239 / 6 | 286 / 7 | Üç Gözlü Nöbetçi |
| 56. Hayal Yelkeni | 198 / 5 | 206 / 6 | 250 / 7 | — |
| 57. Sancak Düştü | 247 / 4 | 328 / 5 | 353 / 6 | Spektral Mantikor → Kâbus Armadası Amiral Gemisi |
| 58. Rüya Kırığı | 207 / 5 | 277 / 6 | 307 / 7 | Cam Yusufçuk |
| 59. Uçan Mezarlar | 212 / 5 | 222 / 6 | 292 / 7 | Üç Gözlü Nöbetçi → Yuva Anası |
| 60. Kâbusun Sonu | 188 / 4 | 269 / 5 | 292 / 6 | Spektral Mantikor → Kâbus Armadası Amiral Gemisi |

### 7. Yanık Bozkır

| Etap | Kolay | Normal | Zor | Liderler |
| --- | ---: | ---: | ---: | --- |
| 61. Kül Yolu | 208 / 5 | 269 / 6 | 301 / 7 | Akın Gölgesi → Sis Muhafızı |
| 62. Lav Damlası | 208 / 5 | 329 / 6 | 332 / 7 | Roket Dikeni |
| 63. Kızıl Ova | 185 / 5 | 255 / 6 | 332 / 7 | Yuva Anası |
| 64. Pençe İzi | 157 / 3 | 192 / 4 | 235 / 5 | Spektral Mantikor → Cam Yusufçuk → Sis Muhafızı |
| 65. Köz Yatağı | 280 / 5 | 334 / 6 | 337 / 7 | Roket Dikeni |
| 66. Kurak Rüzgâr | 281 / 5 | 311 / 6 | 372 / 7 | — |
| 67. Yırtıcı Gölge | 139 / 3 | 174 / 4 | 202 / 5 | Spektral Mantikor |
| 68. Kül Fırtınası | 206 / 5 | 216 / 6 | 286 / 7 | Üç Gözlü Nöbetçi → Yuva Anası |
| 69. Alev Çemberi | 173 / 5 | 207 / 6 | 250 / 7 | Roket Dikeni → Yuva Anası |
| 70. Son Kükreme | 190 / 3 | 218 / 4 | 258 / 5 | Cam Yusufçuk → Sis Muhafızı → Spektral Mantikor |

### 8. Kara Kule

| Etap | Kolay | Normal | Zor | Liderler |
| --- | ---: | ---: | ---: | --- |
| 71. Kara Kapılar | 208 / 5 | 269 / 6 | 313 / 7 | Yuva Anası |
| 72. Mızrak Avlusu | 253 / 5 | 307 / 6 | 367 / 7 | — |
| 73. Kırık Cam | 251 / 5 | 316 / 6 | 386 / 7 | Cam Yusufçuk |
| 74. Gece Nöbeti | 190 / 3 | 253 / 4 | 334 / 5 | Gölge Şövalyesi |
| 75. Üçüncü Burç | 111 / 5 | 145 / 6 | 198 / 7 | Üç Gözlü Nöbetçi |
| 76. Gölge Merdiveni | 232 / 5 | 276 / 6 | 306 / 7 | Yuva Anası |
| 77. Kara Miğfer | 142 / 3 | 183 / 4 | 247 / 5 | Gölge Şövalyesi |
| 78. Kule Çanı | 214 / 5 | 267 / 6 | 277 / 7 | — |
| 79. Taç Odası | 164 / 5 | 194 / 6 | 238 / 7 | — |
| 80. Yemin Taşı | 169 / 3 | 192 / 4 | 215 / 5 | Gölge Şövalyesi |

### 9. Karanlık Diyar

| Etap | Kolay | Normal | Zor | Liderler |
| --- | ---: | ---: | ---: | --- |
| 81. Kayan Adalar | 114 / 4 | 184 / 5 | 231 / 6 | — |
| 82. Boşluk Nehri | 342 / 5 | 349 / 5 | 352 / 6 | Roket Dikeni |
| 83. Yıldız Gemisi | 176 / 5 | 246 / 6 | 246 / 6 | — |
| 84. Kaos Tohumu | 175 / 3 | 175 / 3 | 175 / 3 | Yuva Anası → Kaos Ejderi |
| 85. Mor Geçit | 241 / 5 | 266 / 6 | 266 / 6 | — |
| 86. Ay Tutulması | 173 / 5 | 208 / 6 | 210 / 6 | Üç Gözlü Nöbetçi |
| 87. İkiz Ejder | 123 / 3 | 123 / 3 | 123 / 3 | Cam Yusufçuk → Sis Muhafızı → Kaos Ejderi |
| 88. Kayıp Gezegen | 140 / 4 | 141 / 4 | 175 / 5 | Akın Gölgesi |
| 89. Son Takımyıldız | 121 / 5 | 153 / 5 | 222 / 6 | Üç Gözlü Nöbetçi |
| 90. Göğün Çatlağı | 227 / 3 | 229 / 3 | 286 / 4 | Cam Yusufçuk → Sis Muhafızı → Kaos Ejderi |

### 10. Yanan Güneşler

| Etap | Kolay | Normal | Zor | Liderler |
| --- | ---: | ---: | ---: | --- |
| 91. Kızıl Gök | 332 / 7 | 389 / 8 | 395 / 8 | Üç Gözlü Nöbetçi |
| 92. Işık Eşiği | 196 / 4 | 250 / 5 | 297 / 6 | — |
| 93. Güneş Halesi | 162 / 4 | 201 / 5 | 201 / 5 | Roket Dikeni |
| 94. İlk Ayin | 305 / 4 | 305 / 4 | 331 / 5 | Cam Yusufçuk → Gölge Lordu’nun Ritüel Kalesi |
| 95. Koridor | 87 / 4 | 96 / 4 | 119 / 5 | — |
| 96. Karanlık Yörünge | 271 / 6 | 318 / 8 | 371 / 9 | — |
| 97. İkinci Ayin | 185 / 4 | 248 / 5 | 252 / 5 | Gölge Lordu’nun Ritüel Kalesi |
| 98. Yıldız Külü | 210 / 5 | 244 / 6 | 287 / 7 | Roket Dikeni → Cam Yusufçuk → Sis Muhafızı |
| 99. Süvarinin Andı | 180 / 4 | 180 / 4 | 220 / 5 | Dev Yarasa → Akın Gölgesi |
| 100. Son Güneş | 243 / 4 | 241 / 4 | 290 / 5 | Gölge Lordu’nun Ritüel Kalesi |

## Sürümü doğrulama

Repo kökünde `node scripts/test-arcane-wings.mjs` ile kayıt geçişini, açılış koşullarını, 300 rota ve ödül satırını sınayabilirsin. Test, her rotayı iki uç durumda çalıştırır. Birinde tüm düşmanlar kaçar, diğerinde her düşman ve yuvadan çıkan yarasalar yenilir. Her iki durumda da son dalganın kapanması gerekir.

Oynanışı ayrıca boş bir tarayıcı profilinde kontrol et. Bineğe dokunmadan mana düşmemeli. İlk zaferden sonra 2. etabın yalnızca Kolay seçeneği açılmalı. 1. etaba dönünce Normal seçilebilmeli. Üçüncü zaferden sonra iki baykuş görünmeli. Aynı etabı aynı zorlukta tekrarlamak ikinci kez şöhret vermemeli.

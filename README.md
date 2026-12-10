# Şkaf Cızım

Mebel sexi üçün proqram: şkafın ölçüsü, ölçülü ön cizgi, 3D görünüş, kəsim siyahısı, list kəsim xəritəsi, kromka, furnitura və qiymət hesabı. İnternetsiz işləyir.

Bir kod — üç forma:

| Harada | Necə |
|---|---|
| Kompüter (Windows, macOS, Linux) | Electron proqramı, `.exe` quraşdırıcısı |
| Telefon (Android və iPhone) | Ana ekrana quraşdırılan veb-tətbiq (PWA) |
| Android | Capacitor ilə əsl `.apk` |

---

## 1. Hazırlıq (bir dəfə)

1. **Node.js** quraşdırın (LTS versiya): https://nodejs.org
2. Bu qovluğu VS Code-da açın: *File → Open Folder…*
3. VS Code-da terminal açın (*Terminal → New Terminal*) və yazın:

```bash
npm install
```

## 2. İşə salmaq

**Brauzerdə:**

```bash
npm start
```

Sonra `http://localhost:5173` ünvanını açın. Terminal telefon üçün ünvanı da yazır (`http://192.168.x.x:5173`) — telefon eyni Wi-Fi-dadırsa, onu telefonda açın.

**Kompüter proqramı kimi:**

```bash
npm run app
```

VS Code-da `F5` də işləyir: «Kompüter proqramı (Electron)» seçin.

## 3. Kompüter üçün quraşdırıcı

```bash
npm run dist:win     # Windows .exe  (Windows kompüterdə işlədin)
npm run dist:mac     # macOS .dmg   (Mac-da işlədin)
npm run dist:linux   # Linux AppImage
```

Hazır fayl `release/` qovluğuna düşür. `.exe`-ni istənilən Windows kompüterə köçürüb quraşdırmaq olar.

## 4. Telefon üçün

### a) Ana ekrana quraşdırılan tətbiq (ən asanı, Android və iPhone)

`www/` qovluğunu HTTPS olan istənilən pulsuz hostinqə yükləyin, məsələn:

- **Netlify Drop**: https://app.netlify.com/drop — `www` qovluğunu sürüşdürüb atın.
- **GitHub Pages**: qovluğu repoya yükləyib Pages-i `www`-yə yönəldin.

Telefonda həmin ünvanı açın:

- **Android (Chrome)**: menyu ⋮ → «Ana ekrana əlavə et» / «Tətbiqi quraşdır»
- **iPhone (Safari)**: Paylaş düyməsi → «Ana ekrana əlavə et»

Bir dəfə açıldıqdan sonra internetsiz də işləyir.

### b) Android APK (Capacitor)

Lazımdır: **Android Studio** (https://developer.android.com/studio).

```bash
npm run android:add     # bir dəfə: android/ qovluğunu yaradır
npm run android:sync    # www/ dəyişəndən sonra hər dəfə
npm run android:open    # Android Studio-da açır
```

Android Studio-da: *Build → Build App Bundle(s) / APK(s) → Build APK(s)*. Telefonu USB ilə qoşub ▶ düyməsi ilə birbaşa da quraşdırmaq olar.

iPhone üçün əsl tətbiq (App Store) Mac və Xcode tələb edir: `npx cap add ios` → `npx cap open ios`.

---

## 5. Canlı göstər (müştəriyə link)

Usta çizimi çəkdikcə müştəri linklə öz telefonunda görür və iki tərəf bir-birini eşidir. Video getmir, yalnız çizimin məlumatı, kamera və səs gedir. Saatda təxminən 20 MB trafik edir. Qiymətlər, müştərinin telefonu və qeydlər müştəriyə getmir.

### Bir dəfəlik quraşdırma (pulsuz Firebase)

1. https://console.firebase.google.com → **Add project**, adı məsələn `skaf-sex`. Google Analytics lazım deyil.
2. **Build → Realtime Database → Create database**. Yer olaraq `europe-west1` seçin, rejim **locked mode**.
3. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable**.
4. **Project settings (⚙) → Your apps → Web (</>)**: ad yazın, **Firebase Hosting** qutusunu işarələyin. Çıxan `firebaseConfig = { … }` hissəsini köçürün.
5. Kompüterdə, proqramın qovluğunda bu iki əmri işə salın:
   ```
   npm run live:login
   npm run live:deploy -- skaf-sex
   ```
   `skaf-sex` yerinə öz layihənizin ID-sini yazın (Project settings-də görünür). Bu əmr proqramı `https://skaf-sex.web.app` ünvanına yükləyir və bazanın qaydalarını (`database.rules.json`) yazır.
6. Proqramda yuxarıdakı **📡** düyməsini basın, `firebaseConfig`-i yapışdırın və **Yadda saxla** basın.

Proqramı yenilədikdən sonra (`git pull`) 5-ci addımdakı `npm run live:deploy -- skaf-sex` əmrini təkrar işə salın ki, müştərinin açdığı versiya da yenilənsin.

### İstifadə

📡 → **Başla** → **WhatsApp** (və ya **Kopyala**). Müştəri linki açır və **Səsli qoşul** basır. Siz nəyi dəyişsəniz, ölçü, rəng, qapını açmaq və ya 3D-ni çevirmək, onda da dəyişir. Bitəndə **Canlı göstərməni bitir** basın.

Diqqət:
- **Mikrofon yalnız `https://` ünvanda işləyir.** Planşetdə proqramı `https://LAYİHƏ.web.app` ünvanından açın. `http://192.168…` yerli ünvanında çizim yenə gedir, amma səs getmir. Hər ünvanın öz yaddaşı var: köhnə layihələri **Ayarlar → Yedək faylı** ilə köçürün.
- Bəzi mobil operator şəbəkələri birbaşa səs əlaqəsinə icazə vermir. Bu halda proqram «Səs qoşulmadı» yazır: çizim yenə də canlı görünür, danışmaq üçün telefonla zəng edin.
- Yoxlama: `npm run test:live` (Playwright + Chrome lazımdır). Firebase əvəzinə yerli saxta baza işlənir, səs isə real WebRTC ilə yoxlanılır.

## Qovluqlar

```
www/                  tətbiqin özü (bunu redaktə edirsiniz)
  index.html          görünüş və stillər
  js/engine.js        hesablamalar: detallar, kromka, furnitura, list yerləşdirmə, qiymət
  js/app.js           interfeys, 3D, PDF, CSV, yaddaş
  vendor/             three.js (3D kitabxanası, internetsiz)
  sw.js               internetsiz iş üçün keş
  manifest.webmanifest, icons/
electron/main.js      kompüter proqramının pəncərəsi
serve.js              yerli server
tools/                testlər (npm test)
```

## Faydalı məsləhətlər

- **Standart ölçülər** (mişar qalınlığı, kromka, qapı boşluğu, kupe profili, qiymətlər) proqramın içində *Ayarlar*dan dəyişir. Defolt dəyərlər `www/js/engine.js` faylının əvvəlində, `DEFAULTS` obyektindədir.
- **Yeni şablon** (məs. künc şkafı) əlavə etmək üçün `engine.js`-də `PRESETS` obyektinə bir sətir əlavə edin.
- **Məlumat** hər cihazın öz yaddaşında saxlanılır. Bir cihazdan o birinə keçirmək üçün *Ayarlar → Yedək faylı* götürüb, o biri cihazda *Yedəkdən bərpa et* edin. Vaxtaşırı yedək götürün.
- `www/` içində nəyisə dəyişəndə telefonda yeni versiyanın görünməsi üçün `www/sw.js`-də `VERSION`-u artırın (məs. `skaf-v2`).
- Dəyişikliklərdən sonra `npm test` hesablamaların düzgün qaldığını yoxlayır.

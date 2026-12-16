/* ====== AYARLAR ====== */
// Supabase > Project Settings > API sayfasından alıp aşağıya yapıştırın:
window.SUPABASE_URL = "https://ybnlyyubkcfsnbopzyvn.supabase.co";
window.SUPABASE_ANON_KEY = "sb_publishable_6fRZs9uDYLkX_GaFy1L0zA_teaQOPbZ";

window.AYAR = {
  kurumAdi: "Samsun 10. Meteoroloji Bölge Müdürlüğü",
  kisaAd: "Samsun 10. Bölge Müdürlüğü",
  siteBasligi: "Uyarı ve Rapor Arşivi",
  // Bölgedeki iller (ekrandaki sıra budur)
  iller: ["Amasya", "Çorum", "Kastamonu", "Ordu", "Samsun", "Sinop", "Tokat"],
};
window.TURLER = {
  il:      { ad: "İl Uyarısı",      coklu: "İl Uyarıları",     ikon: "⚠️", renk: "turuncu", ilGerekli: true,  noGerekli: true,  metin: "Vali Mesajı", saatli: false },
  deniz:   { ad: "Deniz Uyarısı",   coklu: "Deniz Uyarıları",  ikon: "🌊", renk: "deniz",   ilGerekli: false, noGerekli: true,  metin: "Vali Mesajı", saatli: false },
  omgi:    { ad: "OMGİ Kontrol",    coklu: "OMGİ Kontrol",     ikon: "🛰️", renk: "mor",     ilGerekli: false, noGerekli: false, metin: "Not",         saatli: false, gunlukTek: true },
  sabah:   { ad: "Sabah Raporu",    coklu: "Sabah Raporları",  ikon: "🌅", renk: "amber",   ilGerekli: false, noGerekli: false, metin: "Not",         saatli: false, gunlukTek: true },
  aksam:   { ad: "Akşam Raporu",    coklu: "Akşam Raporları",  ikon: "🌙", renk: "lacivert",ilGerekli: false, noGerekli: false, metin: "Not",         saatli: false, gunlukTek: true },
  saatlik: { ad: "Saatlik Rapor",   coklu: "Saatlik Raporlar", ikon: "🕐", renk: "mavi",    ilGerekli: false, noGerekli: false, metin: "Vali Mesajı", saatli: true },
};

/* ====== Samsun 10. Bölge – Uyarı ve Rapor Arşivi ====== */
let AYAR = window.AYAR, TUM = [], T = window.TURLER;
// Ölçüm Verileri (rapor türü, yalnızca PDF): config.js'e dokunmadan burada tanımlı
for (const x of ["il", "deniz", "saatlik"]) if (T[x]) T[x].metin = "Vali Mesajı";
const DENIZ_ILLERI = ["Kastamonu", "Ordu", "Samsun", "Sinop"];        // denize kıyısı olan iller
if (T.deniz) T.deniz.ilGerekli = true;                                 // deniz uyarıları da il il ayrılır
const ilListe = (tur) => (tur === "deniz" ? AYAR.iller.filter((x) => DENIZ_ILLERI.includes(x)) : AYAR.iller);
const ilTamam = (r) => { const t = T[r.tur]; return !!t && (!t.ilGerekli || ilListe(r.tur).includes(r.il)); };
if (!T.olcum) T.olcum = { ad: "Ölçüm Verileri", coklu: "Ölçüm Verileri", ikon: "📈", renk: "mavi", ilGerekli: false, noGerekli: false, metin: "Not", saatli: false };
if (!T.balikci) T.balikci = { ad: "Balıkçı Uyarısı", coklu: "Balıkçı Uyarıları", ikon: "🎣", renk: "deniz", ilGerekli: false, noGerekli: false, metin: "Not", saatli: false };   // yalnızca PDF, mesajsız
// Bilgi Notu, Kurum Yazısı, Meteorolojik Değerlendirme (rapor türleri, yalnızca PDF, mesajsız)
if (!T.bilgi) T.bilgi = { ad: "Bilgi Notu", coklu: "Bilgi Notları", ikon: "📝", renk: "mor", ilGerekli: false, noGerekli: false, metin: "Vali Mesajı", saatli: false };
if (!T.kurum) T.kurum = { ad: "Kurum Yazısı", coklu: "Kurum Yazıları", ikon: "🏛️", renk: "lacivert", ilGerekli: false, noGerekli: false, metin: "Vali Mesajı", saatli: false };
if (!T.degerlendirme) T.degerlendirme = { ad: "Meteorolojik Değerlendirme", coklu: "Meteorolojik Değerlendirmeler", ikon: "🌦️", renk: "amber", ilGerekli: false, noGerekli: false, metin: "Vali Mesajı", saatli: false };
function kurulumHatasi(metin) {
  const k = document.getElementById("icerik");
  if (k) k.innerHTML = `<div class="kart" style="border-left:4px solid #c0392b"><h3 style="margin-top:0">Site ayarı eksik</h3><p style="margin:0">${metin}</p></div>`;
  throw new Error(metin);
}
if (!window.supabase) kurulumHatasi("vendor/supabase.js dosyası yüklenemedi. GitHub deposunda vendor klasörü ve içindeki supabase.js dosyası olmalı.");
if (!window.SUPABASE_URL || !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/i.test(window.SUPABASE_URL)) kurulumHatasi("config.js içindeki SUPABASE_URL hatalı veya değiştirilmemiş. Supabase'deki proje adresini (https://....supabase.co) yapıştırın.");
if (!window.SUPABASE_ANON_KEY || /BURAYA/.test(window.SUPABASE_ANON_KEY)) kurulumHatasi("config.js içindeki SUPABASE_ANON_KEY değiştirilmemiş. Supabase > Project Settings > API Keys sayfasındaki Publishable key'i yapıştırın.");
const sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
/* ---------- Görünüm tercihleri (tema, yazı boyutu) ---------- */
const TEMALAR = ["acik", "koyu"];
const tercih = (ad, varsayilan) => { try { return localStorage.getItem(ad) || varsayilan; } catch { return varsayilan; } };
const tercihYaz = (ad, v) => { try { localStorage.setItem(ad, v); } catch {} };
function temaUygula() {
  const koyu = tercih("tema", "acik") === "koyu";
  document.documentElement.dataset.tema = koyu ? "koyu" : "acik";
  const mc = document.querySelector('meta[name="theme-color"]'); if (mc) mc.content = koyu ? "#0b1c30" : "#0a3d72";
  const el_ = document.getElementById("tema"); if (el_) el_.innerHTML = "";
}
const YAZI_KADEME = 4;
const yaziUygula = () => { document.body.dataset.yazi = String(Math.min(YAZI_KADEME - 1, Math.max(0, +tercih("yazi", "0") || 0))); };
temaUygula(); yaziUygula();
let OTURUM = null;                       // giriş yapmış kullanıcı
let ROL = null;                          // "yukleyen" | "mudur" | "duzenleyen" | "yonetici" | null (sunucu belirler)
const EPOSTA_ALAN = "mgm.gov.tr";        // girişte yalnızca kullanıcı adı yazılınca eklenir
const girisEposta = (v) => { v = String(v || "").trim().toLowerCase(); return v.includes("@") ? v : v + "@" + EPOSTA_ALAN; };
const KENDI_SIFRE = ["ilknuryorukoglu@" + EPOSTA_ALAN, "ibrahimtemizgul@" + EPOSTA_ALAN];   // izleme hesabı olup kendi şifresini değiştirebilenler
const sifreDegistirir = () => ROL === "mudur" || ROL === "duzenleyen" || ROL === "yonetici" || (!!OTURUM && KENDI_SIFRE.includes(String(OTURUM.email || "").toLowerCase()));
Object.defineProperty(AYAR, "bugun", { get: () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Istanbul" }).format(new Date()) });
const genis = () => window.matchMedia("(min-width:860px)").matches;
// Android Chrome ve iOS, sayfa içine gömülü PDF göstermez (bozuk sayfa simgesi çıkar): oralarda önizleme yerine PDF görüntüleyici kullanılır
const PDF_GOMULU = navigator.pdfViewerEnabled !== false && !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && !(navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const el = () => document.getElementById("icerik");

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sifreAl = () => ((ROL === "yukleyen" || ROL === "duzenleyen") && genis() ? "ok" : "");   // silme yalnızca web'de, yükleyen ve düzenleyen hesapla
const kucuk = (s) => String(s).toLocaleLowerCase("tr");
const sirala = (l) => [...l].sort((a, b) => new Date(b.tarih) - new Date(a.tarih));
const tarihYaz = (iso) => new Date(iso).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
const gunYaz = (g) => new Date(g + "T12:00:00+03:00").toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric", weekday: "long" });

function bildir(mesaj, sure = 2400) {
  const b = document.getElementById("bildirim");
  b.textContent = mesaj; b.classList.add("gorun");
  clearTimeout(bildir.z); bildir.z = setTimeout(() => b.classList.remove("gorun"), sure);
}

// Ortada çıkan "onaylandı" balonu: kendiliğinden kapanmaz, yalnızca Tamam ile kapanır
function onayBalonu(adlar) {
  let k = document.getElementById("onayBalon");
  if (!k) {
    k = document.createElement("div"); k.id = "onayBalon"; k.className = "onay-kutu-arka";
    k.innerHTML = `<div class="onay-kutu onay-balon" role="alertdialog" aria-modal="true"><div class="onay-balon-ikon">✅</div><h3>Uyarı onaylandı</h3><div class="onay-balon-liste"></div><div class="onay-kutu-dugme"><button type="button" class="dugme d-ana" data-e>Tamam</button></div></div>`;
    k.querySelector("[data-e]").onclick = () => k.remove();
    document.body.appendChild(k); k.querySelector("[data-e]").focus();
  }
  const l = k.querySelector(".onay-balon-liste");
  adlar.forEach((a) => { const p = document.createElement("p"); p.textContent = a; l.appendChild(p); });
}

// Bırakılan görsellerden birini seçme kutusu (yoksa doğrudan bilgisayardan seçilir)
function gorselKutusu(havuz) {
  return new Promise((coz) => {
    const k = document.createElement("div"); k.className = "onay-kutu-arka";
    k.innerHTML = `<div class="onay-kutu" role="dialog" aria-modal="true"><h3>🖼️ X görseli seç</h3>
      <div class="baloncuklar">${havuz.map((h, i) => `<button type="button" class="baloncuk secilir" data-g="${i}">🖼️ ${esc(h.ad)}</button>`).join("")}</div>
      <div class="onay-kutu-dugme"><button type="button" class="dugme d-ikinci" data-h>Vazgeç</button><button type="button" class="dugme d-ana" data-d>📁 Bilgisayardan seç</button></div></div>`;
    const bit = (v) => { document.removeEventListener("keydown", tus); k.remove(); coz(v); };
    const tus = (e) => { if (e.key === "Escape") bit(null); };
    k.querySelectorAll("[data-g]").forEach((b) => b.onclick = () => bit(havuz[+b.dataset.g]));
    k.querySelector("[data-h]").onclick = () => bit(null);
    k.querySelector("[data-d]").onclick = () => bit("dosya");
    k.addEventListener("click", (e) => { if (e.target === k) bit(null); });
    document.addEventListener("keydown", tus); document.body.appendChild(k);
  });
}

// Tarayıcının kendi onay penceresi adres başlığı gösterdiği için uygulama içi onay kutusu
function onayKutusu(mesaj, evet = "Tamam", hayir = "İptal", html = false) {
  return new Promise((coz) => {
    const k = document.createElement("div"); k.className = "onay-kutu-arka";
    k.innerHTML = `<div class="onay-kutu" role="dialog" aria-modal="true"><h3>Uyarı Arşivi</h3><p></p><div class="onay-kutu-dugme"><button type="button" class="dugme d-ikinci" data-h></button><button type="button" class="dugme d-ana" data-e></button></div></div>`;
    if (html) { const p = k.querySelector("p"); const d = document.createElement("div"); d.className = "onay-icerik"; d.innerHTML = mesaj; p.replaceWith(d); } else k.querySelector("p").textContent = mesaj; k.querySelector("[data-h]").textContent = hayir; k.querySelector("[data-e]").textContent = evet;
    const bit = (v) => { document.removeEventListener("keydown", tus); k.remove(); coz(v); };
    const tus = (e) => { if (e.key === "Escape") bit(false); };
    k.querySelector("[data-h]").onclick = () => bit(false); k.querySelector("[data-e]").onclick = () => bit(true);
    k.addEventListener("click", (e) => { if (e.target === k) bit(false); });
    document.addEventListener("keydown", tus); document.body.appendChild(k); k.querySelector("[data-e]").focus();
  });
}

async function kopyala(metin) {
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(metin); return true; } } catch {}
  // Eski yöntem: http (güvenli olmayan) adreslerde de çalışır
  const t = document.createElement("textarea");
  t.value = metin; t.setAttribute("readonly", "");
  t.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
  document.body.appendChild(t);
  t.focus(); t.select(); t.setSelectionRange(0, metin.length);
  let ok = false;
  try { ok = document.execCommand("copy"); } catch {}
  t.remove();
  return ok;
}

const gunAl = (d) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Istanbul" }).format(new Date(d));
const saatAl = (d) => new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" }).format(new Date(d));
const gunYazi = (d) => new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(d));
function baslikUret(k) {
  switch (k.tur) {
    case "il": return `${k.no} Nolu ${k.il} Uyarısı`;
    case "deniz": return `${k.no} Nolu ${k.il ? k.il + " " : ""}Deniz Uyarısı`;
    case "saatlik": return `Saatlik Rapor · ${gunYazi(k.tarih)} ${saatAl(k.tarih)}`;
    default: return `${T[k.tur].ad} · ${gunYazi(k.tarih)}`;
  }
}
// PDF'ler kapalı depoda: yalnızca giriş yapmış kullanıcıya, 1 saat geçerli imzalı adres üretilir
// PDF'i blob olarak açmak adres çubuğunda sunucu adresini göstermez
async function pdfBlobUrl(k) {
  const u = await pdfImza(k);
  const r = await fetch(u);
  if (!r.ok) throw new Error("PDF indirilemedi");
  return URL.createObjectURL(new Blob([await r.blob()], { type: "application/pdf" }));
}
// ---- Uygulama içi PDF görüntüleyici (adres çubuğu görünmez; pdf.js ile sayfalar çizilir)
let PDFJS_SOZ = null;
function pdfjsYukle() {
  if (window.pdfjsLib) return Promise.resolve();
  return PDFJS_SOZ || (PDFJS_SOZ = new Promise((ok, hata) => {
    const sc = document.createElement("script"); sc.src = "vendor/pdf.min.js";
    sc.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js"; ok(); };
    sc.onerror = () => { PDFJS_SOZ = null; hata(new Error("PDF görüntüleyici yüklenemedi")); };
    document.head.appendChild(sc);
  }));
}
async function sayfaPdf(k) {
  document.body.classList.add("pdf-modu");
  const hedef = "#/pdf/" + k.id;
  el().innerHTML = `<div class="pdf-gor"><div class="pdf-bar"><button type="button" id="pdfKapat" aria-label="Kapat">✕</button><b>${esc(k.baslik)}</b>
    <button type="button" id="pdfPaylasB" aria-label="Paylaş">📤</button><button type="button" id="pdfIndirB" aria-label="İndir">⬇️</button></div>
    <div class="pdf-sayfalar" id="pdfSayfalar"><p class="pdf-bekle">PDF açılıyor…</p></div></div>`;
  document.getElementById("pdfKapat").onclick = () => { if (history.length > 1) history.back(); else location.hash = "#/"; };
  let dosya = null;
  const kap = document.getElementById("pdfSayfalar");
  try {
    const r = await fetch(await pdfImza(k));
    if (!r.ok) throw new Error("PDF indirilemedi");
    const veri = await r.arrayBuffer();
    dosya = new File([veri], dosyaAdi(k), { type: "application/pdf" });
    await pdfjsYukle();
    const pdf = await window.pdfjsLib.getDocument({ data: veri.slice(0), isEvalSupported: false }).promise;
    kap.innerHTML = "";
    const gen = Math.min(kap.clientWidth || 360, 900), dpr = Math.min(window.devicePixelRatio || 1, 3);
    for (let n = 1; n <= pdf.numPages; n++) {
      if (location.hash !== hedef) return;                 // kullanıcı sayfadan ayrıldı
      const sf = await pdf.getPage(n), v1 = sf.getViewport({ scale: 1 }), olcek = gen / v1.width, v = sf.getViewport({ scale: olcek * dpr });
      const c = document.createElement("canvas"); c.width = Math.floor(v.width); c.height = Math.floor(v.height);
      c.style.width = gen + "px"; c.style.height = (v.height / dpr) + "px"; kap.appendChild(c);
      await sf.render({ canvasContext: c.getContext("2d"), viewport: v }).promise;
    }
  } catch (e) { kap.innerHTML = `<p class="pdf-bekle">PDF açılamadı: ${esc(e.message || "")}</p>`; }
  const indir = () => { if (!dosya) return bildir("PDF henüz hazır değil"); const a = document.createElement("a"); a.href = URL.createObjectURL(dosya); a.download = dosya.name; document.body.appendChild(a); a.click(); a.remove(); };
  document.getElementById("pdfIndirB").onclick = indir;
  document.getElementById("pdfPaylasB").onclick = async () => {
    if (dosya && navigator.canShare && navigator.canShare({ files: [dosya] })) {
      try { await navigator.share({ files: [dosya], title: k.baslik }); } catch (e) { if (!e || e.name !== "AbortError") bildir("PDF paylaşılamadı"); }
    } else { indir(); bildir("Bu cihaz paylaşımı desteklemiyor, PDF indirildi"); }
  };
}
async function pdfImza(k) {
  const { data, error } = await sb.storage.from("pdf").createSignedUrl(k.pdf_yol, 3600);
  if (error || !data) throw new Error("PDF adresi alınamadı");
  return data.signedUrl;
}
async function gorselImza(k) {
  const { data, error } = await sb.storage.from("pdf").createSignedUrl(k.jpeg_yol, 3600);
  if (error || !data) throw new Error("Görsel adresi alınamadı");
  return data.signedUrl;
}
const dosyaAdi = (k) => k.baslik.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() + ".pdf";
function hataMetni(e) {
  const m = (e && e.message) || String(e);
  if (e && (e.code === "23505" || /duplicate key/i.test(m))) return "Bu numarayla / bu güne ait kayıt zaten var.";
  if (/jpeg_yol/.test(m)) return "Görsel sütunu eklenmemiş: Supabase'de 13-x-gorseli.sql dosyasını çalıştırın.";
  if (/row-level security|not authorized|permission denied|jwt/i.test(m)) return "Bu işlem için yetkiniz yok. Çıkış yapıp yeniden giriş yapın.";
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return "Sunucuya ulaşılamadı. İnternet bağlantısını kontrol edin.";
  return m || "İşlem tamamlanamadı.";
}
let sonCekim = 0, ONAY = {}, GONDER = {}, XPAY = {};
async function tumunuAl(tablo, sira) {
  const l = [];
  for (let bas = 0; ; bas += 1000) {
    const { data, error } = await sb.from(tablo).select("*").order(sira).range(bas, bas + 999);
    if (error) return null;
    l.push(...data); if (data.length < 1000) break;
  }
  return l;
}
async function verileriYukle(zorla) {
  if (!zorla && TUM.length && Date.now() - sonCekim < 5000) return;   // gereksiz sorguları önle
  const hepsi = [];
  for (let bas = 0; ; bas += 1000) {                                    // Supabase tek seferde en çok 1000 satır verir
    const { data, error } = await sb.from("kayitlar").select("*").order("tarih", { ascending: false }).order("id").range(bas, bas + 999);
    if (error) throw new Error(hataMetni(error));
    hepsi.push(...data);
    if (data.length < 1000) break;
  }
  // Yönetici onayları (her yöneticinin kendi satırı). Tablo yoksa eski tek onaydan üret.
  ONAY = {};
  const on = await tumunuAl("onaylar", "kayit_id");
  if (on) on.forEach((o) => { (ONAY[o.kayit_id] ||= {})[String(o.eposta).toLowerCase()] = o.zaman; });
  else hepsi.forEach((k) => { if (k.onaylayan && k.onay_zamani) ONAY[k.id] = { [k.onaylayan.toLowerCase()]: k.onay_zamani }; });
  // "Gönderildi" kayıtları yalnızca Bölge Müdürüne gelir (sunucu diğerlerine boş döner)
  GONDER = {};
  if (bolgeMuduruMu()) { const g = await tumunuAl("gonderimler", "kayit_id"); (g || []).forEach((x) => { GONDER[x.kayit_id] = x; }); }
  // "X'te paylaşıldı" kayıtları yalnızca düzenleyen hesaba (muratileri) gelir
  XPAY = {};
  if (ROL === "duzenleyen") { const g = await tumunuAl("x_paylasimlar", "kayit_id"); (g || []).forEach((x) => { XPAY[x.kayit_id] = x; }); }
  TUM = hepsi.map((k) => ({ ...k, onaylar: ONAY[k.id] || {}, gonderim: GONDER[k.id] || null, xpay: XPAY[k.id] || null, yuklemeZamani: k.yukleme_zamani, il: k.il || "", no: k.no || "", metin: MESAJLI.includes(k.tur) ? temizMetin(k.metin) : "", baslik: baslikUret(k), gun: gunAl(k.tarih), saat: saatAl(k.tarih) }));
  sonCekim = Date.now();
  document.getElementById("mkurum").textContent = AYAR.kisaAd;
  document.getElementById("fkurum").textContent = AYAR.kurumAdi;
  document.documentElement.dataset.surum = "29";   // görünmez sürüm işareti (yalnızca geliştirici için)
  document.title = AYAR.siteBasligi + " · " + AYAR.kisaAd;
}
const yenile = () => verileriYukle(true);
const ONAYLI_TURLER = ["il", "deniz"];                       // müdür onayı yalnızca uyarılar için
const benimEposta = () => ((OTURUM && OTURUM.email) || "").toLowerCase();
const yonListe = () => Object.values(YON).sort((a, b) => (a.sira ?? 0) - (b.sira ?? 0));
const bolgeMuduruMu = () => !!(YON[benimEposta()] && YON[benimEposta()].bolge_muduru);
// Tüm müdürler (yönetici listesi) onay verir
const onaycilar = () => yonListe();
const onayYetkili = () => ROL === "mudur";
const onaySayisi = (k) => onaycilar().filter((y) => k.onaylar && k.onaylar[y.eposta.toLowerCase()]).length;
const tamOnay = (k) => onaycilar().length > 0 && onaySayisi(k) === onaycilar().length;
const benOnayladim = (k) => !!(k.onaylar && k.onaylar[benimEposta()]);
// Bölge Müdürü için: kendi onayı eksik olanlar; diğerleri için: onayı tamamlanmamış olanlar
const onayBekliyor = (k) => ONAYLI_TURLER.includes(k.tur) && (onayYetkili() ? !benOnayladim(k) : !tamOnay(k));
const kisaZaman = (iso) => new Date(iso).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const onayHucreleri = (k, dugmeli) => `<div class="onay-hucreler ${onaycilar().length === 1 ? "tek" : ""}">${onaycilar().map((y) => {
  const e = y.eposta.toLowerCase(), z = k.onaylar && k.onaylar[e], ben = e === benimEposta() && onayYetkili();
  return `<div class="onay-hucre ${z ? "tamam" : "bekle"} ${ben ? "ben" : ""}"><div class="oh-kim"><b>${esc(y.ad)}</b><small>${esc(y.unvan)}</small></div>
    <span class="oh-durum">${z ? `✅ ${kisaZaman(z)}` : "⏳ Bekliyor"}</span>
    ${ben && dugmeli ? (z ? `<button type="button" class="dugme d-ikinci kucuk geri-dugme" data-id="${k.id}">↩ Geri al</button>` : `<button type="button" class="dugme d-ana kucuk onay-dugme" data-id="${k.id}">✅ Onayla</button>`) : ""}</div>`;
}).join("")}</div>`;
async function rolAl() { const { data, error } = await sb.rpc("rol"); return error ? null : data; }
let YON = {};                            // yönetici e-postası -> { ad, unvan }
async function yoneticileriAl() {
  try { const { data } = await sb.from("yoneticiler").select("*"); YON = {}; (data || []).forEach((y) => { YON[String(y.eposta).toLowerCase()] = y; }); } catch { YON = {}; }
}
const yonAd = (e) => { const y = YON[String(e || "").toLowerCase()]; return y ? `${y.ad} (${y.unvan})` : String(e || "").split("@")[0]; };
async function oturumGuncelle(user) {
  OTURUM = user || null; ROL = user ? await rolAl().catch(() => null) : null;
  if (user) await yoneticileriAl(); else YON = {};
}
async function kayitGonderildi(id, durum) {
  const { error } = await sb.rpc("kayit_gonderildi", { p_id: id, p_durum: durum });
  if (error) throw new Error(hataMetni(error));
}
async function kayitXPaylasildi(id, durum) {
  const { error } = await sb.rpc("kayit_x_paylasildi", { p_id: id, p_durum: durum });
  if (error) throw new Error(hataMetni(error));
}
async function kayitOnayla(id, onay) {
  const { error } = await sb.rpc("kayit_onayla", { p_id: id, p_onay: onay });
  if (error) throw new Error(hataMetni(error));
}

// Kayıt ekle: önce PDF depoya, sonra satır tabloya. Satır eklenemezse PDF geri silinir.
async function kayitEkle({ tur, il, no, tarih, metin, dosya, gorsel }) {
  const t = T[tur];
  if (!t) throw new Error("Kayıt türü seçilmedi.");
  if (!dosya || (dosya.type && dosya.type !== "application/pdf" && !/\.pdf$/i.test(dosya.name))) throw new Error("Yalnızca PDF dosyası yüklenebilir.");
  if (dosya.size > 25 * 1024 * 1024) throw new Error("PDF 25 MB'tan büyük olamaz.");
  no = String(no || "").trim();
  if (t.noGerekli && !no) throw new Error("Uyarı numarası gerekli.");
  if (t.ilGerekli && !ilListe(tur).includes(il)) throw new Error(tur === "deniz" ? "Deniz uyarısı için il seçilmedi (Kastamonu, Ordu, Samsun, Sinop)." : "İl seçilmedi.");
  const iso = new Date(tarih).toISOString();
  if (t.noGerekli && varMi({ tur, il, no, tarih: iso.slice(0, 16) })) {
    const m = tur === "il" ? TUM.find((k) => k.tur === "il" && k.no === no && k.gun.slice(0, 4) === gunAl(iso).slice(0, 4)) : null;
    throw new Error(m ? `${no} numaralı il uyarısı zaten var (${m.il}). İl uyarılarında numara tüm illerde tek sıradır.` : "Bu numarayla / bu güne ait kayıt zaten var.");
  }
  if (gorsel && !GORSELLI.includes(tur)) gorsel = null;              // raporlarda görsel yok
  if (gorsel && gorsel.size > 15 * 1024 * 1024) throw new Error("Görsel 15 MB'tan büyük olamaz.");
  const yol = `${crypto.randomUUID()}.pdf`;
  const y = await sb.storage.from("pdf").upload(yol, dosya, { contentType: "application/pdf", upsert: false });
  if (y.error) throw new Error(hataMetni(y.error));
  let gyol = null;
  if (gorsel) {
    gyol = `${crypto.randomUUID()}${/\.png$/i.test(gorsel.name) ? ".png" : ".jpg"}`;
    const g = await sb.storage.from("pdf").upload(gyol, gorsel, { contentType: gorsel.type || "image/jpeg", upsert: false });
    if (g.error) { await sb.storage.from("pdf").remove([yol]); throw new Error(hataMetni(g.error)); }
  }
  const satir = { tur, il: t.ilGerekli ? il : null, no: t.noGerekli ? no : null, tarih: iso, metin: String(metin || "").trim(), pdf_yol: yol };
  if (gyol) satir.jpeg_yol = gyol;                                   // sütun yoksa (SQL çalıştırılmadıysa) görselsiz yüklemeler yine çalışır
  const orjAd = String(dosya.name || "").replace(/\.pdf$/i, "").trim().slice(0, 200);
  if (orjAd) satir.dosya_adi = orjAd;                                // mail taslağında konu ve ek adı olarak kullanılır
  let { data, error } = await sb.from("kayitlar").insert(satir).select().single();
  if (error && satir.dosya_adi && /dosya_adi/.test(String(error.message || ""))) {   // 19-mail.sql henüz çalıştırılmamış: dosya adı olmadan yükle
    delete satir.dosya_adi;
    ({ data, error } = await sb.from("kayitlar").insert(satir).select().single());
  }
  if (error) { await sb.storage.from("pdf").remove(gyol ? [yol, gyol] : [yol]); throw new Error(hataMetni(error)); }
  return data;
}
async function metinKaydet(id, metin) {      // yükleme ve müdür hesabı yalnızca metni düzeltebilir (sunucudaki işlev yetkiyi denetler)
  const { error } = await sb.rpc("metin_duzelt", { p_id: id, p_metin: String(metin || "").trim() });
  if (error) throw new Error(hataMetni(error));
}
async function kayitSil(k) {
  const { data, error } = await sb.from("kayitlar").delete().eq("id", k.id).select();
  if (error) throw new Error(hataMetni(error));
  if (!data.length) throw new Error("Bu işlem için yetkiniz yok. Çıkış yapıp yeniden giriş yapın.");
  await sb.storage.from("pdf").remove(k.jpeg_yol ? [k.pdf_yol, k.jpeg_yol] : [k.pdf_yol]);
}

/* ---------- Menüler ---------- */
const MENU = [
  { yol: "#/",          ad: "Bugün",         ikon: "🏠", kisa: "Bugün" },
  { yol: "#/uyarilar",  ad: "İl Uyarıları",  ikon: "⚠️", kisa: "Uyarı", mobilde: true },
  { yol: "#/deniz",     ad: "Deniz Uyarıları", ikon: "🌊", kisa: "Deniz", mobilde: true },
  { yol: "#/raporlar",  ad: "Raporlar",      ikon: "📊", kisa: "Rapor" },
  { yol: "#/gun",       ad: "Arşiv",         ikon: "🗓️", kisa: "Arşiv" },
];
const kullaniciAdi = () => { const e = ((OTURUM && OTURUM.email) || "").toLowerCase(); return YON[e] ? YON[e].ad : e.split("@")[0]; };
const kullaniciHtml = (sinif) => OTURUM ? `<span class="kullanici ${sinif}"><b>${esc(kullaniciAdi())}</b><button type="button" class="tercih-dugme" data-tercih title="Tercihler" aria-label="Tercihler">⚙️</button><button type="button" data-cikis>Çıkış</button></span>` : "";
document.addEventListener("click", async (ev) => {
  if (!ev.target.closest) return;
  if (ev.target.closest("[data-cikis]")) { await cikisYap(); return; }
  if (ev.target.closest("[data-tercih]")) tercihlerAc();
});
// Tercihler: tema, yazı boyutu, (yöneticiler için) şifre
function tercihlerAc() {
  document.querySelector(".onay-kutu-arka")?.remove();
  const k = document.createElement("div"); k.className = "onay-kutu-arka";
  const ciz = () => {
    const tema = tercih("tema", "acik"), yazi = +tercih("yazi", "0") || 0;
    k.innerHTML = `<div class="onay-kutu tercih-kutu" role="dialog" aria-modal="true" aria-label="Tercihler"><h3>⚙️ Tercihler</h3>
      <div class="tercih-satir"><span>Tema</span><div class="secim">
        <button type="button" data-tema-sec="acik" class="${tema === "acik" ? "aktif" : ""}">☀️ Açık</button>
        <button type="button" data-tema-sec="koyu" class="${tema === "koyu" ? "aktif" : ""}">🌙 Koyu</button></div></div>
      <div class="tercih-satir"><span>Yazı boyutu</span><div class="secim">
        <button type="button" data-yazi-adim="-1" ${yazi <= 0 ? "disabled" : ""} aria-label="Küçült">A−</button>
        <b>${yazi + 1} / ${YAZI_KADEME}</b>
        <button type="button" data-yazi-adim="1" ${yazi >= YAZI_KADEME - 1 ? "disabled" : ""} aria-label="Büyüt">A+</button></div></div>
      <div class="tercih-blok"><span>Bildirimler</span><div id="tBildirim"><p class="tercih-not">Yükleniyor…</p></div></div>
      ${ROL === "yonetici" ? `<a class="dugme d-ana genis" style="margin-bottom:10px" href="#/kullanicilar" data-kapat>👥 Kullanıcılar</a>` : ""}
      ${sifreDegistirir() ? `<a class="dugme d-ikinci genis" href="#/sifre" data-kapat>🔑 Şifremi değiştir</a>` : ""}
      <div class="onay-kutu-dugme"><button type="button" class="dugme d-ana" data-kapat>Kapat</button></div></div>`;
    bildirimAyar(k).catch(() => {});
  };
  const kapat = () => { document.removeEventListener("keydown", tus); k.remove(); };
  const tus = (e) => { if (e.key === "Escape") kapat(); };
  k.addEventListener("click", (e) => {
    if (e.target === k || e.target.closest("[data-kapat]")) return kapat();
    const t = e.target.closest("[data-tema-sec]"); if (t) { tercihYaz("tema", t.dataset.temaSec); temaUygula(); ciz(); return; }
    const y = e.target.closest("[data-yazi-adim]"); if (y) { tercihYaz("yazi", String(Math.min(YAZI_KADEME - 1, Math.max(0, (+tercih("yazi", "0") || 0) + +y.dataset.yaziAdim)))); yaziUygula(); ciz(); }
  });
  document.addEventListener("keydown", tus); ciz(); document.body.appendChild(k);
}
// Şifre kutularına göster/gizle düğmesi
function gozEkle() {
  document.querySelectorAll("input[type=password]:not([data-goz])").forEach((i) => {
    i.dataset.goz = "1";
    const s = document.createElement("span"); s.className = "sifre-sar"; i.parentNode.insertBefore(s, i); s.appendChild(i);
    const b = document.createElement("button"); b.type = "button"; b.className = "goz"; b.innerHTML = GOZ_ACIK; b.setAttribute("aria-label", "Şifreyi göster");
    b.onclick = () => { const g = i.type === "password"; i.type = g ? "text" : "password"; b.innerHTML = g ? GOZ_KAPALI : GOZ_ACIK; b.setAttribute("aria-label", g ? "Şifreyi gizle" : "Şifreyi göster"); i.focus(); };
    s.appendChild(b);
  });
}
function menuCiz() {
  const k = "#/" + (location.hash.slice(2).split("/")[0] || "");
  document.getElementById("menu").innerHTML =
    MENU.filter((m) => !m.mobilde).map((m) => `<a href="${m.yol}" class="${m.yol === k ? "aktif" : ""}">${m.ad}</a>`).join("") +   // web: il/deniz klasörleri yalnızca mobil alt menüde (Bugün ve Arşiv zaten var)
    (ROL === "mudur" || ROL === "yukleyen" ? `<a href="#/onay" class="${k === "#/onay" ? "aktif" : ""}">✅ Onay${TUM.filter(onayBekliyor).length ? ` (${TUM.filter(onayBekliyor).length})` : ""}</a>` : "") +
    (ROL === "yonetici" ? `<a href="#/kullanicilar" class="${k === "#/kullanicilar" ? "aktif" : ""}">👥 Kullanıcılar</a>` : "") +
    (ROL === "yukleyen" ? `<a href="#/klasor" class="ykl ${k === "#/yukle" || k === "#/klasor" ? "aktif" : ""}">＋ Yükle</a>` : "") +
    kullaniciHtml("kullanici-web");
  temaUygula();
  const km = document.getElementById("kullaniciMobil"); if (km) km.innerHTML = kullaniciHtml("");
  const y = document.getElementById("yetki");
  if (y) y.innerHTML = OTURUM ? `<a href="#/giris">${ROL === "mudur" ? "Müdür" : ROL === "yukleyen" || ROL === "duzenleyen" ? "Yetkili" : "Hesap"} oturumu · Çıkış</a>` : `<a href="#/giris">Yetkili girişi</a>`;
  document.getElementById("altMenu").innerHTML =
    MENU.map((m) => `<a href="${m.yol}" class="${m.yol === k ? "aktif" : ""}"><i>${m.ikon}</i>${m.kisa}</a>`).join("");
}

/* ---------- Liste öğesi ---------- */
const onayRozeti = (k) => !ONAYLI_TURLER.includes(k.tur) ? "" : tamOnay(k) ? `<span class="rozet onay">✅ Onaylandı</span>` : `<span class="rozet bekle">⏳ Onay bekliyor${onaySayisi(k) ? ` · ${onaySayisi(k)}/${yonListe().length}` : ""}</span>`;
const xRozeti = (k) => ROL === "duzenleyen" && k.xpay ? `<span class="rozet xpay">𝕏 Paylaşıldı</span>` : "";
const gonderRozeti = (k) => bolgeMuduruMu() && GONDERILEBILIR.includes(k.tur) && k.gonderim ? `<span class="rozet gonder">📨 Gönderildi</span>` : "";
function oge(k, o = {}) {
  const t = T[k.tur];
  const tarihGoster = o.tarihGoster ?? ["il", "deniz"].includes(k.tur);
  const yeni = Date.now() - new Date(k.yuklemeZamani || k.tarih) < 2 * 3600 * 1000 ? `<span class="rozet yeni">YENİ</span>` : "";
  const etiket = k.tur === "il" ? k.il : k.tur === "deniz" && k.il ? "Deniz · " + k.il : t.ad;
  const ozet = k.metin ? `<p class="ozet">${esc(k.metin)}</p>` : "";
  return `<a class="oge t-${t.renk}" href="#/kayit/${k.id}">
    <div class="sira">
      <div><b>${esc(k.baslik)}</b>${tarihGoster ? `<span class="zaman">${tarihYaz(k.tarih)}</span>` : ""}</div>
      <div class="rozetler">${yeni}${onayRozeti(k)}${gonderRozeti(k)}${xRozeti(k)}<span class="rozet tur">${esc(etiket)}</span></div>
    </div>${ozet}${MESAJLI.includes(k.tur) ? `<span class="mesaj-chip" data-id="${k.id}" role="button">📂 ${["Mesaj", "PDF", k.jpeg_yol ? "X görseli" : ""].filter(Boolean).join(" · ")}</span>` : ""}</a>`;
}
const MESAJLI = ["il", "deniz", "saatlik", "bilgi", "kurum", "degerlendirme"];
const OPSIYONEL = ["bilgi", "kurum", "degerlendirme"];     // Vali Mesajı isteğe bağlı: boşsa uyarı çıkmaz
const GONDERILEBILIR = MESAJLI;                              // "Valiliğe gönderildi" işareti (Bölge Müdürü) mesajlı tüm türlerde
const GORSELLI = ["il", "deniz"];      // X (Twitter) görseli yalnızca uyarılarda olur, raporlarda yoktur
const gorselAdi = (k) => k.baslik.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() + (/\.png$/i.test(k.jpeg_yol || "") ? ".png" : ".jpg");
const xMetni = (k) => k.baslik;
let MESAJ_ACIK = null;
// Liste satırına dokununca (telefonda) PDF doğrudan açılır; "Vali Mesajı" rozetine dokununca kayıt sayfası mesaj açık gelir
document.addEventListener("click", async (ev) => {
  const chip = ev.target.closest && ev.target.closest(".mesaj-chip");
  if (chip) { ev.preventDefault(); MESAJ_ACIK = chip.dataset.id; location.hash = "#/kayit/" + chip.dataset.id; return; }
  const a = ev.target.closest && ev.target.closest("a.oge");
  if (!a || genis() || ev.ctrlKey || ev.metaKey) return;
  const k = TUM.find((x) => "#/kayit/" + x.id === a.getAttribute("href"));
  if (!k) return;
  ev.preventDefault(); ev.stopPropagation();
  location.hash = "#/pdf/" + k.id;
}, true);
const listeHtml = (l, o) => (l.length ? `<div class="liste">${l.map((k) => oge(k, o)).join("")}</div>` : `<p class="bos">Kayıt bulunmuyor.</p>`);

/* ---------- Sayfa: Bugün ---------- */
let FILTRE = "Tümü";
function sayfaBugun() {
  const bugun = sirala(TUM.filter((k) => k.gun === AYAR.bugun));
  const uyarilar = bugun.filter((k) => k.tur === "il");
  const denizler = bugun.filter((k) => k.tur === "deniz");
  const raporlar = bugun.filter((k) => !["il", "deniz"].includes(k.tur));
  if (FILTRE === "Deniz") FILTRE = "Tümü";
  const cipler = ["Tümü", ...AYAR.iller];
  const sonYuk = [...TUM].sort((a, b) => new Date(b.yuklemeZamani) - new Date(a.yuklemeZamani))[0];
  const sonSaat = (() => {
    if (!sonYuk) return "—";
    const z = new Date(sonYuk.yuklemeZamani), opt = { timeZone: "Europe/Istanbul" };
    const saat = z.toLocaleTimeString("tr-TR", { ...opt, hour: "2-digit", minute: "2-digit" });
    const gun = z.toLocaleDateString("sv-SE", opt);                       // YYYY-MM-DD (İstanbul)
    if (gun === AYAR.bugun) return saat;                                    // bugün yüklendiyse yalnız saat
    const dun = new Date(new Date(AYAR.bugun + "T12:00:00+03:00").getTime() - 86400000).toLocaleDateString("sv-SE", opt);
    return (gun === dun ? "Dün " : z.toLocaleDateString("tr-TR", { ...opt, day: "numeric", month: "short" }) + " ") + saat;
  })();
  const gunKisa = new Date(AYAR.bugun + "T12:00:00+03:00").toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", weekday: "long" });
  el().innerHTML = `
    <div class="ozet-seridi sadece-web">
      <div class="tile"><div class="ik">📅</div><div><b class="kucuk">${gunKisa}</b><span class="tile-et">Bugün</span></div></div>
      <div class="tile"><div class="ik" style="background:#e8f6ee">🕐</div><div><b class="kucuk daha-kucuk">${sonSaat}</b><span class="tile-et">Son yükleme</span></div></div>
    </div>
    <input class="arama" id="ara" type="search" placeholder="Ara: uyarı no, il veya metin…">
    <div id="aramaSonuc"></div>
    <div id="anaIcerik">
      <div class="gunbaslik mobil-only"><b>${gunYaz(AYAR.bugun)}</b><span>${bugun.length} kayıt · ${uyarilar.length} uyarı · ${denizler.length} deniz · ${raporlar.length} rapor</span></div>
      <div class="iki">
        <section class="sol">
          <h2>Bugünün Uyarıları <span class="say">${uyarilar.length}</span></h2>
          <div class="cipler" id="cipler">${cipler.map((c) => `<button class="cip ${c === FILTRE ? "aktif" : ""}" data-f="${esc(c)}">${esc(c)}</button>`).join("")}</div>
          <div id="uyariListe"></div>
          <h2 style="margin-top:22px">Bugünün Deniz Uyarıları <span class="say">${denizler.length}</span></h2>
          ${denizler.length ? listeHtml(denizler) : `<p class="bos">Bugün deniz uyarısı yayınlanmadı.</p>`}
        </section>
        <aside class="sag">
          <h2>Bugünün Raporları <span class="say">${raporlar.length}</span></h2>
          ${raporlar.length ? listeHtml(raporlar) : `<p class="bos">Bugün için rapor yüklenmedi.</p>`}
        </aside>
      </div>
    </div>`;
  const ciz = () => {
    const uygun = (k) => FILTRE === "Tümü" || k.il === FILTRE;
    const l = uyarilar.filter(uygun);
    document.getElementById("uyariListe").innerHTML = l.length ? listeHtml(l)
      : `<p class="bos">Bugün ${FILTRE === "Tümü" ? "" : esc(FILTRE) + " için "}uyarı yayınlanmadı.</p>`;
  };
  ciz();
  document.getElementById("cipler").onclick = (e) => {
    const f = e.target.dataset.f; if (!f) return;
    FILTRE = f;
    document.querySelectorAll(".cip").forEach((c) => c.classList.toggle("aktif", c.dataset.f === f));
    ciz();
  };
  const ara = document.getElementById("ara");
  ara.oninput = () => {
    const s = kucuk(ara.value.trim());
    document.getElementById("anaIcerik").style.display = s ? "none" : "";
    document.querySelector(".ozet-seridi").style.display = s ? "none" : "";
    document.getElementById("aramaSonuc").innerHTML = s
      ? `<h2>Arama Sonuçları</h2>` + listeHtml(sirala(TUM.filter((k) => kucuk(k.baslik + " " + (k.metin || "")).includes(s))))
      : "";
  };
}

/* ---------- Sayfa: İl uyarıları ---------- */
function sayfaIller() {
  el().innerHTML = `<h2>İl Uyarıları</h2><div class="izgara">${AYAR.iller.map((il) => {
    const l = TUM.filter((k) => k.tur === "il" && k.il === il);
    const sonu = sirala(l)[0];
    return `<a class="klasor" href="#/uyarilar/${encodeURIComponent(il)}"><div class="ikon">📁</div><b>${esc(il)}</b>
      <span>${l.length} uyarı${sonu ? `<br>son: ${esc(sonu.no)} nolu` : ""}</span></a>`;
  }).join("")}</div>`;
}
function sayfaDenizIller() {
  const ilsiz = TUM.filter((k) => k.tur === "deniz" && !ilListe("deniz").includes(k.il));
  const kutu = (ad, yol, l) => { const sonu = sirala(l)[0];
    return `<a class="klasor" href="#/deniz/${encodeURIComponent(yol)}"><div class="ikon">🌊</div><b>${esc(ad)}</b><span>${l.length} uyarı${sonu ? `<br>son: ${esc(sonu.no)} nolu` : ""}</span></a>`; };
  el().innerHTML = `<h2>Deniz Uyarıları</h2><div class="izgara">${ilListe("deniz").map((il) => kutu(il, il, TUM.filter((k) => k.tur === "deniz" && k.il === il))).join("")}${ilsiz.length ? kutu("İl belirtilmemiş", "-", ilsiz) : ""}</div>`;
}
function aramaliListe(baslik, yol, l) {
  el().innerHTML = `<div class="yol">${yol}</div><h2>${baslik} <span class="say">${l.length}</span></h2>
    <input class="arama" id="ara" type="search" placeholder="Numara veya metin ara…"><div id="liste">${listeHtml(l)}</div>`;
  const ara = document.getElementById("ara");
  ara.oninput = () => {
    const s = kucuk(ara.value.trim());
    document.getElementById("liste").innerHTML = listeHtml(l.filter((k) => kucuk(k.baslik + " " + (k.metin || "")).includes(s)));
  };
}

/* ---------- Sayfa: Raporlar ---------- */
function sayfaRaporlar() {
  const turler = ["omgi", "sabah", "aksam", "saatlik", "balikci", "olcum", "bilgi", "kurum", "degerlendirme"];
  el().innerHTML = `<h2>Raporlar</h2><div class="izgara">${turler.map((tr) => {
    const l = TUM.filter((k) => k.tur === tr);
    const sonu = sirala(l)[0];
    return `<a class="klasor" href="#/raporlar/${tr}"><div class="ikon">${T[tr].ikon}</div><b>${esc(T[tr].coklu)}</b>
      <span>${l.length} kayıt${sonu ? `<br>son: ${esc(sonu.gun.split("-").reverse().join("."))}` : ""}</span></a>`;
  }).join("")}</div>`;
}

/* ---------- Gelişmiş arama (Arşiv): tarih aralığı, tür, il, metin — tarayıcıda çalışır, sunucuya istek yok ---------- */
let GA = { metin: "", tur: "", il: "", bas: "", bit: "", sayfa: 1 };
const GA_SAYFA = 40;
const gaDolu = () => !!(GA.metin.trim() || GA.tur || GA.il || GA.bas || GA.bit);
function gaFiltre() {
  const s = fold(GA.metin.trim());
  return sirala(TUM.filter((k) => (!GA.tur || k.tur === GA.tur) && (!GA.il || k.il === GA.il) && (!GA.bas || k.gun >= GA.bas) && (!GA.bit || k.gun <= GA.bit)
    && (!s || fold(`${k.baslik} ${k.no} ${k.il} ${k.metin || ""}`).includes(s))));
}
function gaCiz() {
  const kutu = document.getElementById("gaSonuc"), gun = document.querySelector(".gun-duzen");
  if (!kutu) return;
  const dolu = gaDolu();
  document.getElementById("gaTemizle").hidden = !dolu;
  if (gun) gun.hidden = dolu;
  if (!dolu) { kutu.innerHTML = ""; return; }
  const l = gaFiltre(), goster = l.slice(0, GA.sayfa * GA_SAYFA);
  kutu.innerHTML = `<div class="gunbaslik"><b>Arama sonucu</b><span>${l.length} kayıt</span></div>${l.length ? listeHtml(goster) : `<p class="bos">Bu ölçütlere uyan kayıt bulunamadı.</p>`}
    ${l.length > goster.length ? `<button class="dugme d-ikinci genis" id="gaDaha">Daha fazla göster (${l.length - goster.length} kayıt daha)</button>` : ""}`;
  const d = document.getElementById("gaDaha"); if (d) d.onclick = () => { GA.sayfa++; gaCiz(); };
}
function gaKur() {
  const al = (id) => document.getElementById(id);
  [["gaMetin", "metin"], ["gaTur", "tur"], ["gaIl", "il"], ["gaBas", "bas"], ["gaBit", "bit"]].forEach(([id, ad]) => {
    const e = al(id); e.value = GA[ad];
    e.oninput = e.onchange = () => { GA[ad] = e.value; GA.sayfa = 1; gaCiz(); };
  });
  al("gaTemizle").onclick = () => { GA = { metin: "", tur: "", il: "", bas: "", bit: "", sayfa: 1 }; ["gaMetin", "gaTur", "gaIl", "gaBas", "gaBit"].forEach((id) => (al(id).value = "")); gaCiz(); };
  gaCiz();
}

/* ---------- Sayfa: Günlük arşiv ---------- */
function sayfaGun(gun) {
  const g = gun || AYAR.bugun;
  const l = sirala(TUM.filter((k) => k.gun === g));
  const grup = [["il", "İl Uyarıları"], ["deniz", "Deniz Uyarıları"], ["omgi", "OMGİ Kontrol"], ["sabah", "Sabah Raporu"], ["aksam", "Akşam Raporu"], ["saatlik", "Saatlik Raporlar"], ["balikci", "Balıkçı Uyarıları"], ["olcum", "Ölçüm Verileri"], ["bilgi", "Bilgi Notları"], ["kurum", "Kurum Yazıları"], ["degerlendirme", "Meteorolojik Değerlendirmeler"]];
  const sayi = {}; TUM.forEach((k) => (sayi[k.gun] = (sayi[k.gun] || 0) + 1));
  const gunler = Object.keys(sayi).sort().reverse().slice(0, 14);
  el().innerHTML = `<h2>Arşiv</h2>
    <details class="gelismis" ${gaDolu() ? "open" : ""}><summary>🔎 Gelişmiş arama <small>tarih aralığı · tür · il · metin</small></summary>
      <div class="ga-izgara">
        <label class="ga-metin">Numara / metin<input id="gaMetin" type="search" placeholder="Örn. 164 veya fırtına"></label>
        <label>Tür<select id="gaTur"><option value="">Tüm türler</option>${Object.entries(T).map(([k, v]) => `<option value="${k}">${v.ikon} ${esc(v.ad)}</option>`).join("")}</select></label>
        <label>İl<select id="gaIl"><option value="">Tüm iller</option>${AYAR.iller.map((x) => `<option>${esc(x)}</option>`).join("")}</select></label>
        <label>Başlangıç<input type="date" id="gaBas" max="${AYAR.bugun}"></label>
        <label>Bitiş<input type="date" id="gaBit" max="${AYAR.bugun}"></label>
        <button type="button" class="dugme d-ikinci" id="gaTemizle" hidden>✕ Temizle</button>
      </div>
    </details>
    <div id="gaSonuc"></div>
    <div class="gun-duzen">
      <aside class="gun-yan">
        <label for="gunSec">Tarih seçin</label><input type="date" id="gunSec" value="${g}" max="${AYAR.bugun}">
        <div class="sadece-web"><h3>Son günler</h3><div class="gun-liste">${gunler.map((x) => `<a href="#/gun/${x}" class="${x === g ? "aktif" : ""}"><span>${gunYaz(x)}</span><b>${sayi[x]}</b></a>`).join("")}</div></div>
      </aside>
      <section class="gun-icerik">
        <div class="gunbaslik"><b>${gunYaz(g)}</b><span>${l.length} kayıt</span></div>
        ${l.length ? grup.map(([tr, ad]) => {
          const p = l.filter((k) => k.tur === tr);
          return p.length ? `<h3>${T[tr].ikon} ${ad} (${p.length})</h3>${listeHtml(p)}` : "";
        }).join("") : `<p class="bos">Bu tarihte yüklenmiş kayıt yok.</p>`}
      </section>
    </div>`;
  document.getElementById("gunSec").onchange = (e) => { if (e.target.value) location.hash = "#/gun/" + e.target.value; };
  gaKur();
}

/* ---------- Sayfa: Kayıt detayı ---------- */
async function sayfaKayit(id) {
  const k = TUM.find((x) => x.id === id);
  if (!k) { el().innerHTML = `<p class="bos">Kayıt bulunamadı.</p>`; return; }
  const t = T[k.tur], yetkili = !!sifreAl(), duzeltebilir = ROL === "yukleyen" || ROL === "mudur" || ROL === "duzenleyen";
  const yol = k.tur === "il" ? `<a href="#/uyarilar">İl Uyarıları</a> › <a href="#/uyarilar/${encodeURIComponent(k.il)}">${esc(k.il)}</a>`
    : k.tur === "deniz" ? `<a href="#/deniz">Deniz Uyarıları</a>${k.il ? ` › <a href="#/deniz/${encodeURIComponent(k.il)}">${esc(k.il)}</a>` : ""}`
    : `<a href="#/raporlar">Raporlar</a> › <a href="#/raporlar/${k.tur}">${esc(t.coklu)}</a>`;
  el().innerHTML = `<div class="yol"><a href="#/">Bugün</a> › ${yol}</div>
    <div class="kart ${MESAJLI.includes(k.tur) ? "" : "sadece-pdf"}">
      <div class="kbas"><div><h1>${esc(k.baslik)}</h1><span class="tarih">${tarihYaz(k.tarih)}</span></div>
        <span class="rozet tur" style="background:var(--acik);color:var(--lacivert)">${esc(t.ad)}</span></div>
      <div class="detay-grid">
        <div class="d-sol">
          <button class="dugme d-ana genis" id="mesajAc" ${genis() ? "hidden" : ""}>💬 ${t.metin === "Vali Mesajı" ? "Vali Mesajını Aç" : "Notu Aç"}</button>
          <div id="mesajKutu" ${genis() ? "" : "hidden"}>
          <div class="metin-bas"><span class="metin-etiket">💬 ${esc(t.metin)}</span><span class="yazi-dugme"><button type="button" class="dugme d-ikinci" id="yaziK" aria-label="Yazıyı küçült">A−</button><button type="button" class="dugme d-ikinci" id="yaziB" aria-label="Yazıyı büyüt">A+</button></span></div>
          <div class="metin ${k.metin ? "" : "bosmetin"}" id="metin">${k.metin ? esc(k.metin) : "Bu kayıt için metin girilmemiş."}</div></div>
          ${bolgeMuduruMu() && GONDERILEBILIR.includes(k.tur) ? `<div class="gonder-panel ${k.gonderim ? "tamam" : ""}"><span>${k.gonderim ? `📨 Valiliğe gönderildi · ${tarihYaz(k.gonderim.zaman)}` : "📨 Valiliğe gönderilmedi"}</span>${k.gonderim ? `<button class="dugme d-ikinci kucuk" id="gonderGeri">↩ Kaldır</button>` : `<button class="dugme d-ana kucuk gonder-dugme" id="gonderVer">📨 Gönderildi olarak işaretle</button>`}</div>` : ""}
          ${ROL === "duzenleyen" ? `<div class="gonder-panel ${k.xpay ? "tamam" : ""}"><span>${k.xpay ? `𝕏'te paylaşıldı · ${tarihYaz(k.xpay.zaman)}` : "𝕏'te paylaşılmadı"}</span>${k.xpay ? `<button class="dugme d-ikinci kucuk" id="xGeri">↩ Kaldır</button>` : `<button class="dugme d-ana kucuk gonder-dugme" id="xVer">𝕏'te paylaşıldı olarak işaretle</button>`}</div>` : ""}
          ${ONAYLI_TURLER.includes(k.tur) ? `<div class="onay-panel"><div class="onay-panel-bas">Müdür onayları <b>${onaySayisi(k)} / ${onaycilar().length}</b></div>${onayHucreleri(k, true)}</div>` : ""}
          <div class="dugmeler" id="mesajBtn" ${genis() ? "" : "hidden"} style="margin-top:12px">
            ${k.metin ? `<button class="dugme d-ana" id="kopyalaMetin">📋 Metni Kopyala</button>` : ""}
            ${duzeltebilir ? `<button class="dugme d-ikinci" id="duzenle">✏️ Metni Düzelt</button>` : ""}
          </div>
        </div>
        <div class="d-sag">
          <h3>PDF Dosyası</h3>
          <div class="dugmeler">
            <a class="dugme d-ana" id="pdfAc" href="#/kayit/${k.id}" target="_blank" rel="noopener">📄 PDF'i Aç</a>
            <a class="dugme d-ikinci" id="pdfIndir" href="#/kayit/${k.id}" download="${esc(dosyaAdi(k))}">⬇️ İndir</a>
            ${ROL === "yukleyen" && genis() ? "" : `<button class="dugme d-ikinci" id="paylas">📤 PDF'i Paylaş</button>`}
            ${ROL === "yukleyen" && genis() && !MAIL_YOK.includes(k.tur) ? `<button class="dugme d-ikinci" id="mailHazirla">✉️ Mail hazırla</button>` : ""}
          </div>
          ${PDF_GOMULU ? `<iframe class="onizleme" id="onizleme" title="PDF önizleme"></iframe>` : ""}
          ${k.jpeg_yol ? `<h3 class="x-bas">X Görseli</h3>
            <img class="x-gorsel" id="xGorsel" alt="${esc(k.baslik)} görseli" loading="lazy">
            <div class="dugmeler">
              <button class="dugme d-ana" id="xPaylas">𝕏'te Paylaş</button>
              <button class="dugme d-ikinci" id="xIndir">⬇️ Görseli İndir</button>
            </div>` : ""}
        </div>
      </div>
      ${yetkili ? `<button class="dugme d-tehlike genis" id="sil">Bu kaydı sil</button>` : ""}
      <div class="durum" id="durum"></div>
    </div>`;

  const durum = document.getElementById("durum");
  const mAc = document.getElementById("mesajAc");
  const mesajGoster = (g) => { document.getElementById("mesajKutu").hidden = !g; document.getElementById("mesajBtn").hidden = !g; mAc.style.display = g || genis() ? "none" : ""; };
  mAc.onclick = () => mesajGoster(true);
  const pAc = document.getElementById("pdfAc");
  if (pAc) pAc.addEventListener("click", async (ev) => { if (!genis() || !PDF_GOMULU) { ev.preventDefault(); location.hash = "#/pdf/" + k.id; return; } if (pAc.getAttribute("href").startsWith("blob:")) return; ev.preventDefault(); const w = window.open("", "_blank"); try { const u = await pdfBlobUrl(k); if (w) w.location = u; } catch (e) { if (w) w.close(); bildir("PDF açılamadı"); } });
  if (MESAJ_ACIK === k.id) mesajGoster(true);
  MESAJ_ACIK = null;
  const yaziDegis = (d) => { tercihYaz("yazi", String(Math.min(YAZI_KADEME - 1, Math.max(0, (+tercih("yazi", "0") || 0) + d)))); yaziUygula(); };
  document.getElementById("yaziK").onclick = () => yaziDegis(-1);
  document.getElementById("yaziB").onclick = () => yaziDegis(1);
  const kop = document.getElementById("kopyalaMetin");
  if (kop) kop.onclick = async () => {
    if (await kopyala(k.metin)) bildir("Metin kopyalandı");
    else { const r = document.createRange(); r.selectNodeContents(document.getElementById("metin"));
      getSelection().removeAllRanges(); getSelection().addRange(r); bildir("Kopyalanamadı, metin seçildi: elle kopyalayın"); }
  };
  // PDF'i önceden indir (blob): paylaşırken parmak hareketi süresi dolmasın, indirme/önizleme bu adresten çalışsın
  let dosya = null;
  const hazir = pdfImza(k).then((u) => fetch(u)).then((r) => { if (!r.ok) throw new Error("PDF indirilemedi"); return r.blob(); }).then((b) => {
    const pdf = new Blob([b], { type: "application/pdf" });
    dosya = new File([pdf], dosyaAdi(k), { type: "application/pdf" });
    const u = URL.createObjectURL(pdf);
    const on = document.getElementById("onizleme"), ac = document.getElementById("pdfAc"), ind = document.getElementById("pdfIndir");
    if (on) on.src = u; if (ac) ac.href = u; if (ind) ind.href = u;
  }).catch(() => { pdfImza(k).then((u) => { const on = document.getElementById("onizleme"); if (on) on.src = u; }).catch(() => {}); });
  const paylasB = document.getElementById("paylas");
  if (paylasB) paylasB.onclick = async () => {
    await hazir;
    if (dosya && navigator.canShare && navigator.canShare({ files: [dosya] })) {
      try { await navigator.share({ files: [dosya], title: k.baslik }); }
      catch (e) { if (!e || e.name !== "AbortError") bildir("PDF paylaşılamadı"); }
      return;
    }
    // Bu cihaz/tarayıcı dosya paylaşmayı desteklemiyor (ör. bilgisayar): PDF'i indir
    if (dosya) {
      const a = document.createElement("a"); a.href = URL.createObjectURL(dosya); a.download = dosya.name;
      document.body.appendChild(a); a.click(); a.remove();
      bildir("Bu cihaz paylaşımı desteklemiyor, PDF indirildi");
    } else bildir("PDF alınamadı, tekrar deneyin");
  };
  let gdosya = null;                                        // X görseli: paylaşmak için önceden indirilir
  const gorselHazir = !k.jpeg_yol ? Promise.resolve() : gorselImza(k).then((u) => fetch(u)).then((r) => { if (!r.ok) throw new Error("Görsel indirilemedi"); return r.blob(); }).then((b) => {
    gdosya = new File([b], gorselAdi(k), { type: b.type || "image/jpeg" });
    const g = document.getElementById("xGorsel"); if (g) g.src = URL.createObjectURL(b);
  }).catch(() => { gorselImza(k).then((u) => { const g = document.getElementById("xGorsel"); if (g) g.src = u; }).catch(() => {}); });
  { const g = document.getElementById("xGorsel"); if (g) g.onerror = () => { g.style.display = "none"; }; }   // görsel gelmezse boş kutu durmasın
  const gorselIndir = () => { if (!gdosya) return bildir("Görsel alınamadı, tekrar deneyin"); const a = document.createElement("a"); a.href = URL.createObjectURL(gdosya); a.download = gdosya.name; document.body.appendChild(a); a.click(); a.remove(); };
  const xInd = document.getElementById("xIndir");
  if (xInd) xInd.onclick = async () => { await gorselHazir; gorselIndir(); };
  const xPay = document.getElementById("xPaylas");
  if (xPay) xPay.onclick = async () => {
    await gorselHazir;
    if (gdosya && navigator.canShare && navigator.canShare({ files: [gdosya] })) {     // telefon: paylaş listesinden X seçilir
      try { await navigator.share({ files: [gdosya], title: k.baslik, text: xMetni(k) }); }
      catch (e) { if (!e || e.name !== "AbortError") bildir("Görsel paylaşılamadı"); }
      return;
    }
    gorselIndir();                                                                     // bilgisayar: görsel iner, X yazma penceresi açılır
    window.open("https://x.com/intent/post?text=" + encodeURIComponent(xMetni(k)), "_blank", "noopener");
    bildir("Görsel indirildi, X açıldı: görseli gönderiye ekleyin", 5000);
  };
  { const mb = document.getElementById("mailHazirla");
    if (mb) mb.onclick = async () => { mb.disabled = true; try { await mailHazirla(k); } catch (e) { durum.innerHTML = `<span class="hata">${esc(e.message)}</span>`; } mb.disabled = false; }; }
  for (const [bid, deger] of [["xVer", true], ["xGeri", false]]) {
    const b = document.getElementById(bid);
    if (b) b.onclick = async () => {
      if (!deger && !(await onayKutusu("X'te paylaşıldı işareti kaldırılsın mı?"))) return;
      b.disabled = true;
      try { await kayitXPaylasildi(k.id, deger); await yenile(); sayfaKayit(id); bildir(deger ? "X'te paylaşıldı olarak işaretlendi" : "İşaret kaldırıldı"); }
      catch (e) { durum.innerHTML = `<span class="hata">${esc(e.message)}</span>`; b.disabled = false; }
    };
  }
  for (const [bid, deger] of [["gonderVer", true], ["gonderGeri", false]]) {
    const b = document.getElementById(bid);
    if (b) b.onclick = async () => {
      if (!deger && !(await onayKutusu("Gönderildi işareti kaldırılsın mı?"))) return;
      b.disabled = true;
      try { await kayitGonderildi(k.id, deger); await yenile(); sayfaKayit(id); bildir(deger ? "Gönderildi olarak işaretlendi" : "İşaret kaldırıldı"); }
      catch (e) { durum.innerHTML = `<span class="hata">${esc(e.message)}</span>`; b.disabled = false; }
    };
  }
  el().querySelectorAll(".onay-panel .onay-dugme, .onay-panel .geri-dugme").forEach((b) => b.onclick = async () => {
    const deger = b.classList.contains("onay-dugme");
    if (!deger && !(await onayKutusu("Onayınız geri alınsın mı?"))) return;
    b.disabled = true;
    try { await kayitOnayla(k.id, deger); await yenile(); menuCiz(); sayfaKayit(id); bildir(deger ? "Onaylandı" : "Onayınız geri alındı"); }
    catch (e) { durum.innerHTML = `<span class="hata">${esc(e.message)}</span>`; b.disabled = false; }
  });
  const duz = document.getElementById("duzenle");
  if (duz) duz.onclick = () => {
    mesajGoster(true);
    document.getElementById("metin").outerHTML = `<textarea id="metinKutu" rows="9">${esc(k.metin || "")}</textarea>`;
    duz.textContent = "💾 Kaydet";
    duz.onclick = async () => {
      try {
        await metinKaydet(k.id, document.getElementById("metinKutu").value);
        await yenile(); sayfaKayit(id); bildir("Metin kaydedildi");
      } catch (e) { durum.innerHTML = `<span class="hata">${esc(e.message)}</span>`; }
    };
  };
  const sil = document.getElementById("sil");
  if (sil) sil.onclick = async () => {
    if (!(await onayKutusu(`"${k.baslik}" silinsin mi?\nBu işlem geri alınamaz.`))) return;
    try {
      await kayitSil(k);
      await yenile(); location.hash = "#/"; bildir("Kayıt silindi");
    } catch (e) { durum.innerHTML = `<span class="hata">${esc(e.message)}</span>`; }
  };
}

/* ---------- Sayfa: Yükleme ---------- */
let YENI_GIRIS = false;
function sayfaGiris() {
  if (OTURUM) {
    if (YENI_GIRIS) {       // giriş formundan yeni gelindiyse role göre doğru sayfaya git
      YENI_GIRIS = false;
      if (onayYetkili()) { location.hash = "#/onay"; return; }
      if (ROL === "yukleyen" && genis()) { location.hash = "#/klasor"; return; }
      if (location.hash !== "#/") { location.hash = "#/"; return; }
      yonlendir().catch(() => {}); return;
    }
    const ad = ROL === "mudur" ? "Müdür" : ROL === "yukleyen" ? "Yükleme yetkilisi" : ROL === "duzenleyen" ? "Düzenleme yetkilisi" : ROL === "yonetici" ? "Sistem yöneticisi" : "Görüntüleme hesabı";
    el().innerHTML = `<h2>Hesap</h2><div class="kart dar"><p style="margin-top:0">Giriş yapıldı: <b>${esc(OTURUM.email || "")}</b><br><span style="color:var(--soluk)">${ad}</span></p>
      ${ROL === "yukleyen" && !genis() ? `<p style="color:var(--soluk);font-size:14px">Yükleme yalnızca bilgisayardan yapılır.</p>` : ""}
      ${ROL === "mudur" ? `<a class="dugme d-ana genis" style="margin-bottom:10px" href="#/onay">✅ Onay bekleyen uyarılar</a><button type="button" class="dugme d-ikinci genis" style="margin-bottom:10px" data-tercih>⚙️ Tercihler</button>` : ""}
      ${ROL === "yukleyen" && genis() ? `<a class="dugme d-ana genis" style="margin-bottom:10px" href="#/klasor">＋ Yükleme sayfası</a>` : ""}
      ${ROL === "yonetici" ? `<a class="dugme d-ana genis" style="margin-bottom:10px" href="#/kullanicilar">👥 Kullanıcılar</a><button type="button" class="dugme d-ikinci genis" style="margin-bottom:10px" data-tercih>⚙️ Tercihler</button>` : ""}
      <button class="dugme d-ikinci genis" id="cikis">Çıkış yap</button></div>`;
    document.getElementById("cikis").onclick = async () => { await cikisYap(); };
    return;
  }
  el().innerHTML = `<h2>Giriş</h2><div class="kart dar">
    <p style="margin-top:0;color:var(--soluk);font-size:14px">Bu arşiv yalnızca kurum personeline açıktır. Kullanıcı adınız ve parolanızla giriş yapın.</p>
    <label>Kullanıcı adı</label><input type="text" id="eposta" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="örn. samsunbolge">
    <label>Parola</label><input type="password" id="sifre" autocomplete="current-password">
    <button class="dugme d-ana genis" id="gir">Giriş</button><div class="durum" id="durum"></div></div>`;
  const gir = async () => {
    const d = document.getElementById("durum"); d.textContent = "Giriş yapılıyor…";
    const { error } = await sb.auth.signInWithPassword({ email: girisEposta(document.getElementById("eposta").value), password: document.getElementById("sifre").value });
    if (error) { d.innerHTML = `<span class="hata">${/invalid login/i.test(error.message) ? "Kullanıcı adı veya parola hatalı." : esc(hataMetni(error))}</span>`; return; }
    YENI_GIRIS = true; bildir("Giriş yapıldı");   // oturum olayı sayfayı yeniler
  };
  document.getElementById("gir").onclick = gir;
  document.getElementById("sifre").onkeydown = (e) => { if (e.key === "Enter") gir(); };
  gozEkle();
}

/* ---------- Mail taslağı (.eml): Outlook'ta düzenlenebilir taslak olarak açılır, PDF ekli gelir ---------- */
const MAIL_YOK = [];                                                    // tüm kayıt türlerinde mail taslağı hazırlanabilir
const MAIL_UYARI = ["il", "deniz", "balikci"];                         // konu "… Uyarısı", gövde "… uyarısı ektedir." (diğerlerinde "… ektedir.")
const bayt64 = (u8) => { let t = ""; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(t); };
const satirla64 = (b) => b.replace(/.{1,76}/g, "$&\r\n");
const asciiAd = (a) => a.replace(/[ıİ]/g, (c) => (c === "ı" ? "i" : "I")).replace(/ş/g, "s").replace(/Ş/g, "S").replace(/ğ/g, "g").replace(/Ğ/g, "G").replace(/ü/g, "u").replace(/Ü/g, "U").replace(/ö/g, "o").replace(/Ö/g, "O").replace(/ç/g, "c").replace(/Ç/g, "C").replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
function baslikKodla(metin) {              // RFC 2047: uzun Türkçe konu satırı ≤45 baytlık parçalara bölünür
  const te = new TextEncoder(), parcalar = []; let cur = "";
  for (const ch of metin) { if (te.encode(cur + ch).length > 45) { parcalar.push(cur); cur = ""; } cur += ch; }
  if (cur) parcalar.push(cur);
  return parcalar.map((x) => "=?UTF-8?B?" + bayt64(te.encode(x)) + "?=").join("\r\n ");
}
function emlOlustur({ konu, govde, ekAd, ekBayt }) {
  const te = new TextEncoder(), sinir = "=_arsiv_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  const ek = ekAd.replace(/\.pdf$/i, "") + ".pdf", kod = '"' + baslikKodla(ek) + '"';   // dosya adı RFC 2047 (Outlook'un en iyi okuduğu biçim)
  return ["MIME-Version: 1.0", "X-Unsent: 1",
    "To: ",
    "Subject: " + baslikKodla(konu),
    `Content-Type: multipart/mixed; boundary="${sinir}"`, "", "",
    "--" + sinir, "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "",
    satirla64(bayt64(te.encode(govde))),
    "--" + sinir, `Content-Type: application/pdf;\r\n\tname=${kod}`,
    "Content-Transfer-Encoding: base64",
    `Content-Disposition: attachment;\r\n\tfilename=${kod}`, "",
    satirla64(bayt64(ekBayt)),
    "--" + sinir + "--", ""].join("\r\n");
}
async function mailHazirla(k) {
  if (ONAYLI_TURLER.includes(k.tur) && !tamOnay(k)) {          // onay beklemeyen acil uyarı olabilir: bilgi verilir, yine de hazırlanabilir
    const eksik = onaycilar().filter((y) => !(k.onaylar && k.onaylar[y.eposta.toLowerCase()])).map((y) => esc(y.ad)).join(", ");
    const ok = await onayKutusu(`<p><b>Bu uyarı henüz tam onaylanmadı</b> (${onaySayisi(k)} / ${onaycilar().length}).</p><p>Onay bekleyen: ${eksik}.</p><p>Acil bir durum varsa yine de mail taslağı hazırlayabilirsiniz.</p>`, "Yine de hazırla", "Vazgeç", true);
    if (!ok) return;
  }
  const ad = String(k.dosya_adi || "").trim(), bitis = /uyar[ıi]/i.test(ad.toLocaleLowerCase("tr")), uyariTuru = MAIL_UYARI.includes(k.tur);
  const konu = ad ? ad + (uyariTuru && !bitis ? " Uyarısı" : "") : k.baslik;
  const govde = ad ? ad + (uyariTuru && !bitis ? " uyarısı ektedir." : " ektedir.") : k.baslik + " ektedir.";
  const r = await fetch(await pdfImza(k));
  if (!r.ok) throw new Error("PDF indirilemedi");
  const eml = emlOlustur({ konu, govde, ekAd: ad || dosyaAdi(k).replace(/\.pdf$/i, ""), ekBayt: new Uint8Array(await r.arrayBuffer()) });
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([eml], { type: "message/rfc822" }));
  a.download = (ad || k.baslik).replace(/[\\/:*?"<>|]/g, "_") + ".eml";
  document.body.appendChild(a); a.click(); a.remove();
  bildir("Taslak indirildi: dosyayı açın, Outlook'ta taslak olarak görünür; alıcıları siz seçersiniz", 6000);
}
/* ---------- Sayfa: Şifre değiştir (yönetici hesapları) ---------- */
function sayfaSifre() {
  if (!sifreDegistirir()) return sayfaGiris();
  el().innerHTML = `<h2>Şifremi değiştir</h2><div class="kart dar">
    <p style="margin-top:0;color:var(--soluk);font-size:14px">${esc(kullaniciAdi())} · en az 10 karakter olmalı.</p>
    <label>Mevcut şifre</label><input type="password" id="eskiSifre" autocomplete="current-password">
    <label>Yeni şifre</label><input type="password" id="yeniSifre" autocomplete="new-password">
    <label>Yeni şifre (tekrar)</label><input type="password" id="yeniSifre2" autocomplete="new-password">
    <button class="dugme d-ana genis" id="sifreKaydet">Şifreyi değiştir</button><div class="durum" id="durum"></div></div>`;
  gozEkle();
  const d = document.getElementById("durum"), v = (i) => document.getElementById(i).value;
  document.getElementById("sifreKaydet").onclick = async (ev) => {
    const eski = v("eskiSifre"), yeni = v("yeniSifre");
    if (!eski) { d.innerHTML = `<span class="hata">Mevcut şifrenizi yazın.</span>`; return; }
    if (yeni.length < 10) { d.innerHTML = `<span class="hata">Yeni şifre en az 10 karakter olmalı.</span>`; return; }
    if (yeni !== v("yeniSifre2")) { d.innerHTML = `<span class="hata">Yeni şifreler aynı değil.</span>`; return; }
    if (yeni === eski) { d.innerHTML = `<span class="hata">Yeni şifre mevcut şifreden farklı olmalı.</span>`; return; }
    ev.target.disabled = true; d.textContent = "Kontrol ediliyor…";
    try {
      const g = await sb.auth.signInWithPassword({ email: OTURUM.email, password: eski });
      if (g.error) throw new Error("Mevcut şifre hatalı.");
      const { error } = await sb.auth.updateUser({ password: yeni });
      if (error) throw new Error(/different|same/i.test(error.message) ? "Yeni şifre mevcut şifreden farklı olmalı." : /weak|short|least/i.test(error.message) ? "Şifre çok zayıf; daha uzun ve farklı bir şifre seçin." : hataMetni(error));
      bildir("Şifre değiştirildi"); location.hash = "#/giris";
    } catch (e) { d.innerHTML = `<span class="hata">${esc(e.message)}</span>`; ev.target.disabled = false; }
  };
}

/* ---------- Sayfa: Müdür onayı ---------- */
function sayfaOnay() {
  if (ROL !== "mudur" && ROL !== "yukleyen") return sayfaGiris();
  const mudur = onayYetkili(), bolge = bolgeMuduruMu();
  const uyarilar = TUM.filter((k) => ONAYLI_TURLER.includes(k.tur));
  const bekleyen = sirala(uyarilar.filter(onayBekliyor));
  const tamam = mudur
    ? uyarilar.filter(benOnayladim).sort((a, b) => new Date(b.onaylar[benimEposta()]) - new Date(a.onaylar[benimEposta()])).slice(0, 10)
    : sirala(uyarilar.filter(tamOnay)).slice(0, 10);
  const gonderHtml = (k) => !bolge ? "" : k.gonderim
    ? `<span class="onay-durum tamam">📨 Valiliğe gönderildi · ${kisaZaman(k.gonderim.zaman)}</span><button class="dugme d-ikinci gonder-geri" data-id="${k.id}">↩ Gönderildi işaretini kaldır</button>`
    : `<button class="dugme d-ana gonder-dugme" data-id="${k.id}">📨 Valiliğe gönderdim, işaretle</button>`;
  const kart = (k) => `<div class="kart onay-kart"><a class="onay-baslik" href="#/kayit/${k.id}"><b>${esc(k.baslik)}</b><span class="zaman">${tarihYaz(k.tarih)}</span></a>
      ${k.metin ? `<p class="ozet">${esc(k.metin)}</p>` : ""}
      ${onayHucreleri(k, true)}
      <div class="dugmeler"><button class="dugme d-ikinci pdf-ac" data-id="${k.id}">📄 PDF'i Aç</button>${gonderHtml(k)}</div></div>`;
  const bugun = uyarilar.filter((k) => tamOnay(k) && gunAl(k.tarih) === gunAl(new Date())).length;
  el().innerHTML = `<h2>${mudur ? "Onayınızı bekleyen uyarılar" : "Müdür onayı durumu"} <span class="sayi">${bekleyen.length}</span></h2>
    ${mudur ? "" : `<p class="onay-ozet-satir">⏳ <b>${bekleyen.length}</b> uyarının onayı tamamlanmadı · ✅ bugünkü uyarılardan <b>${bugun}</b> tanesi tam onaylı</p>`}
    ${bekleyen.length ? bekleyen.map(kart).join("") : `<p class="bos">${mudur ? "Onayınızı bekleyen uyarı yok." : "Onay bekleyen uyarı yok."}</p>`}
    ${tamam.length ? `<h3 style="margin-top:26px">${mudur ? "Son onayladıklarınız" : "Son tam onaylananlar"}</h3>${tamam.map(kart).join("")}` : ""}<div class="durum" id="durum"></div>`;
  const hata = (b, e) => { document.getElementById("durum").innerHTML = `<span class="hata">${esc(e.message)}</span>`; b.disabled = false; };
  el().querySelectorAll(".pdf-ac").forEach((b) => b.onclick = () => { location.hash = "#/pdf/" + b.dataset.id; });
  el().querySelectorAll(".onay-dugme, .geri-dugme").forEach((b) => b.onclick = async () => {
    const ver = b.classList.contains("onay-dugme");
    if (!ver && !(await onayKutusu("Onayınız geri alınsın mı?"))) return;
    b.disabled = true;
    try { await kayitOnayla(b.dataset.id, ver); await yenile(); menuCiz(); sayfaOnay(); bildir(ver ? "Onaylandı" : "Onayınız geri alındı"); } catch (e) { hata(b, e); }
  });
  el().querySelectorAll(".gonder-dugme, .gonder-geri").forEach((b) => b.onclick = async () => {
    const ver = b.classList.contains("gonder-dugme");
    if (!ver && !(await onayKutusu("Gönderildi işareti kaldırılsın mı?"))) return;
    b.disabled = true;
    try { await kayitGonderildi(b.dataset.id, ver); await yenile(); sayfaOnay(); bildir(ver ? "Gönderildi olarak işaretlendi" : "İşaret kaldırıldı"); } catch (e) { hata(b, e); }
  });
}
function onayKarti() {
  if ((ROL !== "mudur" && ROL !== "yukleyen") || !document.getElementById("icerik") || (location.hash && location.hash !== "#/")) return;
  const n = TUM.filter(onayBekliyor).length, mudur = onayYetkili();
  const baslik = mudur ? (n ? `${n} uyarı onayınızı bekliyor` : "Onayınızı bekleyen uyarı yok") : (n ? `${n} uyarının müdür onayı tamamlanmadı` : "Onay bekleyen uyarı yok");
  const alt = mudur ? (n ? "Görüntülemek ve onaylamak için dokunun" : "Yeni uyarılar yüklenince burada görünür") : "Ayrıntı için dokunun";
  el().insertAdjacentHTML("afterbegin", `<a class="kart bildirim-kart onay-ozet ${n ? "var" : ""}" id="onayKart" href="#/onay"><p style="margin:0"><b>${n ? "⏳" : "✅"} ${baslik}</b><span style="display:block;color:var(--soluk);font-size:14px;margin-top:4px">${alt}</span></p></a>`);
}

function sayfaYukle() {
  if (!genis()) {
    el().innerHTML = `<h2>Yükleme bilgisayardan yapılır</h2><div class="kart dar"><p style="margin:0">Uyarı ve rapor yükleme yalnızca bilgisayardaki web sitesinden yapılır. Telefonda kayıtları görüntüleyebilir, kopyalayabilir ve paylaşabilirsiniz.</p><a class="dugme d-ana genis" style="margin-top:14px" href="#/">Ana sayfaya dön</a></div>`;
    return;
  }
  if (ROL !== "yukleyen") return sayfaGiris();
  const simdi = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  el().innerHTML = `<h2>Yeni Kayıt Yükle</h2>
    <a class="klasor-kisayol" href="#/klasor"><span>📥</span><div><b>Toplu Yükle</b><small>Birden çok dosyayı sürükleyip bırakın</small></div><i>›</i></a>
    <form class="kart dar" id="form">
      <label>Kayıt türü</label>
      <select id="tur">${Object.entries(T).map(([k, v]) => `<option value="${k}">${v.ikon} ${esc(v.ad)}</option>`).join("")}</select>
      <div id="ilAlan"><label>İl</label><select id="il">${AYAR.iller.map((i) => `<option>${esc(i)}</option>`).join("")}</select></div>
      <div id="noAlan"><label>Uyarı numarası</label><input id="no" inputmode="numeric" placeholder="ör. 159" maxlength="20"><small id="noIpucu" class="kucuk-not"></small></div>
      <label>Tarih ve saat</label><input type="datetime-local" id="tarih" value="${simdi}" required>
      <label id="metinEtiket">Vali Mesajı</label>
      <textarea id="metin" rows="7" placeholder="Metni buraya yapıştırın (isteğe bağlı)"></textarea>
      <label>PDF dosyası</label><input type="file" id="pdf" accept="application/pdf" required>
      <div id="gorselAlan"><label>X görseli (JPEG) — isteğe bağlı</label><input type="file" id="gorsel" accept="image/jpeg,image/png"></div>
      <button class="dugme d-ana genis" type="submit" id="gonder">Yükle</button>
      <button class="dugme d-ikinci genis" type="button" id="cikis">Çıkış yap</button>
      <div class="durum" id="durum"></div></form>`;
  const tur = document.getElementById("tur");
  const guncelle = () => {
    const t = T[tur.value];
    document.getElementById("ilAlan").style.display = t.ilGerekli ? "" : "none";
    if (t.ilGerekli) { const s = document.getElementById("il"), eski = s.value; s.innerHTML = ilListe(tur.value).map((i) => `<option ${i === eski ? "selected" : ""}>${esc(i)}</option>`).join(""); }
    document.getElementById("no").oninput = (e) => { delete e.target.dataset.oto; };
    document.getElementById("noAlan").style.display = t.noGerekli ? "" : "none";
    { const ip = document.getElementById("noIpucu"), noK = document.getElementById("no"); if (tur.value === "il") { const y = new Date().getFullYear(), sn = sonIlNo(y); ip.textContent = sn ? `Sitedeki son il uyarısı: ${sn} → sıradaki: ${sn + 1}` : ""; if (sn && (!noK.value || noK.dataset.oto)) { noK.value = String(sn + 1); noK.dataset.oto = "1"; } } else { ip.textContent = ""; if (noK.dataset.oto) { noK.value = ""; delete noK.dataset.oto; } } }
    document.getElementById("metinEtiket").textContent = t.metin;
    const m = MESAJLI.includes(tur.value);   // raporlarda yalnızca PDF
    document.getElementById("metinEtiket").style.display = m ? "" : "none"; document.getElementById("metin").style.display = m ? "" : "none";
    document.getElementById("gorselAlan").style.display = GORSELLI.includes(tur.value) ? "" : "none";   // görsel yalnızca uyarılarda
  };
  tur.onchange = guncelle; guncelle();
  document.getElementById("cikis").onclick = async () => { await cikisYap(); };
  document.getElementById("form").onsubmit = async (e) => {
    e.preventDefault();
    const durum = document.getElementById("durum"), btn = document.getElementById("gonder");
    {   // yüklemeden önce onay
      const ilD = T[tur.value].ilGerekli ? document.getElementById("il").value : "", noD = T[tur.value].noGerekli ? document.getElementById("no").value.trim() : "";
      const ad = tur.value === "il" ? `${noD || "?"} Nolu ${ilD} Uyarısı` : tur.value === "deniz" ? `${noD || "?"} Nolu ${ilD} Deniz Uyarısı` : T[tur.value].ad;
      const bosMetin = MESAJLI.includes(tur.value) && !OPSIYONEL.includes(tur.value) && !document.getElementById("metin").value.trim();
      const html = `<p>Bu kayıt yüklenecek ve bildirim gönderilecek. Onaylıyor musunuz?</p><div class="baloncuklar"><span class="baloncuk ${bosMetin ? "uyari" : ""}">${T[tur.value].ikon} ${esc(ad)}${bosMetin ? " · ⚠️ Vali Mesajı boş" : ""}</span></div>`;
      const sn = siraNotu([{ tur: tur.value, no: noD, tarih: document.getElementById("tarih").value }]);
      if (!(await onayKutusu(html + sn, "⬆️ Evet, yükle", "Vazgeç", true))) return;
    }
    btn.disabled = true; durum.textContent = "Yükleniyor…";
    try {
      const k = await kayitEkle({ tur: tur.value, il: document.getElementById("il").value, no: document.getElementById("no").value,
        tarih: new Date(document.getElementById("tarih").value + ":00+03:00"), metin: MESAJLI.includes(tur.value) ? document.getElementById("metin").value : "", dosya: document.getElementById("pdf").files[0],
        gorsel: GORSELLI.includes(tur.value) ? document.getElementById("gorsel").files[0] : null });
      await yenile(); location.hash = "#/kayit/" + k.id; bildir("Yüklendi");
    } catch (err) {
      durum.innerHTML = `<span class="hata">${esc(err.message)}</span>`; btn.disabled = false;
    }
  };
}


/* ---------- Sayfa: Klasörden toplu yükleme ---------- */
const GOZ_ACIK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7.5 11-7.5S23 12 23 12s-4 7.5-11 7.5S1 12 1 12z"/><circle cx="12" cy="12" r="3.2"/></svg>', GOZ_KAPALI = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7.5 11-7.5S23 12 23 12s-4 7.5-11 7.5S1 12 1 12z"/><circle cx="12" cy="12" r="3.2"/><path d="M3 3l18 18"/></svg>';
const fold = (s) => String(s).toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c");
function trParcalar(d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(d).map((x) => [x.type, x.value]));
  return { gun: `${p.year}-${p.month}-${p.day}`, saat: `${p.hour}:${p.minute}` };
}
/* ---------- Uyarı programının form verisi (.txt) ---------- */
// "METEOROLOJİK UYARI FORMU VERİSİ ... <<<MGM_FORM_JSON>>> {...} <<<END_MGM_FORM_JSON>>>" biçimini temiz Vali Mesajı'na çevirir
function formAyikla(ham) {
  const t = String(ham || "");
  // Programın başka çıktıları (ör. Valilik Raporu): Vali Mesajı değil, metin olarak alınmaz
  if (/<<<MGM_(?!FORM_)[A-Z_]*JSON>>>/.test(t) || /^\s*VAL[İI]L[İI]K RAPORU/i.test(t)) return { mesaj: "", no: "", il: "", deniz: false, tarih: "" };
  if (!/MGM_FORM_JSON|UYARI FORMU VER/i.test(t)) return null;
  let j = null;
  const m = t.match(/<<<MGM_FORM_JSON>>>\s*([\s\S]*?)\s*<<<END_MGM_FORM_JSON>>>/);
  if (m) { try { j = JSON.parse(m[1]); } catch {} }
  if (!j) {            // JSON okunamazsa üstteki etiketli bölümden al
    const al = (e) => { const r = t.split(/<<<MGM_FORM_JSON>>>/)[0].match(new RegExp("(?:^|\\n)\\s*" + e + "\\s*:?[ \\t]*\\n?([^\\n]+)", "i")); return r ? r[1].trim() : ""; };
    j = { genelBaslik: al("Genel Başlık"), beklendigiYer: al("Beklendiği Yer"), gecerlilikPeriyodu: al("Geçerlilik Periyodu"), olasiRiskler: al("Oluşması Muhtemel Riskler"), uyariNo: al("Uyarı No"), tarih: al("Tarih"), saat: al("Saat"), kayitIli: "" };
  }
  const parca = [];
  if (j.genelBaslik) parca.push(String(j.genelBaslik).trim());
  if (j.beklendigiYer) parca.push(String(j.beklendigiYer).trim());
  if (j.gecerlilikPeriyodu) parca.push("Geçerlilik: " + String(j.gecerlilikPeriyodu).trim());
  if (j.olasiRiskler) parca.push("Oluşması muhtemel riskler: " + String(j.olasiRiskler).trim());
  const tm = String(j.tarih || "").match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/), sm = String(j.saat || "").match(/(\d{1,2}):(\d{2})/);
  return {
    mesaj: parca.join("\n\n"),
    no: j.uyariNo ? String(j.uyariNo).trim() : "",
    il: AYAR.iller.find((x) => fold(x) === fold(j.kayitIli || "")) || "",
    deniz: /deniz/i.test(String(j.genelBaslik || "")),
    tarih: tm ? `${tm[3]}-${tm[2].padStart(2, "0")}-${tm[1].padStart(2, "0")}T${sm ? sm[1].padStart(2, "0") + ":" + sm[2] : "12:00"}` : "",
  };
}
// Program çıktısı (form verisi) Vali Mesajı değildir: mesaj olarak gösterilmez
const temizMetin = (m) => (formAyikla(m) ? "" : String(m || ""));
function dosyaTahmin(ad, sonDegisim) {
  const base = ad.replace(/\.pdf$/i, ""), f = fold(base);
  let tur = "", il = AYAR.iller[0];
  if (f.includes("olcum")) tur = "olcum";
  else if (f.includes("balikci")) tur = "balikci";
  else if (/bilgi[\s_.\-]*not/.test(f)) tur = "bilgi";
  else if (/kurum[\s_.\-]*yaz/.test(f)) tur = "kurum";
  else if (/degerlendirme/.test(f)) tur = "degerlendirme";
  else if (f.includes("deniz")) tur = "deniz";
  else if (f.includes("omgi")) tur = "omgi";
  else if (f.includes("saatlik")) tur = "saatlik";
  else if (f.includes("sabah")) tur = "sabah";
  else if (f.includes("aksam")) tur = "aksam";
  else { const i = AYAR.iller.find((x) => f.includes(fold(x))); if (i) { tur = "il"; il = i; } }
  if (tur === "deniz") il = ilListe("deniz").find((x) => f.includes(fold(x))) || "";
  // tarih
  let gun = null, kalan = f, m;
  if ((m = f.match(/(\d{1,2})[.\-_](\d{1,2})[.\-_](\d{4})/))) { gun = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; kalan = f.replace(m[0], " "); }
  else if ((m = f.match(/(\d{4})[.\-_](\d{1,2})[.\-_](\d{1,2})/))) { gun = `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`; kalan = f.replace(m[0], " "); }
  else if ((m = f.match(/(?<!\d)(\d{2})(\d{2})(20\d{2})(?!\d)/)) && +m[1] <= 31 && +m[2] <= 12) { gun = `${m[3]}-${m[2]}-${m[1]}`; kalan = f.replace(m[0], " "); }
  const son = trParcalar(new Date(sonDegisim));
  let saat = son.saat;
  if (tur === "saatlik") { const t = kalan.match(/(?<!\d)(\d{1,2})[:.\-_]?(\d{2})(?!\d)/); if (t && +t[1] < 24 && +t[2] < 60) saat = `${t[1].padStart(2, "0")}:${t[2]}`; }
  const no = (tur === "il" || tur === "deniz") ? ((kalan.match(/\d+/) || [""])[0]) : "";
  return { tur, il, no, tarih: `${gun || son.gun}T${saat}`, tarihKaynak: gun ? "dosya adı" : "dosya tarihi" };
}
// İl uyarılarında numara tüm illerde tek bir sıradır (160'tan sonra hangi il olursa olsun 161)
function sonIlNo(yil) { return TUM.reduce((m, k) => (k.tur === "il" && k.gun.slice(0, 4) === String(yil) && /^\d+$/.test(k.no) ? Math.max(m, +k.no) : m), 0); }
function siraNotu(liste) {
  const gruplar = {};
  liste.filter((r) => r.tur === "il" && /^\d+$/.test(String(r.no).trim())).forEach((r) => { const y = r.tarih.slice(0, 4); (gruplar[y] = gruplar[y] || []).push(+String(r.no).trim()); });
  const uyar = [];
  for (const y of Object.keys(gruplar)) {
    const son = sonIlNo(y), nolar = gruplar[y].sort((a, b) => a - b);
    let beklenen = son + 1;
    const sorunlu = nolar.some((n) => { const ok = n === beklenen; beklenen = n + 1; return !ok; });
    if (sorunlu) uyar.push(`İl uyarılarında sitedeki son numara <b>${son}</b>, sıradaki <b>${son + 1}</b> olmalı. Yüklemek istediğiniz: <b>${nolar.join(", ")}</b>. Numarayı kontrol edin.`);
  }
  return uyar.length ? `<p class="kucuk-not">⚠️ ${uyar.join("<br>")}</p>` : "";
}
function varMi(r) {
  const t = T[r.tur]; if (!t) return false;
  const gun = r.tarih.slice(0, 10);
  if (t.noGerekli) return TUM.some((k) => k.tur === r.tur && (r.tur === "il" || (k.il || "") === (t.ilGerekli ? r.il : "")) && k.no === String(r.no).trim() && k.gun.slice(0, 4) === gun.slice(0, 4));
  if (t.gunlukTek) return TUM.some((k) => k.tur === r.tur && k.gun === gun);
  return TUM.some((k) => k.tur === r.tur && k.tarih.slice(0, 16) === new Date(r.tarih + ":00+03:00").toISOString().slice(0, 16));
}
let KLASOR_D = null;             // yükleme listesi (sayfalar arası korunur)
let KLASOR_SURUK = null;         // açık yükleme sayfasının sürükle-bırak işleyicileri
[["dragenter", "enter"], ["dragover", "over"], ["dragleave", "leave"], ["drop", "drop"]].forEach(([ad, k]) => document.addEventListener(ad, (e) => { if (KLASOR_SURUK && (location.hash || "").startsWith("#/klasor")) KLASOR_SURUK[k](e); }));
// Görselin (JPEG) içindeki yazıyı okuma: tarayıcıda çalışır, hiçbir yere gönderilmez. İlk kullanımda ~6 MB yüklenir.
let OCR_ISCI = null;
function ocrIsci() {
  return OCR_ISCI || (OCR_ISCI = new Promise((ok, hata) => {
    const baslat = async () => {
      try { ok(await window.Tesseract.createWorker("tur", 1, { workerPath: "vendor/ocr/worker.min.js", corePath: "vendor/ocr/tesseract-core-lstm.wasm.js", langPath: "vendor/ocr", gzip: true, workerBlobURL: false, cacheMethod: "none" })); }
      catch (e) { OCR_ISCI = null; hata(e); }
    };
    if (window.Tesseract) return baslat();
    const sc = document.createElement("script"); sc.src = "vendor/ocr/tesseract.min.js";
    sc.onload = baslat; sc.onerror = () => { OCR_ISCI = null; hata(new Error("Görsel okuyucu yüklenemedi")); };
    document.head.appendChild(sc);
  }));
}
// Görselden numara / il / tür çıkarır (ör. "Uyarı No: 671", "(Sinop)", "DENİZ UYARISI")
async function gorselIcerik(dosya) {
  try {
    const isci = await ocrIsci();
    const { data } = await isci.recognize(dosya);
    const f = fold(data.text || "").replace(/\s+/g, " ");
    const m = f.match(/uyari\s*(?:no|numarasi)\s*[:.;,]?\s*(\d{1,4})/) || f.match(/(\d{1,4})\s*nolu/);
    const gb = f.match(/\(([^)]{3,40})\)/g) || [];
    const il = AYAR.iller.find((x) => gb.some((p) => p.includes(fold(x)))) || AYAR.iller.find((x) => f.includes(fold(x)));
    return { no: m ? m[1] : "", il: il || "", deniz: /deniz\w*\s*uyari/.test(f) };
  } catch { return null; }
}
// Görselin içindeki uyarı (no / il / deniz) bu satırın uyarısıyla uyuşuyor mu? Uyuşmuyorsa uyarı yazılır; otomatik eklenmişse görsel çıkarılır.
async function gorselKontrolEt(r, otomatik) {
  if (!r.gorsel) return;
  D.ocr ||= new Map();
  const anahtar = (r.gorselAd || r.gorsel.name) + "|" + r.gorsel.size + "|" + r.gorsel.lastModified;
  if (!D.ocr.has(anahtar)) { const o0 = await gorselIcerik(r.gorsel); if (o0) D.ocr.set(anahtar, o0); }
  const o = D.ocr.get(anahtar);
  if (!o) return;                                           // görsel okunamadıysa karşılaştırılamaz: uyarı verilmez
  const no = String(r.no || "");
  const farkNo = !!(o.no && no && o.no !== no);
  const farkTur = !!(o.deniz && r.tur === "il");
  const farkIl = !!(o.il && r.il && r.tur === "il" && o.il !== r.il);
  if (!(farkNo || farkTur || farkIl)) { r.gorselUyari = ""; return; }
  const gor = `${o.deniz ? "Deniz uyarısı " : ""}${o.il ? o.il + " " : ""}${o.no ? "No " + o.no : ""}`.trim() || "başka bir uyarı";
  const bu = `${r.tur === "deniz" ? "Deniz uyarısı " : ""}${r.il ? r.il + " " : ""}${no ? "No " + no : ""}`.trim() || "bu uyarı";
  r.gorselUyari = `Görseldeki uyarı (${gor}) bu uyarıyla (${bu}) uyuşmuyor` + (otomatik ? " — görsel eklenmedi. Doğru görseli 🖼️ ile seçin." : " — görseli kontrol edin.");
  if (otomatik) { (r.reddedilen ||= []).push(r.gorselAd); r.gorsel = null; r.gorselAd = ""; r.gorselOkundu = false; }
}
// PDF'in ilk sayfasındaki yazıdan türü / numarayı / ili anlama (dosya adı yetmediğinde)
async function pdfIcerik(dosya) {
  try {
    await pdfjsYukle();
    const pdf = await window.pdfjsLib.getDocument({ data: await dosya.arrayBuffer(), isEvalSupported: false }).promise;
    const sf = await pdf.getPage(1), tc = await sf.getTextContent();
    return tc.items.map((x) => x.str).join(" ").replace(/\s+/g, " ").trim().slice(0, 8000);
  } catch { return ""; }
}
function icerikTahmin(yazi, g, ad) {
  const not = [];
  // Üst bilgideki kurum adı ("10. BÖLGE MÜDÜRLÜĞÜ - SAMSUN" / "Samsun 10. Bölge Müdürlüğü") il sayılmaz
  const f = fold(yazi).replace(/10\.?\s*(?:meteoroloji\s*)?bolge\s*mudurlugu\s*[-–]?\s*samsun/g, " ").replace(/samsun\s*10\.?\s*(?:meteoroloji\s*)?(?:bolge\s*)?(?:mudurlugu)?/g, " ");
  if (!f) return not;
  const bas = f.slice(0, 900), baslik = f.slice(0, 450);
  const adIl = AYAR.iller.some((x) => fold(ad).includes(fold(x)));
  const eskiTur = g.tur;
  // Tür: PDF'in kendi başlığı belirleyicidir ("DENİZ UYARISI"; il uyarılarında Kar Yağışı, Kuvvetli Rüzgar vb. yazar)
  let yTur = "";
  if (/olcum/.test(baslik)) yTur = "olcum";
  else if (/balikci\s*uyari/.test(baslik)) yTur = "balikci";
  else if (/bilgi\s*notu/.test(baslik)) yTur = "bilgi";
  else if (/kurum\s*yazi/.test(baslik)) yTur = "kurum";
  else if (/meteorolojik\s*degerlendirme/.test(baslik)) yTur = "degerlendirme";
  else if (/deniz\s*uyari/.test(f)) yTur = "deniz";            // PDF metninde "DENİZ UYARISI" başlığı sayfanın sonunda gelebilir: tüm sayfa taranır
  else if (/omgi/.test(baslik)) yTur = "omgi";
  else if (/saatlik/.test(baslik)) yTur = "saatlik";
  else if (/sabah/.test(baslik)) yTur = "sabah";
  else if (/aksam/.test(baslik)) yTur = "aksam";
  else if (/uyari\s*(?:no|numarasi)/.test(bas) && /(?:gecerlilik|beklenen\s*hadise)/.test(bas)) yTur = "il";
  if (yTur && yTur !== g.tur && (!g.tur || (yTur === "deniz" && g.tur === "il"))) { g.tur = yTur; }   // dosya adındaki tür yalnızca "DENİZ UYARISI" başlığıyla değiştirilir
  if (g.tur !== eskiTur) { not.push("tür"); g.il = ""; if (g.tur !== "il" && g.tur !== "deniz") g.no = ""; }
  if (g.tur === "il" || g.tur === "deniz") {
    const m = bas.match(/uyari\s*(?:no|numarasi)\s*[:.]?\s*(\d{1,4})/) || bas.match(/(\d{1,4})\s*nolu/);
    if (m && m[1] !== String(g.no)) { g.no = m[1]; not.push("numara"); }
    // İl: önce "Genel Başlık" satırındaki parantez / il adı, yoksa metindeki ilk il adı
    const gb = f.match(/genel\s*baslik\s*[:.]?\s*(.{0,160})/), liste = ilListe(g.tur);
    const bul = (m2) => (m2 ? liste.find((x) => m2.includes(fold(x))) : null);
    const ilBul = bul(gb && gb[1]) || liste.find((x) => bas.includes(fold(x)));
    if (ilBul && ilBul !== g.il && (!g.il || !adIl || g.tur !== eskiTur)) { g.il = ilBul; not.push("il"); }
  }
  if (g.tarihKaynak === "dosya tarihi") {
    const m = bas.match(/tarih\s*[:.]?\s*(\d{1,2})[.\/](\d{1,2})[.\/](20\d{2})/) || bas.match(/(\d{1,2})[.\/](\d{1,2})[.\/](20\d{2})/);
    if (m && +m[2] <= 12 && +m[1] <= 31) {
      const sm = bas.match(/saat\s*[:.]?\s*(\d{1,2})[:.](\d{2})/);
      g.tarih = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}T${sm ? sm[1].padStart(2, "0") + ":" + sm[2] : g.tarih.slice(11)}`; g.tarihKaynak = "PDF içeriği"; not.push("tarih");
    }
  }
  return not;
}
// Sürüklenen dosya ve klasörleri düz listeye çevirir
async function suruklenenler(dt) {
  const cikti = [];
  const girdiler = [...(dt.items || [])].map((i) => (i.webkitGetAsEntry ? i.webkitGetAsEntry() : null)).filter(Boolean);
  const gez = async (e, yol = "", derinlik = 0) => {
    if (e.isFile) { const f = await new Promise((ok, hata) => e.file(ok, hata)); cikti.push({ ad: e.name, yol: yol + e.name, al: async () => f }); }
    else if (e.isDirectory && derinlik < 6) {
      const oku = e.createReader();
      for (;;) { const parca = await new Promise((ok, hata) => oku.readEntries(ok, hata)); if (!parca.length) break; for (const c of parca) await gez(c, yol + e.name + "/", derinlik + 1); }
    }
  };
  if (girdiler.length) for (const e of girdiler) await gez(e);
  else for (const f of dt.files || []) cikti.push({ ad: f.name, yol: f.name, al: async () => f });
  return cikti;
}
function sayfaKlasor() {
  setTimeout(() => { ocrIsci().catch(() => {}); }, 1500);        // görsel okuyucu, dosyalar seçilirken arka planda hazırlansın
  if (!genis()) return sayfaYukle();
  if (ROL !== "yukleyen") { location.hash = "#/"; return; }
  el().innerHTML = `<div class="klasor-ust">
      <div><h2 style="margin:0">Yükle</h2></div>
      <div class="dugmeler" style="margin:0">
        <a class="dugme d-ikinci" href="#/yukle">📄 Tek dosya</a>
      </div></div>
    <div class="klasor-arac">
      <input type="search" id="kAra" class="arama" placeholder="Listede ara: dosya adı, il veya numara" autocomplete="off">
    </div>
    <input type="file" id="klasorGiris" accept=".pdf,.txt,.jpg,.jpeg,.png" multiple style="display:none">
    <input type="file" id="gorselGiris" accept="image/jpeg,image/png" style="display:none">
    <div class="suruk" id="suruk"><div>📥 Dosyaları veya klasörü buraya bırakın</div></div>
    <div class="durum" id="durum"></div>
    <div id="satirlar"></div>
    <div class="suruk-alan" id="surukAlan"><div class="suruk-ikon">📥</div><b>Dosyaları ya da klasörü buraya sürükleyip bırakın</b><small>PDF + Sosyal Medya Görseli (JPEG) birlikte bırakılabilir</small></div>`;
  const durum = document.getElementById("durum");
  const D = (KLASOR_D ||= { satirlar: [], kaynak: [], gizli: new Set() });   // sayfa değişince kaybolmasın: kullanıcı silmedikçe liste durur
  let mesgul = false, araMetin = "", eskiGoster = false;
  document.getElementById("kAra").oninput = (e) => { araMetin = fold(e.target.value.trim()); ciz(); };

  const onBaslik = (r) => {
    if (!r.tur) return "Türü belirsiz";
    if (r.tur === "il") return `${r.no || "?"} Nolu ${r.il} Uyarısı`;
    if (r.tur === "deniz") return `${r.no || "?"} Nolu ${r.il ? r.il + " " : ""}Deniz Uyarısı`;
    return `${T[r.tur].ad} · ${r.tarih ? r.tarih.slice(8, 10) + "." + r.tarih.slice(5, 7) + "." + r.tarih.slice(0, 4) : ""}`;
  };
  const hazirla = async (dosyalar) => {
    const pdfler = dosyalar.filter((d) => /\.pdf$/i.test(d.ad));
    const gorselListe = dosyalar.filter((d) => /\.(jpe?g|png)$/i.test(d.ad));
    const gorsel = {};
    for (const d of gorselListe) gorsel[fold(d.ad.replace(/\.(jpe?g|png)$/i, ""))] = d;
    D.havuz = gorselListe;
    const txt = {};
    for (const d of dosyalar.filter((x) => /\.txt$/i.test(x.ad))) txt[fold(d.ad.replace(/\.txt$/i, ""))] = d;
    const onceki = new Map(D.satirlar.map((r) => [r.yol + "|" + r.dosya.lastModified, r]));   // yazılanlar kaybolmasın
    const yeniler = [];
    const goruldu = new Set();
    for (const d of pdfler) {
      const dosya = await d.al(), anahtar = d.yol + "|" + dosya.lastModified;
      if (D.gizli.has(anahtar) || goruldu.has(anahtar)) continue;     // kullanıcının listeden kaldırdıkları / aynı dosyanın ikinci kopyası
      goruldu.add(anahtar);
      const eski = onceki.get(anahtar);
      if (eski) {
        if (eski.durum !== "tamam") eski.zatenVar = varMi(eski);
        const yg = gorsel[fold(d.ad.replace(/\.pdf$/i, ""))];
        if (!eski.gorsel && yg && eski.durum !== "tamam") { eski.gorsel = await yg.al(); eski.gorselAd = yg.ad; eski.gorselAdla = true; }   // sonradan bırakılan görsel
        yeniler.push(eski); continue;
      }
      if (/valilik/.test(fold(d.ad))) continue;                      // Valilik Raporu dosyaları bu sitede yüklenmez
      const g = dosyaTahmin(d.ad, dosya.lastModified);
      let metin = "";
      const e = txt[fold(d.ad.replace(/\.pdf$/i, ""))];
      if (e) { try { metin = (await (await e.al()).text()).trim(); } catch {} }
      if (/VAL[İI]L[İI]K RAPORU|valilik_raporu/i.test(metin)) continue;
      if (!g.tur && /"type"\s*:\s*"omgi/i.test(metin)) g.tur = "omgi";
      if (!g.tur && /ölçüm|olcum/i.test(metin.slice(0, 300))) g.tur = "olcum";
      const form = formAyikla(metin);
      if (form) {           // program çıktısı: Vali Mesajı değil; yalnızca numara/tarih/il bilgisini al
        metin = "";
        if (!g.tur) g.tur = form.deniz ? "deniz" : (form.il ? "il" : "");
        if (form.no && (g.tur === "il" || g.tur === "deniz")) g.no = form.no;
        if (form.il && (g.tur === "il" || g.tur === "deniz") && ilListe(g.tur).includes(form.il)) g.il = form.il;
        if (form.tarih) { g.tarih = form.tarih; g.tarihKaynak = "form"; }
      }
      let icerik = [];
      if (!g.tur || g.tur === "il" || g.tur === "deniz" || g.tarihKaynak === "dosya tarihi") icerik = icerikTahmin(await pdfIcerik(dosya), g, d.ad);
      if (!MESAJLI.includes(g.tur)) metin = "";                       // raporlarda yalnızca PDF
      const r = { dosya, ad: d.ad, yol: d.yol, ...g, metin, durum: "", icerik, tara: !!(D.taraAnahtar && D.taraAnahtar.has(anahtar)) };
      const gd = gorsel[fold(d.ad.replace(/\.pdf$/i, ""))];           // aynı adlı JPEG: X görseli olarak eklenir
      if (gd) { r.gorsel = await gd.al(); r.gorselAd = gd.ad; r.gorselAdla = true; }           // adı PDF'le aynı: güvenilir eşleşme, içeriğe bakılmaz
      r.zatenVar = varMi(r);
      r.sec = !r.zatenVar && ilTamam(r);
      yeniler.push(r);
    }
    D.satirlar = yeniler.sort((a, b) => b.dosya.lastModified - a.dosya.lastModified);
    const bosAl = () => D.satirlar.filter((r) => GORSELLI.includes(r.tur) && !r.gorsel && r.durum !== "tamam" && !r.zatenVar);
    let bosluk = bosAl();
    let kalan = gorselListe.filter((g) => !D.satirlar.some((r) => r.gorselAd === g.ad));
    if (kalan.length && bosluk.length) {      // adı tutmayanlar: görselin içindeki yazıya (uyarı no, il) bakılır
      D.ocr ||= new Map();
      durum.textContent = "Görsellerin içi okunuyor…";
      for (const g of kalan) {
        const f = await g.al(), anahtar = g.ad + "|" + f.size + "|" + f.lastModified;
        if (!D.ocr.has(anahtar)) { const o = await gorselIcerik(f); if (o) D.ocr.set(anahtar, o); else continue; }
        const o = D.ocr.get(anahtar);
        if (!o.no) continue;
        const aday = bosAl().filter((r) => String(r.no) === o.no && (!o.il || !r.il || r.il === o.il) && (!o.deniz || r.tur === "deniz" || !r.tur));
        if (aday.length === 1) { aday[0].gorsel = f; aday[0].gorselAd = g.ad; aday[0].gorselOkundu = true; }
      }
      bosluk = bosAl(); kalan = gorselListe.filter((g) => !D.satirlar.some((r) => r.gorselAd === g.ad));
    }
    if (kalan.length === 1 && bosluk.length === 1 && !(bosluk[0].reddedilen || []).includes(kalan[0].ad)) { bosluk[0].gorsel = await kalan[0].al(); bosluk[0].gorselAd = kalan[0].ad; }   // adı tutmayan tek görsel, görselsiz tek uyarıya
    if (D.satirlar.some((r) => r.gorsel && r.durum !== "tamam" && !r.zatenVar && !r.gorselOkundu && !r.gorselAdla)) {
      durum.textContent = "Görseller PDF'lerle karşılaştırılıyor…";
      for (const r of D.satirlar) {
        if (!r.gorsel || r.durum === "tamam" || r.zatenVar || r.gorselOkundu || r.gorselAdla) continue;
        const gk = (r.gorselAd || "") + "|" + r.gorsel.size + "|" + r.no + "|" + r.il + "|" + r.tur;
        if (r._gk === gk) continue;
        r._gk = gk; await gorselKontrolEt(r, true);
      }
    }
    durum.textContent = !pdfler.length ? (gorselListe.length ? "Görsel bırakıldı; eklemek için uyarının 🖼️ düğmesine basın." : "Seçilenler arasında PDF yok.")
      : kalan.length > 1 ? `${kalan.length} görselin adı PDF'lerle eşleşmedi: ilgili uyarıda “🖼️ X görseli ekle”ye basıp seçin.` : "";
    const varOlan = D.satirlar.filter((r) => r.zatenVar && r.durum !== "tamam");
    if (pdfler.length && varOlan.length && !D.satirlar.some((r) => !r.zatenVar && r.durum !== "tamam")) {   // bırakılanların hepsi zaten sitede
      const adlar = varOlan.slice(0, 3).map((r) => "“" + r.ad.replace(/\.pdf$/i, "") + "”").join(", ") + (varOlan.length > 3 ? ` ve ${varOlan.length - 3} dosya daha` : "");
      durum.textContent = `⚠️ Bu dosya${varOlan.length > 1 ? "lar" : ""} sitede zaten yüklü: ${adlar}.` + (gorselListe.length ? " Bırakılan görseller yüklü uyarılara eklenmez." : "");
      eskiGoster = true;
    }
    ciz();
  };

  const secenekTur = (v) => `<option value="">— tür seçin —</option>` + Object.entries(T).map(([k, t]) => `<option value="${k}" ${k === v ? "selected" : ""}>${t.ikon} ${esc(t.ad)}</option>`).join("");
  const satirHtml = (r) => {
    const i = D.satirlar.indexOf(r), t = T[r.tur] || {}, bitti = r.durum === "tamam", hatali = r.durum.startsWith("Hata");
    const altYol = r.yol && r.yol !== r.ad ? r.yol.slice(0, -r.ad.length) : "";
    return `<div class="satir ${bitti ? "tamam" : hatali ? "hatali" : ""} ${r.tur ? "" : "belirsiz"}" data-i="${i}">
      <div class="satir-ust">
        ${bitti || r.zatenVar ? "" : `<label class="sec" title="Toplu yüklemeye dahil et"><input type="checkbox" data-a="sec" ${r.sec ? "checked" : ""}></label>`}
        <div class="satir-bas"><b>${t.ikon || "❔"} ${esc(r.ad.replace(/\.pdf$/i, ""))}</b></div>
        <span class="satir-durum">${bitti ? "✅ Yüklendi" : hatali ? esc(r.durum) : r.zatenVar ? "Zaten yüklü" : r.durum ? esc(r.durum) : ""}</span>
        ${bitti || r.zatenVar ? "" : `<button type="button" class="dugme d-ana kucuk" data-tek ${ilTamam(r) ? "" : "disabled"}>⬆️ Yükle</button>`}
        ${bitti ? "" : `<button type="button" class="dugme d-ikinci kucuk" data-sil title="Listeden kaldır (dosya silinmez)">✕</button>`}
      </div>
      ${bitti ? "" : `<div class="satir-alanlar">
        <select data-a="tur">${secenekTur(r.tur)}</select>
        ${t.ilGerekli ? `<select data-a="il">${ilListe(r.tur).includes(r.il) ? "" : `<option value="">— il seçin —</option>`}${ilListe(r.tur).map((x) => `<option ${x === r.il ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>` : ""}
        ${t.noGerekli ? `<input data-a="no" inputmode="numeric" placeholder="Uyarı no" value="${esc(r.no)}" maxlength="20">` : ""}
        <input type="datetime-local" data-a="tarih" value="${esc(r.tarih)}">
      </div>
      ${GORSELLI.includes(r.tur) && !r.zatenVar ? `<div class="gorsel-alan">${r.gorsel
        ? `<span class="gorsel-ad" title="${esc(r.gorselAd || "")}">🖼️ X görseli: ${esc(r.gorselAd || "")}</span>${r.gorselOkundu ? `<span class="kucuk-not">içeriğinden eşleşti</span>` : ""}<button type="button" class="dugme d-ikinci kucuk" data-gorsel-sil title="Görseli kaldır">✕</button>`
        : `<button type="button" class="dugme d-ikinci kucuk" data-gorsel>🖼️ X görseli ekle</button><span class="kucuk-not">isteğe bağlı</span>`}${r.gorselUyari ? `<div class="gorsel-uyari">⚠️ ${esc(r.gorselUyari)}</div>` : ""}</div>` : ""}
      ${MESAJLI.includes(r.tur) && !r.zatenVar ? `<div class="vm-alan"><div class="vm-bas"><label>💬 Vali Mesajı</label><button type="button" class="dugme d-ikinci kucuk" data-yapistir>📋 Valilik Mesajını yapıştır</button></div><textarea data-a="metin" rows="4" placeholder="Meteoroloji Uygulamasından kopyaladığınız Valilik Mesajı’nı buraya yapıştırın">${esc(r.metin)}</textarea></div>` : ""}`}
    </div>`;
  };
  const uyar = (r) => !araMetin || fold(`${r.ad} ${r.yol} ${onBaslik(r)}`).includes(araMetin);
  const ciz = () => {
    const kap = document.getElementById("satirlar");
    document.getElementById("surukAlan").classList.toggle("az", D.satirlar.length > 0);
    document.querySelector(".klasor-arac").style.display = D.satirlar.length ? "" : "none";
    if (!D.satirlar.length) { kap.innerHTML = ""; return; }
    const gorunen = D.satirlar.filter(uyar);
    const yeni = gorunen.filter((r) => !r.zatenVar && r.durum !== "tamam"), biten = gorunen.filter((r) => r.durum === "tamam"), eski = gorunen.filter((r) => r.zatenVar && r.durum !== "tamam");
    const n = yeni.filter((r) => r.sec && ilTamam(r)).length;
    kap.innerHTML = `
      ${yeni.length ? `<div class="toplu"><b>${yeni.length} yeni dosya</b>${yeni.some((r) => !ilTamam(r)) ? `<span class="hata">${yeni.filter((r) => !ilTamam(r)).length} dosyanın ${yeni.some((r) => !r.tur && !ilTamam(r)) ? "türünü / ilini" : "ilini"} seçin</span>` : ""}</div>
        <div class="satirlar">${yeni.map(satirHtml).join("")}</div>
        <div class="yapiskan"><button class="dugme d-ana genis" id="hepsiniYukle" ${n ? "" : "disabled"}>⬆️ ${n > 1 ? `Seçilen ${n} dosyayı yükle` : n ? "Dosyayı yükle" : "Yüklenecek dosya seçilmedi"}</button></div>`
      : `<p class="bos">✅ ${araMetin ? "Aramaya uyan yeni dosya yok." : "Yüklenmemiş yeni dosya yok."}</p>`}
      ${biten.length ? `<div class="toplu"><b>Bu oturumda yüklenenler (${biten.length})</b></div><div class="satirlar">${biten.map(satirHtml).join("")}</div>` : ""}
      ${eski.length ? `<button type="button" class="eski-ac" id="eskiAc">${eskiGoster ? "▾" : "▸"} Sitede zaten olan ${eski.length} dosya</button>${eskiGoster ? `<div class="satirlar soluk">${eski.map(satirHtml).join("")}</div>` : ""}` : ""}`;
    const b = document.getElementById("hepsiniYukle"); if (b) b.onclick = () => yukle(yeni.filter((r) => r.sec && ilTamam(r)), true);
    const ea = document.getElementById("eskiAc"); if (ea) ea.onclick = () => { eskiGoster = !eskiGoster; ciz(); };
  };
  const kapsayici = document.getElementById("satirlar");
  kapsayici.addEventListener("change", degis);
  kapsayici.addEventListener("input", degis);
  kapsayici.addEventListener("click", async (e) => {
    const satir = e.target.closest(".satir"); if (!satir) return;
    const r = D.satirlar[+satir.dataset.i];
    if (e.target.closest("[data-tek]")) return yukle([r], true);
    if (e.target.closest("[data-gorsel-sil]")) { r.gorsel = null; r.gorselAd = ""; r.gorselUyari = ""; ciz(); return; }
    if (e.target.closest("[data-gorsel]")) return gorselSec(r);
    if (e.target.closest("[data-sil]")) { D.gizli.add(r.yol + "|" + r.dosya.lastModified); D.satirlar = D.satirlar.filter((x) => x !== r); ciz(); return; }
    if (e.target.closest("[data-yapistir]")) {
      try { r.metin = (await navigator.clipboard.readText()).trim(); satir.querySelector('[data-a="metin"]').value = r.metin; bildir(r.metin ? "Yapıştırıldı" : "Pano boş"); }
      catch { bildir("Panoya erişilemedi; kutuya tıklayıp Ctrl+V ile yapıştırın"); satir.querySelector('[data-a="metin"]').focus(); }
    }
  });
  function degis(e) {
    const a = e.target.dataset && e.target.dataset.a, satir = e.target.closest && e.target.closest(".satir");
    if (!a || !satir) return;
    const r = D.satirlar[+satir.dataset.i];
    if (a === "sec") { r.sec = e.target.checked; ciz(); return; }
    if (a === "tur") { r.tur = e.target.value; if (!MESAJLI.includes(r.tur)) r.metin = ""; if (T[r.tur] && T[r.tur].ilGerekli && !ilListe(r.tur).includes(r.il)) r.il = r.tur === "deniz" ? "" : AYAR.iller[0]; r.zatenVar = varMi(r); r.sec = ilTamam(r) && !r.zatenVar; ciz(); return; }
    r[a] = e.target.value;
    if (a === "il") { r.zatenVar = varMi(r); r.sec = ilTamam(r) && !r.zatenVar; ciz(); return; }
    if (a !== "metin") { const once = r.zatenVar; r.zatenVar = varMi(r); if (once !== r.zatenVar && e.type === "change") ciz(); }
  }
  async function yukle(liste, sor) {
    if (!liste.length || mesgul) return;
    const bos = (r) => MESAJLI.includes(r.tur) && !OPSIYONEL.includes(r.tur) && !String(r.metin || "").trim();
    if (sor || liste.some(bos)) {
      const n = liste.filter(bos).length;
      const html = `<p>${liste.length === 1 ? "Bu dosya" : `Bu ${liste.length} dosya`} yüklenecek ve bildirim gönderilecek. Onaylıyor musunuz?</p>
        <div class="baloncuklar">${liste.map((r) => `<span class="baloncuk ${bos(r) ? "uyari" : ""}">${(T[r.tur] || {}).ikon || ""} ${esc(onBaslik(r))}${bos(r) ? " · ⚠️ Vali Mesajı boş" : ""}${r.gorsel ? " · 🖼️" : GORSELLI.includes(r.tur) ? " · ⚠️ görselsiz" : ""}</span>`).join("")}</div>
        ${siraNotu(liste)}
        ${n ? `<p class="kucuk-not">⚠️ ${n === 1 ? "Bir uyarının" : n + " uyarının"} Vali Mesajı boş: bildirim metinsiz gider, mesajı sonradan “Metni Düzelt” ile ekleyebilirsiniz.</p>` : ""}`;
      if (!(await onayKutusu(html, "⬆️ Evet, yükle", "Vazgeç", true))) return;
    }
    mesgul = true;
    let basarili = 0, hata = 0;
    for (const r of liste) {
      const kutu = document.querySelector(`.satir[data-i="${D.satirlar.indexOf(r)}"] .satir-durum`);
      if (kutu) kutu.textContent = "Yükleniyor…";
      try { await kayitEkle({ tur: r.tur, il: r.il, no: r.no, tarih: new Date(r.tarih + ":00+03:00"), metin: r.metin, dosya: r.dosya, gorsel: r.gorsel }); r.durum = "tamam"; basarili++; }
      catch (e) { r.durum = "Hata: " + e.message; hata++; }
    }
    await yenile(); menuCiz();
    D.satirlar.forEach((r) => { if (r.durum !== "tamam") r.zatenVar = varMi(r); });
    mesgul = false; ciz();
    bildir(`${basarili} dosya yüklendi${hata ? ", " + hata + " hata" : ""}`);
  }

  // Dosyalar: "Yeni dosyaları bul" masaüstü penceresini açar; sürükle-bırak da aynı listeye ekler
  const ekle = async (liste, tarama = false) => {
    if (!liste.some((x) => /\.(pdf|jpe?g|png)$/i.test(x.ad))) { durum.innerHTML = `<span class="hata">${tarama ? "Klasörde yeni PDF yok." : "Seçilenler arasında PDF veya görsel yok."}</span>`; return; }
    durum.textContent = "Dosyalar okunuyor…";
    const anahtarlar = new Set();
    for (const d of liste.filter((x) => /\.pdf$/i.test(x.ad))) {
      const f = await d.al(), a = d.yol + "|" + f.lastModified;
      anahtarlar.add(a);
      if (!tarama) D.gizli.delete(a);          // elle bırakılan/seçilen dosya, daha önce ✕ ile kaldırılmış olsa bile yeniden listelenir
    }
    D.taraAnahtar = tarama ? anahtarlar : new Set();
    D.kaynak = [...D.kaynak, ...liste];
    await hazirla(D.kaynak);
    if (tarama) {                              // taramada yalnızca sitede olmayanlar gelir
      const eski = D.satirlar.filter((r) => r.tara && r.zatenVar && r.durum !== "tamam");
      eski.forEach((r) => D.gizli.add(r.yol + "|" + r.dosya.lastModified));
      D.satirlar = D.satirlar.filter((r) => !eski.includes(r));
      const yeni = D.satirlar.filter((r) => r.tara && r.durum !== "tamam").length;
      durum.textContent = yeni ? "" : "Yeni (siteye yüklenmemiş) dosya bulunamadı.";
      ciz();
    }
  };
  const giris = document.getElementById("klasorGiris"), gGiris = document.getElementById("gorselGiris");
  let gHedef = null;
  gGiris.onchange = () => { const f = gGiris.files[0]; gGiris.value = ""; if (f && gHedef) { const h = gHedef; h.gorsel = f; h.gorselAd = f.name; h.gorselUyari = ""; ciz(); gorselKontrolEt(h, false).then(ciz); } };
  const gorselSec = async (r) => {
    gHedef = r;
    const havuz = (D.havuz || []).filter((g) => !D.satirlar.some((x) => x.gorselAd === g.ad));
    const secim = havuz.length ? await gorselKutusu(havuz) : "dosya";
    if (!secim) return;
    if (secim !== "dosya") { r.gorsel = await secim.al(); r.gorselAd = secim.ad; r.gorselUyari = ""; ciz(); gorselKontrolEt(r, false).then(ciz); return; }
    if (window.showOpenFilePicker) {
      try {
        const [h] = await showOpenFilePicker({ multiple: false, startIn: "desktop", id: "masaustu", types: [{ description: "Görsel", accept: { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"] } }] });
        const f = await h.getFile(); r.gorsel = f; r.gorselAd = f.name; r.gorselUyari = ""; ciz(); gorselKontrolEt(r, false).then(ciz);
      } catch {}
    } else gGiris.click();
  };
  // Bir kez seçilen klasör hatırlanır; sonraki tıklamalarda kendiliğinden taranır
  const idb = (islem) => new Promise((ok, hata) => { const q = indexedDB.open("arsiv-klasor", 1); q.onupgradeneeded = () => q.result.createObjectStore("k"); q.onerror = () => hata(q.error); q.onsuccess = () => { try { const t = q.result.transaction("k", "readwrite"), o = islem(t.objectStore("k")); t.oncomplete = () => ok(o && o.result); t.onerror = () => hata(t.error); } catch (x) { hata(x); } }; });
  const klasorTara = async (h) => {
    const sinir = Date.now() - 3 * 24 * 3600 * 1000, liste = [];
    const gez = async (dh, yol, derin) => {
      for await (const [ad, e] of dh.entries()) {
        if (e.kind === "directory") { if (derin < 2 && !ad.startsWith(".")) await gez(e, yol + ad + "/", derin + 1); continue; }
        if (!/\.(pdf|jpe?g|png|txt)$/i.test(ad)) continue;
        const f = await e.getFile(); if (f.lastModified < sinir) continue;       // yalnızca son 3 günün dosyaları
        liste.push({ ad, yol: yol + ad, al: async () => f });
      }
    };
    await gez(h, "", 0);
    await ekle(liste, true);
    // hangi klasörün tarandığı görünsün, yanlış seçildiyse değiştirilebilsin
    durum.insertAdjacentHTML("beforeend", ` <span class="kucuk-not">Taranan klasör: <b>${esc(h.name || "")}</b> · <a href="#" id="klDegistir">değiştir</a></span>`);
    const kd = document.getElementById("klDegistir");
    if (kd) kd.onclick = async (ev) => { ev.preventDefault(); try { await idb((o) => o.delete("uyari")); } catch {} dosyaSec(); };
  };
  const SINIR_GUN = 3;
  // Masaüstü gibi Chrome'un klasör olarak vermediği yerler için: dosya penceresinde hepsini (Ctrl+A) seçmek yeter
  const dosyaPenceresi = async () => {
    if (!window.showOpenFilePicker) { giris.click(); return; }
    let hs;
    try {
      hs = await showOpenFilePicker({ multiple: true, startIn: "desktop", id: "masaustu", types: [{ description: "Uyarı ve rapor dosyaları", accept: { "application/pdf": [".pdf"], "text/plain": [".txt"], "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"] } }] });
    } catch { return; }
    if (hs.length < 6) { await ekle(hs.map((h) => ({ ad: h.name, yol: h.name, al: () => h.getFile() }))); return; }   // az dosya: elle seçim, hepsi alınır
    durum.textContent = "Dosyalar taranıyor…";
    const sinir = Date.now() - SINIR_GUN * 24 * 3600 * 1000, liste = [];
    for (const h of hs) { const f = await h.getFile(); if (f.lastModified >= sinir) liste.push({ ad: h.name, yol: h.name, al: async () => f }); }   // çok dosya: yalnızca son 3 gün
    await ekle(liste, true);
  };
  const KLASOR_IPUCU = "D:\\Ortak\\01- BTUM UYARILARI\\Meteoroloji Uygulaması";
  const klasorSec = async () => {
    if (mesgul) return;
    if (!window.showDirectoryPicker) return dosyaPenceresi();
    try {
      durum.innerHTML = `İlk kullanımda açılan pencerede <b>${esc(KLASOR_IPUCU)}</b> klasörünü seçin; sonra tek tıkla taranır.`;
      const h = await showDirectoryPicker({ id: "uyari-klasoru", mode: "read" });
      try { await idb((o) => o.put(h, "uyari")); } catch {}
      durum.textContent = "Klasör taranıyor…";
      await klasorTara(h);
    } catch (e) {
      if (e && e.name === "AbortError") { durum.textContent = ""; return; }
      bildir("Chrome bu klasöre izin vermedi: dosyaları seçin", 6000);
      durum.innerHTML = `<span class="hata">Chrome bu klasörü vermedi (Masaüstü, Belgeler, İndirilenler klasörlerinin kendisi ve disk kökleri engelli). Alt klasör seçin; şimdilik dosyaları seçebilirsiniz.</span>`;
      return dosyaPenceresi();
    }
  };
  const dosyaSec = async () => {
    if (mesgul) return;
    // Daha önce klasör seçildiyse doğrudan o taranır; yoksa dosya penceresi açılır
    if (window.showDirectoryPicker) {
      let h = null;
      try { h = await idb((o) => o.get("uyari")); } catch {}
      if (h) {
        try {
          let izin = await h.queryPermission({ mode: "read" });
          if (izin !== "granted") izin = await h.requestPermission({ mode: "read" });
          if (izin === "granted") { durum.textContent = "Klasör taranıyor…"; return await klasorTara(h); }
        } catch {}
        try { await idb((o) => o.delete("uyari")); } catch {}
      }
    }
    return klasorSec();
  };
  const taraBtn = document.getElementById("tara"); if (taraBtn) taraBtn.onclick = dosyaSec;
  const klBtn = document.getElementById("klSec"); if (klBtn) klBtn.onclick = klasorSec;
  document.getElementById("kAra").onkeydown = (e) => { if (e.key === "Enter") e.preventDefault(); };
  giris.onchange = () => { const l = [...giris.files].map((f) => ({ ad: f.name, yol: f.name, al: async () => f })); giris.value = ""; ekle(l); };
  const bolge = document.getElementById("suruk");
  let sayac = 0;
  const dosyaVar = (e) => e.dataTransfer && [...(e.dataTransfer.types || [])].includes("Files");
  const kapat = () => { sayac = 0; bolge.classList.remove("acik"); };
  KLASOR_SURUK = {
    enter: (e) => { if (!dosyaVar(e)) return; e.preventDefault(); sayac++; bolge.classList.add("acik"); },
    over: (e) => { if (dosyaVar(e)) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } },
    leave: (e) => { if (!dosyaVar(e)) return; sayac = Math.max(0, sayac - 1); if (!sayac) bolge.classList.remove("acik"); },
    drop: async (e) => {
      if (!dosyaVar(e)) return; e.preventDefault(); kapat();
      if (mesgul) return;
      durum.textContent = "Dosyalar okunuyor…";
      await ekle(await suruklenenler(e.dataTransfer));
    },
  };
  if (D.satirlar.length) { D.satirlar.forEach((r) => { if (r.durum !== "tamam") r.zatenVar = varMi(r); }); ciz(); }
  else { document.querySelector(".klasor-arac").style.display = "none"; durum.textContent = "Uyarı dosyalarını (PDF ve sosyal medya görseli) aşağıdaki alana sürükleyip bırakın."; }
}

/* ---------- Uygulama olarak yükleme + bildirim ---------- */
let YUKLEME_ISTEGI = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); YUKLEME_ISTEGI = e; });
window.addEventListener("appinstalled", () => { YUKLEME_ISTEGI = null; });
const uygulamaModu = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const iosMu = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const pushDestegi = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const b64ToU8 = (b) => { const p = "=".repeat((4 - (b.length % 4)) % 4), r = atob((b + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };

if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

async function abonelikKaydet(sub) {
  const j = sub.toJSON();
  const { error } = await sb.from("abonelikler").insert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
  if (error && error.code !== "23505") throw new Error(hataMetni(error));   // 23505: bu telefon zaten kayıtlı
}
async function bildirimAc() {
  const reg = await navigator.serviceWorker.ready;
  const izin = await Notification.requestPermission();
  if (izin !== "granted") throw new Error("Bildirim izni verilmedi.");
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(window.VAPID_PUBLIC_KEY) }));
  await abonelikKaydet(sub);
  tercihYaz("bildirimKapali", "0");
}
async function bildirimKapat() {
  const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
  tercihYaz("bildirimGeriAc", "0"); tercihYaz("bildirimKapali", "1");
  if (sub) { try { await sb.rpc("abonelik_sil", { p_endpoint: sub.endpoint }); } catch {} await sub.unsubscribe(); }       // sunucudaki kayıt, ilk başarısız gönderimde kendiliğinden temizlenir
}
// Bildirim yalnızca oturum açıkken: çıkışta bu cihazın aboneliği silinir, aynı cihazda yeniden girişte kendiliğinden açılır
async function cikisBildirimKapat(sunucudanSil) {
  try {
    if (!pushDestegi()) return;
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (!sub) return;
    tercihYaz("bildirimGeriAc", "1");
    if (sunucudanSil) { try { await sb.rpc("abonelik_sil", { p_endpoint: sub.endpoint }); } catch {} }
    await sub.unsubscribe();
  } catch {}
}
async function cikisYap() {
  await cikisBildirimKapat(true);
  await sb.auth.signOut();
}
async function girisBildirimAc() {
  try {
    // Kendini onarma: izin verilmişse ve kullanıcı bildirimi bilerek kapatmadıysa, abonelik tarayıcıda yoksa yeniden alınır,
    // varsa sunucudaki kaydın duruyor olduğundan emin olunur (tarayıcı aboneliği yenilediğinde ya da sunucu geçersiz sayıp sildiğinde bildirim kesilmesin)
    if (tercih("bildirimGeriAc", "0") !== "1" && tercih("bildirimKapali", "0") !== "1" && pushDestegi() && Notification.permission === "granted") {
      const reg0 = await navigator.serviceWorker.ready;
      const sub0 = (await reg0.pushManager.getSubscription()) || (await reg0.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(window.VAPID_PUBLIC_KEY) }));
      await abonelikKaydet(sub0);
      return;
    }
    if (tercih("bildirimGeriAc", "0") !== "1" || !pushDestegi() || Notification.permission !== "granted") return;
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(window.VAPID_PUBLIC_KEY) }));
    await abonelikKaydet(sub);
    tercihYaz("bildirimGeriAc", "0");
  } catch {}
}
let ABONE_KAYDI_YENILENDI = false;
async function bildirimAyar(kap) {          // Tercihler penceresindeki "Bildirimler" bölümü
  const d = kap && kap.querySelector("#tBildirim"); if (!d) return;
  const yukleDugme = YUKLEME_ISTEGI && !uygulamaModu() ? `<button type="button" class="dugme d-ikinci genis" id="uygYukle">📲 Uygulamayı yükle</button>` : "";
  let govde = "";
  if (!pushDestegi()) {
    govde = iosMu() && !uygulamaModu()
      ? `<p class="tercih-not">📲 Bildirim almak için önce siteyi uygulama olarak ekleyin: Safari'de <b>Paylaş</b> → <b>Ana Ekrana Ekle</b>. Sonra ana ekrandaki simgeden açıp buradan bildirimi açın.</p>`
      : `<p class="tercih-not">Bu tarayıcı bildirimleri desteklemiyor.</p>${yukleDugme}`;
  } else {
    let abone = false;
    try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); abone = !!sub && Notification.permission === "granted";
      if (abone && !ABONE_KAYDI_YENILENDI) { ABONE_KAYDI_YENILENDI = true; abonelikKaydet(sub).catch(() => {}); } } catch {}
    if (Notification.permission === "denied") govde = `<p class="tercih-not">🔕 Bildirimler bu cihazda engellenmiş. Tarayıcı/telefon ayarlarından bu site için bildirime izin verin.</p>${yukleDugme}`;
    else if (abone) govde = `<p class="tercih-not">🔔 <b>Açık.</b> Yeni uyarı yüklenince bu cihaza haber gelir.</p><button type="button" class="dugme d-ikinci genis" id="bildirimKapat">Bildirimleri kapat</button>${yukleDugme}`;
    else govde = `<p class="tercih-not">Yeni uyarı yüklenince bu cihaza bildirim gelsin.</p><button type="button" class="dugme d-ana genis" id="bildirimAc">🔔 Bildirimleri aç</button>${yukleDugme}`;
  }
  if (!d.isConnected) return;
  d.innerHTML = govde + `<div class="durum" id="bildirimDurum"></div>`;
  const durum = d.querySelector("#bildirimDurum");
  const bagla = (id, f) => { const b = d.querySelector("#" + id); if (b) b.onclick = async () => { b.disabled = true; try { await f(); } catch (e) { durum.innerHTML = `<span class="hata">${esc(e.message)}</span>`; b.disabled = false; } }; };
  bagla("bildirimAc", async () => { await bildirimAc(); bildir("Bildirimler açıldı"); await bildirimAyar(kap); });
  bagla("bildirimKapat", async () => { await bildirimKapat(); bildir("Bildirimler kapatıldı"); await bildirimAyar(kap); });
  const y = d.querySelector("#uygYukle");
  if (y) y.onclick = async () => { const i = YUKLEME_ISTEGI; YUKLEME_ISTEGI = null; if (i) { i.prompt(); await i.userChoice.catch(() => {}); } await bildirimAyar(kap); };
}

/* ---------- Yönlendirme ---------- */
// ---- Sistem yöneticisi: kullanıcı listesi, bildirim durumu, şifre sıfırlama ----
const SIFRE_HARF = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const sifreUret = () => { const b = new Uint32Array(12); crypto.getRandomValues(b); return [...b].map((x) => SIFRE_HARF[x % SIFRE_HARF.length]).join(""); };
const kisaTarih = (iso) => iso ? new Date(iso).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
async function sayfaKullanicilar() {
  if (ROL !== "yonetici") { el().innerHTML = `<p class="bos">Bu sayfa yalnızca sistem yöneticisi içindir.</p>`; return; }
  el().innerHTML = `<h2>👥 Kullanıcılar</h2><p class="bos">Yükleniyor…</p>`;
  const { data, error } = await sb.rpc("kullanici_ozet");
  if (error) { el().innerHTML = `<h2>👥 Kullanıcılar</h2><p class="bos">Liste alınamadı: ${esc(hataMetni(error))}<br>Supabase'de 21-yonetici.sql dosyasını çalıştırdınız mı?</p>`; return; }
  const l = data || [], bildirimli = l.filter((x) => x.cihaz > 0).length;
  el().innerHTML = `<h2>👥 Kullanıcılar</h2>
    <div class="kart" style="margin-bottom:14px"><b>${bildirimli} / ${l.length}</b> hesapta en az bir cihaz bildirime kayıtlı.
      <span style="color:var(--soluk);display:block;font-size:13.5px;margin-top:4px">“Son etkinlik”, hesabın en son oturum yenilediği zamandır (uygulamanın açık kullanıldığı son an). “Cihaz”, bildirime kayıtlı telefon/bilgisayar sayısıdır.</span></div>
    <div class="kul-liste">${l.map((x) => `<div class="kart kul-satir" data-e="${esc(x.eposta)}">
      <div class="kul-ad"><b>${esc(String(x.eposta).split("@")[0])}</b><span class="kucuk-not">${esc(x.eposta)}</span></div>
      <div class="kul-bilgi"><span>Son giriş: <b>${kisaTarih(x.son_giris)}</b></span><span>Son etkinlik: <b>${kisaTarih(x.son_etkinlik)}</b></span>
        <span class="${x.cihaz > 0 ? "kul-acik" : "kul-kapali"}">${x.cihaz > 0 ? `🔔 ${x.cihaz} cihaz` : "🔕 bildirim yok"}${x.son_abonelik ? ` · son kayıt ${kisaTarih(x.son_abonelik)}` : ""}</span></div>
      <button type="button" class="dugme d-ikinci kucuk" data-sifirla>🔑 Şifre sıfırla</button></div>`).join("") || `<p class="bos">Kullanıcı yok.</p>`}</div>`;
  el().querySelectorAll("[data-sifirla]").forEach((b) => { b.onclick = () => sifreSifirla(b.closest("[data-e]").dataset.e, b); });
}
async function sifreSifirla(eposta, dugme) {
  const onerilen = sifreUret();
  const soru = onayKutusu(`<b>${esc(eposta)}</b> için yeni geçici şifre belirleyin (en az 10 karakter).<br><input id="ysifre" type="text" value="${onerilen}" autocomplete="off" spellcheck="false" style="width:100%;margin-top:10px;padding:10px;border:1px solid var(--cizgi);border-radius:10px;font:600 17px monospace"><br><button type="button" class="dugme d-ikinci kucuk" id="yrastgele" style="margin-top:8px">🎲 Rastgele öner</button><p style="color:var(--soluk);font-size:13px;margin:10px 0 0">Şifreyi kullanıcıya siz iletirsiniz. Girdikten sonra Tercihler’den kendi şifresini belirlemesini söyleyin.</p>`, "Şifreyi değiştir", "İptal", true);
  const girdi = document.getElementById("ysifre"); document.getElementById("yrastgele").onclick = () => { girdi.value = sifreUret(); };
  if (!(await soru)) return;
  const sifre = girdi.value.trim();
  if (sifre.length < 10) { bildir("Şifre en az 10 karakter olmalı", 3500); return; }
  dugme.disabled = true;
  try {
    const { data, error } = await sb.functions.invoke("kullanici-sifre", { body: { eposta, sifre } });
    if (error || !data || data.hata || !data.tamam) throw new Error((data && data.hata) || (error && error.message) || "İşlem başarısız");
    await kopyala(sifre);
    await onayKutusu(`<b>${esc(eposta)}</b> şifresi değiştirildi.<br><br>Yeni şifre: <b style="font:700 18px monospace">${esc(sifre)}</b><br><span style="color:var(--soluk);font-size:13px">Şifre panoya kopyalandı. Bu pencere kapanınca tekrar görüntülenemez.</span>`, "Tamam", "Kapat", true);
  } catch (e) { bildir("Şifre değiştirilemedi: " + e.message, 4500); }
  dugme.disabled = false;
}

async function yonlendir() {
  const p = decodeURIComponent(location.hash.slice(1) || "/").split("/").filter(Boolean);
  window.scrollTo(0, 0);
  if (p[0] !== "giris") YENI_GIRIS = false;
  if (p[0] !== "pdf") document.body.classList.remove("pdf-modu");
  document.body.classList.toggle("kilitli", !OTURUM);
  if (!OTURUM) { TUM = []; sonCekim = 0; document.getElementById("menu").innerHTML = ""; document.getElementById("altMenu").innerHTML = ""; const kmobil = document.getElementById("kullaniciMobil"); if (kmobil) kmobil.innerHTML = ""; const yet = document.getElementById("yetki"); if (yet) yet.innerHTML = `<a href="#/giris">Yetkili girişi</a>`; return sayfaGiris(); }
  try {
    await verileriYukle();
  } catch (e) { el().innerHTML = `<p class="bos">Veriler alınamadı: ${esc(e.message)}</p>`; return; }
  menuCiz();
  document.body.dataset.sayfa = p.length ? "ic" : "ana";
  if (!p.length) { sayfaBugun(); onayKarti(); return; }
  switch (p[0]) {
    case "uyarilar": return p[1] ? aramaliListe(`${p[1]} Uyarıları`, `<a href="#/">Bugün</a> › <a href="#/uyarilar">İl Uyarıları</a>`, sirala(TUM.filter((k) => k.tur === "il" && k.il === p[1]))) : sayfaIller();
    case "deniz": return p[1] ? aramaliListe(p[1] === "-" ? "Deniz Uyarıları (il belirtilmemiş)" : `${p[1]} Deniz Uyarıları`, `<a href="#/">Bugün</a> › <a href="#/deniz">Deniz Uyarıları</a>`,
      sirala(TUM.filter((k) => k.tur === "deniz" && (p[1] === "-" ? !ilListe("deniz").includes(k.il) : k.il === p[1])))) : sayfaDenizIller();
    case "raporlar": return p[1] && T[p[1]] ? aramaliListe(T[p[1]].coklu, `<a href="#/">Bugün</a> › <a href="#/raporlar">Raporlar</a>`, sirala(TUM.filter((k) => k.tur === p[1]))) : sayfaRaporlar();
    case "gun": return sayfaGun(p[1]);
    case "kayit": return sayfaKayit(p[1]);
    case "pdf": {
      const k = TUM.find((x) => x.id === p[1]);
      if (!k) { el().innerHTML = `<p class="bos">Kayıt bulunamadı.</p>`; return; }
      return sayfaPdf(k);
    }
    case "yukle": return sayfaYukle();
    case "klasor": return sayfaKlasor();
    case "giris": return sayfaGiris();
    case "sifre": return sayfaSifre();
    case "onay": return sayfaOnay();
    case "kullanicilar": return sayfaKullanicilar();
    default: sayfaBugun(); onayKarti(); return;
  }
}
window.addEventListener("hashchange", yonlendir);
// Menüdeki "＋ Yükle"ye basınca: yüklenmiş / sitede zaten olan satırlar temizlenir, boş sürükle-bırak ekranı gelir (bekleyen dosyalar kalır)
document.addEventListener("click", (e) => {
  const a = e.target.closest && e.target.closest("a.ykl");
  if (!a || !KLASOR_D) return;
  KLASOR_D.satirlar = KLASOR_D.satirlar.filter((r) => r.durum !== "tamam" && !r.zatenVar);
  if (location.hash.startsWith("#/klasor") || location.hash.startsWith("#/yukle")) { if (!location.hash.startsWith("#/klasor")) return; e.preventDefault(); yonlendir(); }
});
window.addEventListener("resize", (() => { let w = genis(); return () => { if (genis() !== w) { w = genis(); yonlendir().catch(() => {}); } }; })());
setInterval(() => {
  const ana = !location.hash || location.hash === "#/";
  const ara = document.getElementById("ara");
  if (ana && !(ara && ara.value) && !document.hidden) yonlendir().catch(() => {});
}, 60000);

/* ---------- Yükleme hesabı (web): müdür onayları tamamlanınca ses + baloncuk ---------- */
const TAMAM_ONAY = new Set(); let ONAY_ILK = true, SES_BAGLAM = null, ONAY_MESGUL = false, ONAY_IMZA = "";
const sesHazirla = () => { try { SES_BAGLAM = SES_BAGLAM || new (window.AudioContext || window.webkitAudioContext)(); if (SES_BAGLAM.state === "suspended") SES_BAGLAM.resume(); } catch {} };
["pointerdown", "keydown"].forEach((a) => document.addEventListener(a, sesHazirla, { once: true }));
function onaySesi() {            // kısa, iki notalı zil sesi (ses dosyası gerekmez)
  try {
    sesHazirla(); const c = SES_BAGLAM; if (!c) return;
    [[880, 0], [1318.5, 0.18]].forEach(([f, t0]) => {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
      o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(c.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.start(t); o.stop(t + 0.65);
    });
  } catch {}
}
async function bildirimAcikMi() {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return false;
    const reg = await navigator.serviceWorker.ready;
    return !!(await reg.pushManager.getSubscription());
  } catch { return false; }
}
async function onayKontrol() {
  if (ROL !== "yukleyen" || !genis() || !OTURUM) { ONAY_ILK = true; return; }
  if (ONAY_MESGUL) return; ONAY_MESGUL = true;
  try {
    const satirlar = await tumunuAl("onaylar", "kayit_id"), yon = onaycilar();
    if (!satirlar || !yon.length) return;
    const m = {}; satirlar.forEach((o) => { (m[o.kayit_id] ||= new Set()).add(String(o.eposta).toLowerCase()); });
    const tamam = new Set(Object.keys(m).filter((id) => yon.every((y) => m[id].has(y.eposta.toLowerCase()))));
    const yeniler = [...tamam].filter((id) => !TAMAM_ONAY.has(id));
    TAMAM_ONAY.clear(); tamam.forEach((id) => TAMAM_ONAY.add(id));
    const imza = Object.keys(m).sort().map((id) => id + ":" + [...m[id]].sort().join(",")).join("|");   // kim onayladı: her değişiklikte farklı olur
    const imzaDegisti = !ONAY_ILK && imza !== ONAY_IMZA; ONAY_IMZA = imza;
    if (ONAY_ILK) { ONAY_ILK = false; return; }                 // ilk okuma yalnızca başlangıç durumudur
    if (!yeniler.length && !imzaDegisti) return;
    await verileriYukle(true);                                    // listeler güncel kalsın
    if (imzaDegisti) {                                            // bir müdür onayladı: Onay / Bugün ekranı yenilemeden güncellensin (yazı yazarken dokunma)
      const odak = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      const h = location.hash.replace(/^#\/?/, "").split("/")[0];
      if (!odak && (h === "onay" || h === "")) { const y = window.scrollY; menuCiz(); await yonlendir(); window.scrollTo(0, y); }
    }
    if (!yeniler.length) return;
    if (!(await bildirimAcikMi())) return;
    const adlar = yeniler.map((id) => TUM.find((k) => k.id === id)).filter((k) => k && ONAYLI_TURLER.includes(k.tur)).map((k) => k.baslik);
    if (!adlar.length) return;
    onaySesi();
    onayBalonu(adlar);
  } catch {} finally { ONAY_MESGUL = false; }
}
setInterval(() => onayKontrol(), window.ONAY_ARALIK || 20000);
setTimeout(() => onayKontrol(), 4000);
sb.auth.onAuthStateChange((olay, oturum) => {
  if (olay === "INITIAL_SESSION") return;
  if (olay === "SIGNED_OUT") cikisBildirimKapat(false);          // oturum başka yoldan kapanırsa da bildirim durur
  if (olay === "SIGNED_IN") setTimeout(() => girisBildirimAc(), 0);
  setTimeout(async () => {                      // olay içinde doğrudan Supabase çağrısı yapılmaz
    const once = (OTURUM && OTURUM.id) + "|" + ROL;
    await oturumGuncelle(oturum ? oturum.user : null);
    if (once !== (OTURUM && OTURUM.id) + "|" + ROL) yonlendir().catch(() => {});
  }, 0);
});
sb.auth.getSession().then(({ data }) => { if (!data.session) cikisBildirimKapat(false); return oturumGuncelle(data.session ? data.session.user : null); }).catch(() => {}).finally(() => yonlendir());

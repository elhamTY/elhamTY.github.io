/* Interface text for the newer pages (students, talks, demos, filters, dark mode…), merged into I18N. */
(function () {
  "use strict";
  const X = {
    en: {
      navGroup: { research: "Research", teaching: "Teaching" },
      dd: { teaching: "Courses & materials", students: "For students", citations: "Citation analysis", coauthors: "Co-authors", projects: "Projects & datasets", demos: "Model demos", talks: "Talks & awards" },
      pages: { students: "For students", studentsSub: "Project and thesis topics, what I look for, how to apply and office hours" },
      stu: {
        topics: "Open project & thesis topics", topicsSoon: "Project and thesis topics will be announced here. You are welcome to write to me with your own idea.",
        level: { undergrad: "Undergraduate project", "2209a": "TÜBİTAK 2209-A", msc: "MSc thesis", phd: "PhD thesis", intern: "Internship", any: "Any level" },
        status: { open: "Open", taken: "Taken", soon: "Soon" }, skills: "Useful skills",
        lookFor: "What I look for", apply: "How to apply", office: "Office hours", room: "Room", book: "Book a meeting", write: "Write to me",
        soon: "Will be added soon.", links: "Useful links", materials: "Course materials", supervised: "Supervised projects", datasets: "Datasets", pubs: "My publications",
        mailSubject: "Student enquiry", more: "Details",
      },
    },
    tr: {
      navGroup: { research: "Araştırma", teaching: "Eğitim" },
      dd: { teaching: "Dersler ve materyaller", students: "Öğrenciler için", citations: "Atıf analizi", coauthors: "Ortak yazarlar", projects: "Projeler ve veri setleri", demos: "Model demoları", talks: "Sunumlar ve ödüller" },
      pages: { students: "Öğrenciler için", studentsSub: "Proje ve tez konuları, öğrencilerde aradıklarım, başvuru ve görüşme saatleri" },
      stu: {
        topics: "Açık proje ve tez konuları", topicsSoon: "Proje ve tez konuları burada duyurulacaktır. Kendi fikrinizle de bana yazabilirsiniz.",
        level: { undergrad: "Lisans projesi", "2209a": "TÜBİTAK 2209-A", msc: "Yüksek lisans tezi", phd: "Doktora tezi", intern: "Staj", any: "Her düzey" },
        status: { open: "Açık", taken: "Dolu", soon: "Yakında" }, skills: "Faydalı beceriler",
        lookFor: "Öğrencilerde aradıklarım", apply: "Nasıl başvurulur", office: "Görüşme saatleri", room: "Oda", book: "Randevu al", write: "Bana yazın",
        soon: "Yakında eklenecek.", links: "Faydalı bağlantılar", materials: "Ders materyalleri", supervised: "Danışmanlık yaptığım projeler", datasets: "Veri setleri", pubs: "Yayınlarım",
        mailSubject: "Öğrenci talebi", more: "Ayrıntılar",
      },
    },
    ku: {
      navGroup: { research: "توێژینەوە", teaching: "وانەوتنەوە" },
      dd: { teaching: "وانە و کەرەستەکان", students: "بۆ خوێندکاران", citations: "شیکاری ئاماژەپێدان", coauthors: "هاوبەشە نووسەران", projects: "پرۆژە و داتاسێتەکان", demos: "تاقیکردنەوەی مۆدێلەکان", talks: "وتار و خەڵاتەکان" },
      pages: { students: "بۆ خوێندکاران", studentsSub: "بابەتی پرۆژە و نامە، ئەوەی لە خوێندکاردا بەدوایدا دەگەڕێم، چۆنیەتی پێشکەشکردن و کاتەکانی چاوپێکەوتن" },
      stu: {
        topics: "بابەتە کراوەکانی پرۆژە و نامە", topicsSoon: "بابەتەکانی پرۆژە و نامە لێرە ڕادەگەیەنرێن. دەتوانیت بە بیرۆکەی خۆشتەوە بۆم بنووسیت.",
        level: { undergrad: "پرۆژەی بەکالۆریۆس", "2209a": "TÜBİTAK 2209-A", msc: "نامەی ماستەر", phd: "نامەی دکتۆرا", intern: "ڕاهێنانی کار", any: "هەموو ئاستێک" },
        status: { open: "کراوە", taken: "گیراوە", soon: "بەم زووانە" }, skills: "تواناکانی بەسوود",
        lookFor: "ئەوەی لە خوێندکاردا بەدوایدا دەگەڕێم", apply: "چۆن داواکاری پێشکەش بکەیت", office: "کاتەکانی چاوپێکەوتن", room: "ژوور", book: "کاتێک دیاری بکە", write: "بۆم بنووسە",
        soon: "بەم زووانە زیاد دەکرێت.", links: "بەستەرە بەسوودەکان", materials: "کەرەستەکانی وانە", supervised: "ئەو پرۆژانەی سەرپەرشتیان دەکەم", datasets: "داتاسێتەکان", pubs: "بڵاوکراوەکانم",
        mailSubject: "داواکاری خوێندکار", more: "وردەکاری",
      },
    },
  };
  const merge = (a, b) => { for (const k of Object.keys(b)) { if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && a[k] && typeof a[k] === "object") merge(a[k], b[k]); else a[k] = b[k]; } return a; };
  for (const l of Object.keys(X)) if (window.I18N && window.I18N[l]) merge(window.I18N[l], X[l]);
})();

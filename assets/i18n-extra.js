/* Interface text for the newer pages (students, talks, demos, filters, dark mode…), merged into I18N. */
(function () {
  "use strict";
  const X = {
    en: {
      navGroup: { research: "Research", teaching: "Teaching" },
      cv: { pdf: "Download PDF" },
      pubs: { ga: "Graphical abstract", plain: "Plain-language summary", citedBy: "Cited by {n}" },
      dd: { teaching: "Courses & materials", students: "For students", citations: "Citation analysis", coauthors: "Co-authors", projects: "Projects & datasets", demos: "Model demos", talks: "Talks & awards" },
      pages: { students: "For students", studentsSub: "Project and thesis topics, what I look for, how to apply and office hours", talks: "Talks & awards", talksSub: "Invited talks, conference presentations, posters, grants and honours", demos: "Model demos", demosSub: "Try my deep learning models in your browser: upload an image and see the prediction" },
      dm: { soon: "Interactive demos of my models will appear here soon. You will be able to upload an image and see the model’s prediction.", try: "Try it", open: "Open in a new tab", code: "Code", paper: "Paper", dataset: "Dataset", close: "Close",
        wake: "The demo runs on Hugging Face Spaces. If it is asleep, it may take up to a minute to start.", live: "Live", soonBadge: "Coming soon", note: "These demos are for research and education only. They are not medical devices and must not be used for diagnosis." },
      tk: { talks: "Talks & presentations", soon: "My talks and conference presentations will be listed here, with slides where possible.",
        type: { invited: "Invited talk", keynote: "Keynote", oral: "Oral presentation", poster: "Poster", seminar: "Seminar", workshop: "Workshop / tutorial", panel: "Panel", other: "Talk" },
        slides: "Slides", video: "Video", paper: "Paper", event: "Event page", grants: "Grants & scholarships", grantsSoon: "Grants and scholarships will be listed here.",
        awards: "Honours & awards", awardsSoon: "Honours and awards will be listed here.", allCerts: "All certificates & awards", nTalks: "talks & presentations", nAwards: "honours & awards", nGrants: "grants & scholarships", online: "Online" },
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
      cv: { pdf: "PDF indir" },
      pubs: { ga: "Grafik özet", plain: "Sade dilde özet", citedBy: "{n} atıf" },
      dd: { teaching: "Dersler ve materyaller", students: "Öğrenciler için", citations: "Atıf analizi", coauthors: "Ortak yazarlar", projects: "Projeler ve veri setleri", demos: "Model demoları", talks: "Sunumlar ve ödüller" },
      pages: { students: "Öğrenciler için", studentsSub: "Proje ve tez konuları, öğrencilerde aradıklarım, başvuru ve görüşme saatleri", talks: "Sunumlar ve ödüller", talksSub: "Davetli konuşmalar, kongre sunumları, posterler, destekler ve ödüller", demos: "Model demoları", demosSub: "Derin öğrenme modellerimi tarayıcınızda deneyin: bir görüntü yükleyin ve tahmini görün" },
      dm: { soon: "Modellerimin etkileşimli demoları yakında burada olacak. Bir görüntü yükleyip modelin tahminini görebileceksiniz.", try: "Dene", open: "Yeni sekmede aç", code: "Kod", paper: "Makale", dataset: "Veri seti", close: "Kapat",
        wake: "Demo Hugging Face Spaces üzerinde çalışır. Uyku modundaysa açılması bir dakikayı bulabilir.", live: "Çalışıyor", soonBadge: "Yakında", note: "Bu demolar yalnızca araştırma ve eğitim amaçlıdır. Tıbbi cihaz değildir ve tanı için kullanılamaz." },
      tk: { talks: "Konuşmalar ve sunumlar", soon: "Konuşmalarım ve kongre sunumlarım, mümkün olduğunca slaytlarıyla birlikte burada listelenecektir.",
        type: { invited: "Davetli konuşma", keynote: "Açılış konuşması", oral: "Sözlü sunum", poster: "Poster", seminar: "Seminer", workshop: "Atölye / eğitim", panel: "Panel", other: "Konuşma" },
        slides: "Slaytlar", video: "Video", paper: "Makale", event: "Etkinlik sayfası", grants: "Destekler ve burslar", grantsSoon: "Destekler ve burslar burada listelenecektir.",
        awards: "Onur ve ödüller", awardsSoon: "Ödüller burada listelenecektir.", allCerts: "Tüm sertifika ve ödüller", nTalks: "konuşma ve sunum", nAwards: "onur ve ödül", nGrants: "destek ve burs", online: "Çevrim içi" },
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
      cv: { pdf: "داگرتنی PDF" },
      pubs: { ga: "پوختەی وێنەیی", plain: "پوختە بە زمانی سادە", citedBy: "{n} ئاماژەپێدان" },
      dd: { teaching: "وانە و کەرەستەکان", students: "بۆ خوێندکاران", citations: "شیکاری ئاماژەپێدان", coauthors: "هاوبەشە نووسەران", projects: "پرۆژە و داتاسێتەکان", demos: "تاقیکردنەوەی مۆدێلەکان", talks: "وتار و خەڵاتەکان" },
      pages: { students: "بۆ خوێندکاران", studentsSub: "بابەتی پرۆژە و نامە، ئەوەی لە خوێندکاردا بەدوایدا دەگەڕێم، چۆنیەتی پێشکەشکردن و کاتەکانی چاوپێکەوتن", talks: "وتار و خەڵاتەکان", talksSub: "وتاری بانگهێشتکراو، پێشکەشکردن لە کۆنفرانس، پۆستەر، پاڵپشتی و خەڵاتەکان", demos: "تاقیکردنەوەی مۆدێلەکان", demosSub: "مۆدێلەکانی فێربوونی قووڵم لە وێبگەڕەکەتدا تاقی بکەرەوە: وێنەیەک باربکە و پێشبینییەکە ببینە" },
      dm: { soon: "تاقیکردنەوەی کارلێکەری مۆدێلەکانم بەم زووانە لێرە دەبن. دەتوانیت وێنەیەک باربکەیت و پێشبینی مۆدێلەکە ببینیت.", try: "تاقیکردنەوە", open: "لە تابێکی نوێدا بیکەرەوە", code: "کۆد", paper: "توێژینەوە", dataset: "داتاسێت", close: "داخستن",
        wake: "تاقیکردنەوەکە لەسەر Hugging Face Spaces کار دەکات. ئەگەر خەوتبێت، لەوانەیە تا خولەکێک بخایەنێت بۆ دەستپێکردن.", live: "چالاکە", soonBadge: "بەم زووانە", note: "ئەم تاقیکردنەوانە تەنها بۆ توێژینەوە و فێرکارین. ئامێری پزیشکی نین و بۆ دەستنیشانکردنی نەخۆشی بەکارنایەن." },
      tk: { talks: "وتار و پێشکەشکردنەکان", soon: "وتار و پێشکەشکردنەکانم لە کۆنفرانسەکاندا لێرە دادەنرێن، لەگەڵ سلایدەکانیان ئەگەر بکرێت.",
        type: { invited: "وتاری بانگهێشتکراو", keynote: "وتاری سەرەکی", oral: "پێشکەشکردنی زارەکی", poster: "پۆستەر", seminar: "سیمینار", workshop: "وۆرکشۆپ / خول", panel: "پانێڵ", other: "وتار" },
        slides: "سلاید", video: "ڤیدیۆ", paper: "توێژینەوە", event: "پەڕەی چالاکی", grants: "پاڵپشتی و بورسەکان", grantsSoon: "پاڵپشتی و بورسەکان لێرە دادەنرێن.",
        awards: "خەڵات و ڕێزلێنان", awardsSoon: "خەڵاتەکان لێرە دادەنرێن.", allCerts: "هەموو بڕوانامە و خەڵاتەکان", nTalks: "وتار و پێشکەشکردن", nAwards: "خەڵات و ڕێزلێنان", nGrants: "پاڵپشتی و بورس", online: "ئۆنلاین" },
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

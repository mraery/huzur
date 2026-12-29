/**
 * Huzur v3.0 - Rehberli Meditasyonlar, Nefes Teknikleri ve Zen Bilgelik Veri Havuzu
 */

const MEDITATION_CATEGORIES = [
  { id: "all", name: "Tümü", icon: "✨" },
  { id: "uyku", name: "Uyku", icon: "🌙" },
  { id: "stres", name: "Stres", icon: "🛡️" },
  { id: "odak", name: "Odak", icon: "🎯" },
  { id: "sabah", name: "Sabah", icon: "🌅" },
  { id: "beden", name: "Beden", icon: "🫀" },
  { id: "sefkat", name: "Şefkat", icon: "🕊️" }
];

const GUIDED_MEDITATIONS = [
  {
    id: "med_sleep",
    title: "Derin Uykuya Geçiş",
    subtitle: "Günün yorgunluğunu ve zihindeki düşünce bulutlarını serbest bırak.",
    category: "uyku",
    categoryName: "Derin Uyku",
    icon: "🌙",
    duration: 600,
    durationText: "10 Dk",
    ambientPreset: "gece",
    gradient: "from-indigo-950 via-slate-900 to-black",
    accentColor: "#818cf8",
    steps: [
      { time: 0, text: "Yatağına rahatça uzan. Başını yastığına hafifçe bırak ve gözlerini usulca kapat.", cue: "Gözlerini kapat ve gevşe" },
      { time: 30, text: "Bugün olan her şey geride kaldı. Artık hiçbir şeyi çözmek ya da düşünmek zorunda değilsin.", cue: "Günü geride bırak" },
      { time: 70, text: "Derin bir nefes al... Burnundan yavaşça doldur ciğerlerini... Ve ağzından uzun bir nefes ver.", cue: "Derin nefes al ve ver" },
      { time: 120, text: "Bedeninin yatağa bıraktığı ağırlığı hisset. Omuzların, kolların ve sırtın tamamen serbest kalsın.", cue: "Kaslarını gevşet" },
      { time: 180, text: "Zihninden geçen düşünceleri bir nehirde yüzen kuru yapraklar gibi izle. Onlara tutunma, sadece akıp gitmelerine izin ver.", cue: "Düşünceleri serbest bırak" },
      { time: 260, text: "Ayak parmaklarından başına kadar tatlı bir ılık dalganın yayıldığını hayal et.", cue: "Huzur dalgası" },
      { time: 360, text: "Şu an güvendesin. Gece senin dinlenme ve yenilenme zamanın.", cue: "Güvendesin" },
      { time: 480, text: "Nefesin sakin, kalp atışların dingin. Kendini uykunun yumuşak kollarına bırak.", cue: "Huzurlu rüyalar..." }
    ]
  },
  {
    id: "med_morning",
    title: "Sabah Tazelenmesi & Güne Niyet",
    subtitle: "Yeni güne dingin, açık ve pozitif bir enerjiyle adım at.",
    category: "sabah",
    categoryName: "Sabah Uyanışı",
    icon: "🌅",
    duration: 300,
    durationText: "5 Dk",
    ambientPreset: "piyano",
    gradient: "from-amber-950 via-orange-950 to-slate-950",
    accentColor: "#f59e0b",
    steps: [
      { time: 0, text: "Rahat bir oturuşa geç. Omurganı dik, omuzlarını rahat tut. Yeni günün ışığını içine çek.", cue: "Yeni güne merhaba" },
      { time: 30, text: "Bugün sana verilmiş yepyeni, tertemiz bir sayfa. Derin bir nefesle ciğerlerini hayat enerjisiyle doldur.", cue: "Taze nefes al" },
      { time: 75, text: "Gülümse. Yüzündeki hafif bir tebessüm sinir sistemine huzur ve güven sinyali gönderir.", cue: "Hafifçe gülümse" },
      { time: 130, text: "Bugün için bir niyet belirle: 'Bugün sakin kalmayı seçiyorum', 'Bugün sevgiyle hareket ediyorum'.", cue: "Günün niyetini belirle" },
      { time: 200, text: "Karşılaşacağın her durumu olgunluk ve zarafetle karşılayacak güce sahipsin.", cue: "İçindeki güce güven" },
      { time: 260, text: "Derin bir nefes al ve hazır hissettiğinde gözlerini dünyaya neşeyle aç.", cue: "Günün aydın olsun!" }
    ]
  },
  {
    id: "med_stress",
    title: "Hızlı Stres & Kaygı Savar",
    subtitle: "Panik, baskı ve zihinsel sıkışıklığı 3 dakikada eriten acil sükunet seansı.",
    category: "stres",
    categoryName: "Stres Savar",
    icon: "🛡️",
    duration: 180,
    durationText: "3 Dk",
    ambientPreset: "yagmur",
    gradient: "from-cyan-950 via-teal-950 to-slate-950",
    accentColor: "#06b6d4",
    steps: [
      { time: 0, text: "Dur. Ne yapıyorsan bir anlığına bırak. Ayaklarını yere sağlam bas.", cue: "Her şeyi durdur" },
      { time: 25, text: "Şimdi burnundan 4 saniyede derin bir nefes al... Ve 6 saniyede yavaşça üfle.", cue: "Yavaş ve uzun nefes ver" },
      { time: 60, text: "Fark et: Şu anda tehlikede değilsin. Zihnin bir fırtına yaratıyor olabilir ama sen o fırtına değilsin, gökyüzüsün.", cue: "Sen gökyüzüsün" },
      { time: 100, text: "Çeneni sıkmayı bırak. Kaşlarının arasını serbest bırak. Omuzlarını aşağıya düşür.", cue: "Fiziksel gerilimi bırak" },
      { time: 140, text: "Her şey kontrolünde olmak zorunda değil. Hayatın kendi akışına güvenebilirsin.", cue: "Bırak aksın..." }
    ]
  },
  {
    id: "med_focus",
    title: "Derin Odaklanma & Zihinsel Akış",
    subtitle: "Ders çalışma, kod yazma ve yaratıcı işler öncesi zihni tek bir noktada toplama.",
    category: "odak",
    categoryName: "Odaklanma",
    icon: "🎯",
    duration: 420,
    durationText: "7 Dk",
    ambientPreset: "kamp",
    gradient: "from-blue-950 via-indigo-950 to-slate-950",
    accentColor: "#3b82f6",
    steps: [
      { time: 0, text: "Dik otur. Çalışacağın alanı sadeleştir. Dikkatin sadece nefesinde toplansın.", cue: "Dikkatini topla" },
      { time: 40, text: "Burnunun ucundaki hava giriş çıkışını izle. Serin hava giriyor, ılık hava çıkıyor.", cue: "Hava akışını izle" },
      { time: 100, text: "Aklına gelen yapılacaklar listesini zihnindeki bir çekmeceye koy ve çekmeceyi kapat.", cue: "Zihinsel çekmeceyi kapat" },
      { time: 180, text: "Tek bir hedef, tek bir an. Bölünmemiş dikkat, en büyük üretkenlik kaynağındır.", cue: "Tek noktaya odak" },
      { time: 280, text: "Zihnin berrak bir göl gibi durgunlaştı. Artık akıştasın.", cue: "Akıştasın (Flow)" },
      { time: 370, text: "Son bir berrak nefes al ve görevinin başına tam odaklanmayla geç.", cue: "Odaklanmaya hazırsın!" }
    ]
  },
  {
    id: "med_bodyscan",
    title: "Derin Beden Taraması (Body Scan)",
    subtitle: "Baştan ayağa tüm organ ve kaslardaki mikro gerginlikleri çözme.",
    category: "beden",
    categoryName: "Beden Taraması",
    icon: "🫀",
    duration: 600,
    durationText: "10 Dk",
    ambientPreset: "zen",
    gradient: "from-emerald-950 via-teal-950 to-slate-950",
    accentColor: "#10b981",
    steps: [
      { time: 0, text: "Sırtüstü uzan veya omurgan dik şekilde otur. Dikkatini ayak parmaklarına odakla.", cue: "Ayak parmakların" },
      { time: 60, text: "Ayak tabanların, bileklerin ve bacakların... Oradaki ağırlığı ve sıcaklığı hisset, tamamen serbest bırak.", cue: "Bacaklar serbest" },
      { time: 140, text: "Kalça ve karın bölgesine gel. Karnındaki nefes iniş kalkışını izle. Karnını sıkma, gevşet.", cue: "Karnını serbest bırak" },
      { time: 220, text: "Göğüs kafesin, kalbin ve ciğerlerin... Yaşam ritmine minnetle kulak ver.", cue: "Kalp atışların" },
      { time: 310, text: "Omuzların ve boynun... Günün yükünü en çok taşıyan bu bölgeye sevgi dolu bir nefes gönder.", cue: "Omuzları düşür" },
      { time: 410, text: "Yüz kasların: çenen, dilin, göz kapakların, alnın... Tam bir pürüzsüzlük hissi.", cue: "Yüz kaslarını gevşet" },
      { time: 520, text: "Tüm bedenin artık bir bütün halinde derin bir huzur ve hafiflik içinde.", cue: "Bütünsel huzur" }
    ]
  },
  {
    id: "med_metta",
    title: "Öz Şefkat & Affetme (Metta)",
    subtitle: "Kendine duyduğun sert eleştirileri yumuşat, kalbindeki sıcaklığı uyandır.",
    category: "sefkat",
    categoryName: "Öz Şefkat",
    icon: "🕊️",
    duration: 420,
    durationText: "7 Dk",
    ambientPreset: "piyano",
    gradient: "from-rose-950 via-pink-950 to-slate-950",
    accentColor: "#f43f5e",
    steps: [
      { time: 0, text: "Elini kalbinin üzerine koy. Kalbinin sıcaklığını ve ritmini avucunun içinde hisset.", cue: "Elini kalbine koy" },
      { time: 40, text: "İçinden tekrar et: 'Ben de herkes gibi hata yapabilirim. İnsanım ve bu halimle sevilmeye layığım.'", cue: "Kendini kucakla" },
      { time: 120, text: "Kendine gösterdiğin acımasız eleştirilerin sesini kıs. Bir dostun sana gelseydi ona nasıl şefkatle yaklaşırdın?", cue: "Dost şefkati" },
      { time: 210, text: "Şimdi kalbinden yumuşak bir sevgi ışığının yayıldığını düşün. Bu ışık önce seni sarsın.", cue: "Şefkat ışığı" },
      { time: 300, text: "Sonra sevdiklerine, ardından tüm canlılara bu huzur ve esenlik dileğini gönder: 'Huzurlu olun, güvende olun.'", cue: "Tüm evrene sevgi" }
    ]
  },
  {
    id: "med_mountain",
    title: "Dağ Gibi Sarsılmaz Meditasyonu",
    subtitle: "Fırtınalara, rüzgarlara ve değişen mevsimlere karşı sağlam ve vakur duruş.",
    category: "odak",
    categoryName: "Denge & Güç",
    icon: "🏔️",
    duration: 480,
    durationText: "8 Dk",
    ambientPreset: "okyanus",
    gradient: "from-slate-900 via-stone-900 to-black",
    accentColor: "#a8a29e",
    steps: [
      { time: 0, text: "Gözlerinin önünde ulu, heybetli bir dağ canlandır. Kökleri yerin derinliklerinde, zirvesi göklere uzanan bir dağ.", cue: "Ulu dağı hayal et" },
      { time: 60, text: "Şimdi o dağın senin kendi bedenin olduğunu hisset. Oturuşun sağlam, başın vakur, sırtın dimdik.", cue: "Dağ ol" },
      { time: 150, text: "Dağın üzerinden mevsimler geçer: kar yağar, fırtınalar kopar, güneş yakar. Ama dağ daima sabırla ve dinginlikle durur.", cue: "Mevsimler geçer, dağ kalır" },
      { time: 260, text: "Hayatındaki olaylar, eleştiriler, inişler ve çıkışlar da sadece hava durumudur. Sen dağsın; hava durumu geçicidir.", cue: "Olaylar geçici, sen dağsın" },
      { time: 380, text: "Bu sarsılmaz gücü günlük hayatına da taşı. Derin bir nefes al ve dağın sessizliğini hisset.", cue: "Sarsılmaz güç" }
    ]
  },
  {
    id: "med_detox",
    title: "Zihin Detoksu & Dijital Mola",
    subtitle: "Ekran yorgunluğunu, bildirim karmaşasını ve bilgi yükünü 5 dakikada temizle.",
    category: "stres",
    categoryName: "Zihin Detoksu",
    icon: "🌿",
    duration: 300,
    durationText: "5 Dk",
    ambientPreset: "yagmur",
    gradient: "from-teal-950 via-emerald-950 to-slate-950",
    accentColor: "#2dd4bf",
    steps: [
      { time: 0, text: "Gözlerini ekrandan ayır ve nazikçe kapat. Göz kapaklarının ardındaki yumuşak karanlığa sığın.", cue: "Gözlerini dinlendir" },
      { time: 45, text: "Bugün tükettiğin tüm mesajlar, haberler ve sesler yavaşça silinsin. Şu an yalnızca nefesin var.", cue: "Gürültüyü sustur" },
      { time: 110, text: "Alnını, şakaklarını ve göz çevreni bilinçli olarak gevşet. Zihninde ferah bir orman esintisi hayal et.", cue: "Zihinsel ferahlık" },
      { time: 190, text: "Her şeye anında yetişmek zorunda değilsin. Kendi hızında ve kendi merkezinde kalabilirsin.", cue: "Merkezinde kal" },
      { time: 255, text: "Tazelenmiş, berrak ve hafif bir zihinle derin bir nefes al. Gözlerini yavaşça arala.", cue: "Berrak başlangıç" }
    ]
  },
  {
    id: "med_gratitude",
    title: "Akşam Şükran & Kapanış",
    subtitle: "Günü minnettarlıkla kapat, kalbini tatmin ve huzurla doldur.",
    category: "uyku",
    categoryName: "Akşam Şükranı",
    icon: "✨",
    duration: 360,
    durationText: "6 Dk",
    ambientPreset: "kamp",
    gradient: "from-amber-950 via-indigo-950 to-slate-950",
    accentColor: "#fbbf24",
    steps: [
      { time: 0, text: "Günün bitişini kutla. Rahat bir pozisyona geç ve kalbinin sıcaklığını hisset.", cue: "Güne teşekkür et" },
      { time: 55, text: "Bugün seni hafifçe bile olsa gülümseten en küçük anı hatırla. O anın hissini içine çek.", cue: "Güzel bir anı hatırla" },
      { time: 130, text: "Bugün nefes aldığın, yürüdüğün ve deneyimlediğin her şey için bedenine içten bir teşekkür et.", cue: "Bedenine şükran" },
      { time: 215, text: "Eksik kalan ya da istediğin gibi gitmeyen ne varsa nazikçe affet ve serbest bırak.", cue: "Hafifleyerek bırak" },
      { time: 295, text: "İçinden fısılda: 'Bugün elimden geleni yaptım. Şimdi huzurla dinlenmeyi hak ediyorum.'", cue: "Huzurlu akşamlar" }
    ]
  },
  {
    id: "med_creativity",
    title: "Theta Dalga & Yaratıcı Akış",
    subtitle: "6Hz Theta binaural frekanslarıyla sezgisel berraklık ve yaratıcı ilham açılımı.",
    category: "odak",
    categoryName: "Yaratıcı Akış",
    icon: "🌌",
    duration: 480,
    durationText: "8 Dk",
    ambientPreset: "theta",
    gradient: "from-purple-950 via-indigo-950 to-slate-950",
    accentColor: "#a78bfa",
    steps: [
      { time: 0, text: "Kulaklıklarını tak ve gözlerini kapat. Zihninin geniş ve sınırsız bir gökyüzü olduğunu hisset.", cue: "Zihnini genişlet" },
      { time: 65, text: "Analitik düşünceleri ve eleştirel iç sesi bir kenara bırak. Merak duygusunu davet et.", cue: "Yargısız merak" },
      { time: 160, text: "Nefesin yavaşladıkça fikirler zorlamadan, suyun yüzeyine çıkan baloncuklar gibi kendiliğinden belirir.", cue: "İlham akışı" },
      { time: 280, text: "Çözüm bekleyen konuyu zorlamadan zihninin açık alanına bırak ve sadece izle.", cue: "Sezgisel alan" },
      { time: 390, text: "İçinde uyanan berraklığı ve sakin yaratıcılığı koruyarak yavaşça ana dön.", cue: "İlhamla hazırsın" }
    ]
  }
];

const BREATHWORK_TECHNIQUES = [
  {
    id: "breath_478",
    name: "4-7-8 Uyku & Rahatlama",
    subtitle: "Dr. Andrew Weil tarafından geliştirilen, sinir sistemini yatıştıran doğal sakinleştirici.",
    tag: "Parasempatik Aktivasyon",
    icon: "🌙",
    color: "#818cf8",
    phases: [
      { type: "inhale", action: "Nefes Al", duration: 4, desc: "Burnundan sakin ve derin bir nefes al" },
      { type: "hold", action: "Nefesini Tut", duration: 7, desc: "Ciğerlerindeki oksijeni sakince tut" },
      { type: "exhale", action: "Yavaşça Ver", duration: 8, desc: "Ağzından üflercesine yavaşça bırak" }
    ],
    totalCycleDuration: 19
  },
  {
    id: "breath_box",
    name: "Kutu Nefesi (Box 4-4-4-4)",
    subtitle: "Kritik anlarda paniği eriten, zihni keskinleştiren dengeli kare nefes protokolü.",
    tag: "Keskin Odak & Sükunet",
    icon: "📦",
    color: "#38bdf8",
    phases: [
      { type: "inhale", action: "Nefes Al", duration: 4, desc: "4 saniye boyunca burnundan dol" },
      { type: "hold", action: "Nefesini Tut", duration: 4, desc: "Dolu ciğerlerle 4 saniye bekle" },
      { type: "exhale", action: "Nefes Ver", duration: 4, desc: "4 saniyede sakince boşalt" },
      { type: "rest", action: "Boşlukta Kal", duration: 4, desc: "Boş ciğerlerle 4 saniye bekle" }
    ],
    totalCycleDuration: 16
  },
  {
    id: "breath_sigh",
    name: "Fizyolojik İç Çekiş (2-1-6)",
    subtitle: "Bilimsel olarak kalp hızını ve akut stresi en hızlı düşüren çift nefes alma tekniği.",
    tag: "Anında Stres Düşüşü",
    icon: "🌊",
    color: "#06b6d4",
    phases: [
      { type: "inhale", action: "Derin Al", duration: 2, desc: "Burnundan derin bir nefes çek" },
      { type: "hold", action: "Ek Nefes Al", duration: 1, desc: "Üzerine kısa bir ek nefesle doldur" },
      { type: "exhale", action: "Uzunca Ver", duration: 6, desc: "Ağzından rahatlayarak uzun uzun bırak" }
    ],
    totalCycleDuration: 9
  },
  {
    id: "breath_equal",
    name: "4-4 Denge Nefesi (Sama Vritti)",
    subtitle: "Antik Pranayama tekniği. Kalp ritmi ile nefes uyumunu senkronize ederek dinginlik sağlar.",
    tag: "Zihin & Beden Dengesi",
    icon: "⚖️",
    color: "#34d399",
    phases: [
      { type: "inhale", action: "Nefes Al", duration: 4, desc: "Eşit hızda derin nefes al" },
      { type: "exhale", action: "Nefes Ver", duration: 4, desc: "Eşit hızda nefesini ver" }
    ],
    totalCycleDuration: 8
  },
  {
    id: "breath_711",
    name: "7-11 Sakinleşme Nefesi",
    subtitle: "Vagus sinirini uyararak kalp atış hızını düşüren ve kaygıyı eriten derin veriş tekniği.",
    tag: "Anksiyete Giderici",
    icon: "🍃",
    color: "#2dd4bf",
    phases: [
      { type: "inhale", action: "Nefes Al", duration: 7, desc: "7 saniye boyunca derin al" },
      { type: "exhale", action: "Nefes Ver", duration: 11, desc: "11 saniye boyunca çok yavaş ver" }
    ],
    totalCycleDuration: 18
  },
  {
    id: "breath_energy",
    name: "Canlandırıcı Sabah Nefesi",
    subtitle: "Uykulu anlarda beyne bol oksijen pompalayan hızlı uyanış ve enerji tekniği.",
    tag: "Enerji & Canlılık",
    icon: "⚡",
    color: "#f59e0b",
    phases: [
      { type: "inhale", action: "Hızlı Al", duration: 2, desc: "Burnundan güçlü nefes çek" },
      { type: "exhale", action: "Güçlü Ver", duration: 2, desc: "Ağzından kuvvetle bırak" }
    ],
    totalCycleDuration: 4
  }
];

const ZEN_WISDOM = [
  {
    quote: "Kusur arayan göz, güzelliği göremez. Sen kalbini temiz tut, çiçekler zaten açar.",
    author: "Mevlana Celaleddin-i Rumi",
    theme: "Huzur & Şefkat"
  },
  {
    quote: "Akıp giden suya benzer hayat; ona karşı kürek çekmek yerine akışa güvenmeyi öğren.",
    author: "Lao Tzu",
    theme: "Akışta Kalmak"
  },
  {
    quote: "Ruhun huzuru, dışarıdaki olayların kontrolünde değil; senin onlara verdiğin anlamdadır.",
    author: "Marcus Aurelius",
    theme: "İçsel Egemenlik"
  },
  {
    quote: "Dün zekiydim, dünyayı değiştirmek istedim. Bugün bilgeyim, kendimi değiştiriyorum.",
    author: "Şems-i Tebrizi",
    theme: "Dönüşüm"
  },
  {
    quote: "İnsanları rahatsız eden olaylar değil, o olaylar hakkındaki peşin fikirleridir.",
    author: "Epiktetos",
    theme: "Zihin Özgürlüğü"
  },
  {
    quote: "Sessizlik en derin cevaptır; bazen zihnin susması, en büyük aydınlanmadır.",
    author: "Gautama Buddha",
    theme: "Farkındalık"
  },
  {
    quote: "Gönül Çalab’ın tahtı, Çalap gönüle baktı. İki cihan bedbahtı, kim gönül yıkar ise.",
    author: "Yunus Emre",
    theme: "Gönül Zenginliği"
  },
  {
    quote: "Nefes aldığında yaşadığını bil; nefes verdiğinde gülümse.",
    author: "Thich Nhat Hanh",
    theme: "Şimdiki An"
  },
  {
    quote: "Çoğu zaman gerçeklerden çok hayallerimiz yüzünden acı çekeriz.",
    author: "Seneca",
    theme: "Zihin Berraklığı"
  },
  {
    quote: "Acele etme; doğa hiç acele etmez ama her şeyi vaktinde tamamlar.",
    author: "Lao Tzu",
    theme: "Sabır & Denge"
  },
  {
    quote: "Işığın içeri girebilmesi için bazen yaraların açılması gerekir.",
    author: "Mevlana Celaleddin-i Rumi",
    theme: "Şifa"
  },
  {
    quote: "Her sabah yeniden doğarız. En önemli olan bugün ne yaptığımızdır.",
    author: "Gautama Buddha",
    theme: "Yenilenme"
  },
  {
    quote: "İçinde barış olmayan, dışarıda huzur bulamaz.",
    author: "Yunus Emre",
    theme: "İç Huzur"
  },
  {
    quote: "Mutluluğun kalitesi, düşüncelerinin kalitesine bağlıdır.",
    author: "Marcus Aurelius",
    theme: "Farkındalık"
  },
  {
    quote: "Yavaşlamak, hayattan geri kalmak değil; hayatı gerçekten yakalamaktır.",
    author: "Zen Özdeyişi",
    theme: "Dinginlik"
  }
];

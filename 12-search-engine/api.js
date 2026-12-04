/* طبقة البيانات الوحيدة. اترك API_BASE فارغاً لاستخدام بيانات المحاكاة المحلية.
   ضع عنوان خدمة REST في API_BASE لتفعيل REST adapter (مثال: https://api.example.test/v1). */
const API_BASE = "";

const DEMO_RECORDS = [
  {id:"r1",kind:"web",sourceType:"official",source:"المركز الإقليمي للطاقة المتجددة وكفاءة الطاقة",initials:"ط",date:"2025-09-18",dateLabel:"١٨ سبتمبر ٢٠٢٥",title:"الطاقة المتجددة في المنطقة العربية: مؤشرات واتجاهات 2025",description:"قراءة في نمو مشاريع الطاقة الشمسية وطاقة الرياح، والسياسات التي تعيد تشكيل مشهد الطاقة في المنطقة العربية. يتضمن التقرير بيانات مقارنة من ١٧ دولة.",url:"arec.example / reports / renewables-2025",tags:["طاقة متجددة","المنطقة العربية","تقرير"]},
  {id:"r2",kind:"research",sourceType:"academic",source:"مجلة أبحاث الطاقة المستدامة",initials:"أ",date:"2025-11-04",dateLabel:"٤ نوفمبر ٢٠٢٥",title:"تخزين الطاقة الشمسية في البيئات الحارة: مراجعة منهجية",description:"دراسة محكّمة تستعرض أداء بطاريات التخزين الحراري والكهروكيميائي في درجات الحرارة المرتفعة، وتناقش حلولاً ملائمة للمناخ الجاف.",url:"journal.example / article / solar-storage-hot-climates",tags:["دراسة محكّمة","تخزين الطاقة"]},
  {id:"r3",kind:"news",sourceType:"media",source:"اقتصاد الشرق",initials:"ش",date:"2025-12-12",dateLabel:"١٢ ديسمبر ٢٠٢٥",title:"استثمارات الطاقة النظيفة في الشرق الأوسط تسجل مستوى قياسياً",description:"تقرير يرصد التحولات في تمويل مشروعات الطاقة النظيفة، مع نظرة على أبرز الأسواق والمبادرات الجديدة خلال العام الجاري.",url:"economy.example / clean-energy / regional-investment",tags:["استثمار","أخبار","الشرق الأوسط"]},
  {id:"r4",kind:"web",sourceType:"official",source:"الوكالة الدولية للطاقة المتجددة",initials:"و",date:"2025-07-22",dateLabel:"٢٢ يوليو ٢٠٢٥",title:"آفاق التحول الطاقي في دول مجلس التعاون الخليجي",description:"لوحة بيانات وملخص تنفيذي حول القدرات المركبة، الأهداف الوطنية، وسيناريوهات خفض الانبعاثات في دول الخليج.",url:"irena.example / publications / gulf-outlook",tags:["بيانات","الخليج","سياسات"]},
  {id:"r5",kind:"video",sourceType:"academic",source:"منتدى الابتكار المناخي العربي",initials:"م",date:"2025-10-06",dateLabel:"٦ أكتوبر ٢٠٢٥",title:"كيف تعمل محطات الطاقة الشمسية المركزة؟ شرح مرئي",description:"عرض تعليمي مبسّط لتقنيات الطاقة الشمسية المركزة وتخزين الحرارة، مع أمثلة من مشروعات قائمة في المنطقة.",url:"climateforum.example / media / csp-explained",tags:["شرح مرئي","تقنيات"]},
  {id:"r6",kind:"research",sourceType:"academic",source:"جامعة الملك عبدالله للعلوم والتقنية",initials:"ك",date:"2024-12-03",dateLabel:"٣ ديسمبر ٢٠٢٤",title:"التنبؤ بإنتاج الألواح الشمسية باستخدام نماذج مناخية محلية",description:"بحث يستكشف أثر الغبار والرطوبة والحرارة على التنبؤ بالطاقة الشمسية، ويقارن بين النماذج المناخية الإقليمية.",url:"research.example / publications / solar-forecasting",tags:["بحث علمي","مناخ","تنبؤ"]},
  {id:"r7",kind:"news",sourceType:"media",source:"العربي الجديد",initials:"ع",date:"2026-02-17",dateLabel:"١٧ فبراير ٢٠٢٦",title:"مشروعات شمسية جديدة تعزز الربط الكهربائي بين الدول العربية",description:"متابعة لأحدث الاتفاقيات التي تستهدف توسيع الربط الكهربائي، وتبادل فائض الطاقة المتجددة عبر الحدود.",url:"alaraby.example / economy / regional-grid",tags:["شبكات كهرباء","تعاون إقليمي"]},
  {id:"r8",kind:"web",sourceType:"official",source:"برنامج الأمم المتحدة للبيئة",initials:"ب",date:"2026-01-09",dateLabel:"٩ يناير ٢٠٢٦",title:"دليل سياسات الطاقة المتجددة للمدن العربية",description:"دليل عملي للبلديات وصنّاع القرار حول دمج الطاقة النظيفة في التخطيط الحضري، وكفاءة المباني والنقل.",url:"unep.example / resources / cities-energy-guide",tags:["مدن","دليل سياسات"]},
  {id:"r9",kind:"video",sourceType:"media",source:"قناة العلوم العربية",initials:"ع",date:"2024-08-28",dateLabel:"٢٨ أغسطس ٢٠٢٤",title:"من الصحراء إلى الشبكة: رحلة الكهرباء الشمسية",description:"فيلم قصير يشرح مسار الكهرباء من الحقول الشمسية الواسعة إلى الشبكات، والتحديات التقنية لتخزين الطاقة.",url:"science.example / watch / solar-to-grid",tags:["فيلم قصير","طاقة"]},
  {id:"r10",kind:"research",sourceType:"academic",source:"المجلة العربية للبيئة والتنمية",initials:"ب",date:"2025-05-14",dateLabel:"١٤ مايو ٢٠٢٥",title:"الأثر الاقتصادي لتوطين صناعة الألواح الشمسية في المنطقة",description:"تحليل اقتصادي لسلاسل الإمداد وفرص التصنيع المحلي، مع تقديرات لفرص العمل والقيمة المضافة في أسواق المنطقة.",url:"ajed.example / papers / solar-manufacturing",tags:["اقتصاد","صناعة محلية"]},
  {id:"r11",kind:"news",sourceType:"media",source:"منصة الطاقة",initials:"ط",date:"2026-04-21",dateLabel:"٢١ أبريل ٢٠٢٦",title:"الطاقة الشمسية العائمة تفتح آفاقاً جديدة للمشروعات العربية",description:"استعراض لتجارب الطاقة الشمسية فوق المسطحات المائية وإمكانات تطبيقها على خزانات المياه والسدود.",url:"attaqa.example / renewable / floating-solar",tags:["تقنية جديدة","مياه"]},
  {id:"r12",kind:"web",sourceType:"official",source:"هيئة تنظيم الكهرباء والطاقة",initials:"هـ",date:"2024-10-11",dateLabel:"١١ أكتوبر ٢٠٢٤",title:"معايير ربط أنظمة الطاقة الشمسية المنزلية بالشبكة",description:"مرجع مبسّط يشرح متطلبات السلامة والعدادات ثنائية الاتجاه وإجراءات اعتماد الأنظمة الشمسية المنزلية.",url:"regulator.example / consumer / rooftop-solar",tags:["طاقة منزلية","معايير"]}
];
const DEMO_TRENDS = ["الذكاء الاصطناعي في التعليم","المياه في الشرق الأوسط","اقتصاد الفضاء العربي"];
const KINDS = ["web","news","research","video"];
const TYPE_LABELS = {web:"الويب",news:"خبر",research:"دراسة",video:"مرئي"};

const MockAdapter = {
  async search(params = {}) {
    await new Promise(resolve => setTimeout(resolve, 180));
    const query = (params.query || "").trim().toLocaleLowerCase("ar");
    const keywords = query.split(/\s+/).filter(word => word.length > 1);
    let items = DEMO_RECORDS.filter(item => {
      const haystack = [item.title,item.description,item.source,...item.tags].join(" ").toLocaleLowerCase("ar");
      const queryMatches = !keywords.length || keywords.some(word => haystack.includes(word));
      const kindMatches = !params.kind || params.kind === "all" || item.kind === params.kind;
      const sourceMatches = !params.sources?.length || params.sources.includes(item.sourceType);
      const limitDays = {week:7,month:31,year:365}[params.period];
      const ageDays = (Date.now() - new Date(item.date + "T00:00:00").getTime()) / 86400000;
      const dateMatches = !limitDays || ageDays <= limitDays;
      return queryMatches && kindMatches && sourceMatches && dateMatches;
    });
    if (params.sort === "newest") items = items.slice().sort((a,b) => b.date.localeCompare(a.date));
    return {items,total:items.length,facets:Object.fromEntries([["all",DEMO_RECORDS.length],...KINDS.map(kind=>[kind,DEMO_RECORDS.filter(item=>item.kind===kind).length])]),query:params.query || ""};
  },
  async getTrending() { return DEMO_TRENDS.slice(); },
  async getSources() { return [...new Set(DEMO_RECORDS.map(item=>item.source))]; }
};

const RestAdapter = {
  async request(path, options = {}) {
    const response = await fetch(`${API_BASE.replace(/\/$/,"")}${path}`, {headers:{"Content-Type":"application/json",...(options.headers||{})},...options});
    if (!response.ok) throw new Error(`تعذر إكمال الطلب (${response.status})`);
    return response.json();
  },
  async search(params = {}) {
    const url = new URL(`${API_BASE.replace(/\/$/,"")}/search`, location.href);
    Object.entries(params).forEach(([key,value]) => { if (Array.isArray(value)) value.forEach(v=>url.searchParams.append(key,v)); else if(value!==undefined && value!=="") url.searchParams.set(key,value); });
    const response = await fetch(url.toString(),{headers:{Accept:"application/json"}});
    if(!response.ok) throw new Error(`تعذر إكمال البحث (${response.status})`);
    return response.json();
  },
  async getTrending() { const data=await this.request("/trending"); return data.items; },
  async getSources() { const data=await this.request("/sources"); return data.items; }
};

// واجهة ثابتة للمكوّنات: api.search(params)، api.getTrending()، api.getSources().
const api = API_BASE ? RestAdapter : MockAdapter;

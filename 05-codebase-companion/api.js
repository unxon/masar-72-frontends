/* Data boundary for مِسبار. Demo mode is local-only by default.
 * To opt into REST, set API_BASE to an absolute service URL. No secrets belong here.
 */
(function (global) {
  'use strict';
  const API_BASE = ''; // Example: 'https://api.example.test/v1' (same-origin/CORS policy applies)
  const files = [
    {id:'f1',path:'src/services/session.service.ts',module:'auth-service',kind:'ts',kindLabel:'TS',changed:'منذ 18 دقيقة',activity:94,functions:['createSession','refreshSession','revokeSession'],description:'منسّق جلسات المستخدم وتحديث رموز الوصول. بيانات العرض لا تقرأ الملف الحقيقي.'},
    {id:'f2',path:'src/pages/projects/ProjectOverview.tsx',module:'web-app',kind:'tsx',kindLabel:'TSX',changed:'منذ ساعة',activity:86,functions:['ProjectOverview','loadProjectSummary'],description:'واجهة ملخص المشروع، تعرض الحالة والمقاييس التجريبية.'},
    {id:'f3',path:'src/api/client.ts',module:'core-api',kind:'ts',kindLabel:'TS',changed:'أمس، 16:42',activity:72,functions:['request','withRetry','parseResponse'],description:'طبقة عميل API داخلية افتراضية مع محاكاة إعادة المحاولة.'},
    {id:'f4',path:'src/components/ProjectCard.tsx',module:'ui-kit',kind:'tsx',kindLabel:'TSX',changed:'أمس، 14:10',activity:61,functions:['ProjectCard','formatProjectStatus'],description:'بطاقة عرض للمشروع؛ معاينة تعريفية وليست مستوردة من مستودع.'},
    {id:'f5',path:'src/services/session.service.test.ts',module:'auth-service',kind:'test',kindLabel:'TEST',changed:'قبل يومين',activity:48,functions:['refreshesExpiredSession','rejectsInvalidToken'],description:'أمثلة أسماء اختبارات لإظهار علاقة الاختبار بالخدمة في وضع العرض.'},
    {id:'f6',path:'src/data/repository.ts',module:'data-layer',kind:'ts',kindLabel:'TS',changed:'قبل 3 أيام',activity:38,functions:['findById','save','listRecent'],description:'وحدة وصول بيانات افتراضية للعرض.'},
    {id:'f7',path:'src/utils/date-format.ts',module:'shared-utils',kind:'ts',kindLabel:'TS',changed:'قبل 4 أيام',activity:24,functions:['formatRelativeDate'],description:'مثال لمساعد تنسيق تاريخ مشترك.'},
    {id:'f8',path:'src/components/ProjectOverview.test.tsx',module:'web-app',kind:'test',kindLabel:'TEST',changed:'قبل 5 أيام',activity:17,functions:['rendersHealthSummary'],description:'مثال اختبار واجهة لمؤشرات الصحة.'}
  ];
  const issues = [
    {id:'i1',severity:'high',title:'مسار تحديث الجلسة يفتقر لاختبار انتهاء الصلاحية',file:'src/services/session.service.ts',line:42,module:'auth-service',detail:'سيناريو تجريبي: قد لا يغطي اختبار الوحدة حالة انتهاء رمز الوصول قبل التجديد. راجع السياسة والاختبارات الفعلية قبل اتخاذ أي إجراء.'},
    {id:'i2',severity:'high',title:'اعتماد دائري محتمل بين وحدتي الواجهة والخدمات',file:'src/pages/projects/ProjectOverview.tsx',line:18,module:'web-app ↔ core-api',detail:'ملاحظة محاكاة ناتجة عن بيانات الرسم فقط. افحص مخطط الاستيراد الحقيقي قبل اعتبارها مشكلة.'},
    {id:'i3',severity:'high',title:'نقطة API محورية دون مثال فشل شبكي',file:'src/api/client.ts',line:76,module:'core-api',detail:'اقتراح توضيحي: إضافة حالات اختبار لفشل الاتصال وانتهاء المهلة عند توفر المشروع الحقيقي.'},
    {id:'i4',severity:'medium',title:'تكرار تنسيق حالة المشروع في أكثر من مكوّن',file:'src/components/ProjectCard.tsx',line:31,module:'ui-kit',detail:'قد يستفيد المثال من دالة تنسيق مشتركة. الاسم والموقع تمثيليان.'},
    {id:'i5',severity:'medium',title:'طبقة البيانات تتجاوز حدًّا مقترحًا لطول الدالة',file:'src/data/repository.ts',line:108,module:'data-layer',detail:'مؤشر إرشادي تجريبي لشرح نوع الملاحظة؛ لا قياس حقيقي لعدد الأسطر.'},
    {id:'i6',severity:'medium',title:'اختبارات الواجهة لا تعرض حالة قائمة فارغة',file:'src/components/ProjectOverview.test.tsx',line:24,module:'web-app',detail:'فكرة حالة اختبار إضافية ضمن بيانات العرض، وليست نتيجة تحليل فعلي.'}
  ];
  const overview = {project:{name:'منصة رِواق',repository:'riwaq-platform',branch:'main',lastSync:'قبل 12 دقيقة'},stats:{files:128,totalFiles:142,functions:846,dependencies:1204,packages:22,issues:6,critical:3},health:{score:82,tests:76,coupling:84,technicalDebt:27},lastUpdated:'2026-12-03T16:00:00Z'};
  const dependencies = {nodes:[{id:'web-app',type:'ui',files:18},{id:'auth-service',type:'core',files:8},{id:'core-api',type:'core',files:24},{id:'ui-kit',type:'ui',files:12},{id:'data-layer',type:'core',files:16},{id:'shared-utils',type:'shared',files:9}],edges:[['web-app','core-api'],['web-app','ui-kit'],['auth-service','core-api'],['core-api','data-layer'],['core-api','shared-utils'],['auth-service','shared-utils'],['web-app','auth-service']]};
  const wait = (value) => new Promise(resolve => setTimeout(() => resolve(JSON.parse(JSON.stringify(value))), 90));
  const mock = {
    mode:'mock',
    async getOverview(){return wait(overview);},
    async listFiles(options={}){let result=files.slice();if(options.kind&&options.kind!=='all')result=result.filter(file=>file.kind===options.kind);if(options.query){const q=options.query.toLowerCase();result=result.filter(file=>(file.path+' '+file.module).toLowerCase().includes(q));}if(options.sort==='name')result.sort((a,b)=>a.path.localeCompare(b.path));else result.sort((a,b)=>b.activity-a.activity);return wait({items:result,total:result.length});},
    async getFile(id){const file=files.find(item=>item.id===id);if(!file)throw new Error('الملف غير موجود في البيانات التجريبية.');return wait(file);},
    async listIssues(options={}){const result=issues.filter(item=>!options.severity||options.severity==='all'||item.severity===options.severity);return wait({items:result,total:result.length});},
    async getDependencies(){return wait(dependencies);},
    async runAnalysis(){return wait({status:'simulated',message:'اكتملت محاكاة التحليل المحلي. لم تتم قراءة أي مستودع أو إرسال طلب.'});}
  };
  function createRestAdapter(base){
    const root=base.replace(/\/$/,'');
    async function request(path,options={}){const response=await fetch(root+path,{...options,headers:{Accept:'application/json','Content-Type':'application/json',...(options.headers||{})}});if(!response.ok){let message='تعذّر إكمال الطلب.';try{const body=await response.json();message=body.message||message;}catch(_){}throw new Error(message+' ('+response.status+')');}if(response.status===204)return null;return response.json();}
    return {mode:'rest',getOverview:()=>request('/overview'),listFiles:(params={})=>{const query=new URLSearchParams();Object.entries(params).forEach(([key,value])=>{if(value!=null&&value!=='')query.set(key,String(value));});return request('/files'+(query.size?'?'+query.toString():''));},getFile:(id)=>request('/files/'+encodeURIComponent(id)),listIssues:(params={})=>{const query=new URLSearchParams(params);return request('/issues'+(query.size?'?'+query.toString():''));},getDependencies:()=>request('/dependencies'),runAnalysis:()=>request('/analysis',{method:'POST',body:JSON.stringify({mode:'preview'})})};
  }
  global.CodebaseAPI={API_BASE,adapter:API_BASE?createRestAdapter(API_BASE):mock,filesMock:files.map(file=>({...file})),issuesMock:issues.map(issue=>({...issue}))};
})(window);

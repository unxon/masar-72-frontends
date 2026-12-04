/* واجهة بيانات سجل المشكلات. اترك API_BASE فارغًا لتشغيل المحاكي المحلي.
   لتفعيل REST: غيّر الثابت أدناه إلى عنوان API موثوق عبر HTTPS. لا تضع أسرارًا هنا. */
const API_BASE = "";

(() => {
  'use strict';
  const STORAGE_KEY = 'masar.issue-log.demo.v1';
  const seed = [
    {id:'IS-024',title:'تأخر ظهور حالة الطلب بعد إتمام الدفع',status:'in_progress',priority:'high',owner:'سارة العتيبي',context:'بعد تأكيد الدفع في بيئة الاختبار، تبقى صفحة الطلب على «بانتظار الدفع» لمدة تتراوح بين 3 و5 دقائق قبل أن تتحدث الحالة. لوحظ ذلك في الطلبات التي تستخدم مزود الدفع التجريبي؛ ولا يؤثر على تسجيل العملية نفسها.',notes:'يُرجّح أن تحديث الحالة يعتمد على مزامنة دورية. رُصدت المشكلة في 3 طلبات اختبار صباح اليوم. جارٍ التحقق من توقيت تحديث الواجهة مقابل سجل الطلب.',createdAt:'2026-11-29T09:10:00.000Z',updatedAt:'2026-12-03T08:20:00.000Z'},
    {id:'IS-023',title:'تكرار إشعار المهمة عند إعادة فتح لوحة الفريق',status:'open',priority:'medium',owner:'فريق العمليات',context:'عند العودة إلى لوحة الفريق بعد انقطاع الجلسة، يظهر إشعار المهمة نفسها مرتين في قائمة التنبيهات. تم رصد الحالة في حسابين تجريبيين بعد إعادة تحميل الصفحة.',notes:'لم يُحسم بعد ما إذا كان التكرار من قائمة الإشعارات أو من إعادة المحاولة. يلزم مقارنة معرّف المهمة قبل وبعد إعادة فتح اللوحة.',createdAt:'2026-11-28T13:45:00.000Z',updatedAt:'2026-12-02T15:05:00.000Z'},
    {id:'IS-021',title:'حقل الملاحظات لا يحتفظ بالنص عند التنقل للخلف',status:'resolved',priority:'low',owner:'ليث منصور',context:'في نموذج إضافة ملاحظة، يؤدي الرجوع إلى الخطوة السابقة ثم التقدم مجددًا إلى فقدان النص المكتوب في حقل التفاصيل.',notes:'الحل التجريبي: حفظ قيمة الحقل في حالة النموذج عند تغيير الخطوة، وإعادة تعبئتها عند الرجوع. تم التحقق يدويًا على نموذجين.',createdAt:'2026-11-24T11:00:00.000Z',updatedAt:'2026-12-01T10:30:00.000Z'},
    {id:'IS-019',title:'اختلاف محاذاة التاريخ في تقرير المتابعة',status:'resolved',priority:'low',owner:'مها الدوسري',context:'يظهر التاريخ بمحاذاة مختلفة عن بقية الأعمدة في نسخة الطباعة لتقرير المتابعة، ما يصعّب قراءة الجدول عند التصدير.',notes:'تم توحيد اتجاه عرض التاريخ وحاوية العمود في نمط الطباعة. تأكد الفريق من النتيجة على عينة التقرير الأسبوعي.',createdAt:'2026-11-20T08:30:00.000Z',updatedAt:'2026-11-30T12:15:00.000Z'},
    {id:'IS-017',title:'تعذّر حفظ وصف طويل في بطاقة المشروع',status:'in_progress',priority:'high',owner:'عمر الحربي',context:'عند حفظ وصف يتجاوز نحو 500 حرف، تظهر رسالة خطأ عامة ولا يتضح إن كان السبب حدّ طول الحقل أو مشكلة تحقق. يحدث ذلك في بطاقة المشروع التجريبية فقط.',notes:'نحتاج إلى توضيح الحد المسموح وإظهار رسالة تحقق قرب الحقل. لم يُعتمد بعد حد نهائي للنص.',createdAt:'2026-11-18T14:20:00.000Z',updatedAt:'2026-11-29T16:40:00.000Z'},
    {id:'IS-014',title:'تسمية حالة «معلّق» غير متسقة بين الصفحات',status:'open',priority:'medium',owner:'فريق المنتج',context:'تستخدم صفحة التفاصيل «معلّق» بينما تستخدم قائمة المتابعة «بانتظار إجراء». قد يفهم المستخدم أن الحالتين مختلفتان رغم أنهما تصفان الحالة نفسها.',notes:'مقترح أولي: توحيد التسمية بعد مراجعة حالات الاستخدام مع فريق الدعم.',createdAt:'2026-11-15T10:10:00.000Z',updatedAt:'2026-11-27T09:00:00.000Z'}
  ];
  const clone = value => JSON.parse(JSON.stringify(value));
  const wait = () => new Promise(resolve => setTimeout(resolve, 90));
  const mock = {
    async listIssues(params = {}) {
      await wait();
      const data = this.read();
      let result = data;
      if (params.status && params.status !== 'all') result = result.filter(x => x.status === params.status);
      if (params.q) {
        const q = params.q.trim().toLocaleLowerCase('ar');
        result = result.filter(x => [x.id,x.title,x.owner,x.context,x.notes].join(' ').toLocaleLowerCase('ar').includes(q));
      }
      if (params.sort === 'priority') { const order={high:0,medium:1,low:2}; result.sort((a,b)=>order[a.priority]-order[b.priority]); }
      else if (params.sort === 'created') result.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
      else result.sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt));
      return clone(result);
    },
    async getIssue(id) { await wait(); const item=this.read().find(x=>x.id===id); if(!item) throw new Error('لم تعد المشكلة موجودة في السجل.'); return clone(item); },
    async createIssue(input) {
      await wait(); const data=this.read(); const now=new Date().toISOString();
      const item={id:this.nextId(data),title:input.title.trim(),status:input.status||'open',priority:input.priority||'medium',owner:(input.owner||'').trim()||'غير محدد',context:input.context.trim(),notes:(input.notes||'').trim(),createdAt:now,updatedAt:now};
      data.unshift(item); this.write(data); return clone(item);
    },
    async updateIssue(id,input) {
      await wait(); const data=this.read(); const index=data.findIndex(x=>x.id===id); if(index<0) throw new Error('لم تعد المشكلة موجودة في السجل.');
      data[index]={...data[index],...input,title:input.title.trim(),owner:(input.owner||'').trim()||'غير محدد',context:input.context.trim(),notes:(input.notes||'').trim(),updatedAt:new Date().toISOString()};
      this.write(data); return clone(data[index]);
    },
    async deleteIssue(id) { await wait(); const data=this.read(); const next=data.filter(x=>x.id!==id); if(next.length===data.length) throw new Error('لم تعد المشكلة موجودة في السجل.'); this.write(next); return {ok:true}; },
    read() { try { const raw=localStorage.getItem(STORAGE_KEY); if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))return parsed;} } catch (_) {} this.write(seed); return clone(seed); },
    write(data) { try { localStorage.setItem(STORAGE_KEY,JSON.stringify(data)); } catch (_) { throw new Error('تعذّر حفظ البيانات محليًا في هذا المتصفح.'); } },
    nextId(data) { const nums=data.map(x=>Number((x.id.match(/\d+/)||[])[0])).filter(Number.isFinite); return 'IS-'+String(Math.max(0,...nums)+1).padStart(3,'0'); }
  };
  const rest = {
    async request(path,options={}) {
      const response=await fetch(API_BASE.replace(/\/$/,'')+path,{...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});
      if(!response.ok){let message='تعذّر تنفيذ الطلب ('+response.status+').';try{const body=await response.json();message=body.message||message;}catch(_){}throw new Error(message);}
      if(response.status===204)return null;
      return response.json();
    },
    listIssues(params={}) { const query=new URLSearchParams(); if(params.status&&params.status!=='all')query.set('status',params.status); if(params.q)query.set('q',params.q);if(params.sort)query.set('sort',params.sort);return this.request('/issues'+(query.size?'?'+query:'')); },
    getIssue(id) { return this.request('/issues/'+encodeURIComponent(id)); },
    createIssue(input) { return this.request('/issues',{method:'POST',body:JSON.stringify(input)}); },
    updateIssue(id,input) { return this.request('/issues/'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify(input)}); },
    deleteIssue(id) { return this.request('/issues/'+encodeURIComponent(id),{method:'DELETE'}); }
  };
  window.IssueAPI = Object.freeze({mode:API_BASE?'rest':'mock',listIssues:(...a)=>(API_BASE?rest:mock).listIssues(...a),getIssue:(...a)=>(API_BASE?rest:mock).getIssue(...a),createIssue:(...a)=>(API_BASE?rest:mock).createIssue(...a),updateIssue:(...a)=>(API_BASE?rest:mock).updateIssue(...a),deleteIssue:(...a)=>(API_BASE?rest:mock).deleteIssue(...a)});
})();

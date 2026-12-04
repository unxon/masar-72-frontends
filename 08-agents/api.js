/* All data access is isolated here. Demo mode is local-only and is active while API_BASE is empty. */
const API_BASE = ""; // Optional: set to a service origin (e.g. "https://api.example.test/v1") to enable REST.

(function (global) {
  "use strict";
  const seedAgents = [
    {id:"agt-01",name:"راصد المعرفة",role:"مساعد معرفة",initial:"ر",tone:"mint",status:"active",task:"تلخيص تحديثات قاعدة المعرفة",lastRun:"منذ ٤ دقائق",runs:18,description:"يرتب الملاحظات الداخلية ويقترح ملخصات قابلة للمراجعة. في العرض التجريبي لا يقرأ أي مستندات فعلية."},
    {id:"agt-02",name:"محلل نبض المنتج",role:"تحليل البيانات",initial:"ن",tone:"lilac",status:"review",task:"مراجعة ملخص مؤشرات الأسبوع",lastRun:"منذ ١٢ دقيقة",runs:12,description:"يعرض قراءة افتراضية لمؤشرات المنتج ويضع الاستنتاجات للمراجعة البشرية."},
    {id:"agt-03",name:"مراجع المحتوى",role:"مراجعة المحتوى",initial:"م",tone:"peach",status:"active",task:"فحص مسودة دليل الإعداد",lastRun:"منذ ٢٨ دقيقة",runs:31,description:"يمثل فاحصاً تجريبياً للوضوح والنبرة. لا يرسل المحتوى ولا يحرره خارج هذه الواجهة."},
    {id:"agt-04",name:"منسق العمليات",role:"تنسيق العمليات",initial:"ع",tone:"blue",status:"paused",task:"لا توجد مهمة قيد التنفيذ",lastRun:"أمس، ٤:٣٢ م",runs:7,description:"ينظم بنود العمل المحاكية؛ متوقف حالياً ولن ينفذ أي إجراء حقيقي."}
  ];
  const seedRuns = [
    {id:"run-1048",agentId:"agt-01",task:"تلخيص تحديثات قاعدة المعرفة",result:"success",time:"منذ ٤ دقائق"},
    {id:"run-1047",agentId:"agt-02",task:"مراجعة ملخص مؤشرات الأسبوع",result:"review",time:"منذ ١٢ دقيقة"},
    {id:"run-1046",agentId:"agt-03",task:"فحص مسودة دليل الإعداد",result:"success",time:"منذ ٢٨ دقيقة"},
    {id:"run-1045",agentId:"agt-01",task:"تصنيف ملاحظات جلسة الفريق",result:"success",time:"منذ ساعة"}
  ];
  let agents = seedAgents.map(item => ({...item}));
  let runs = seedRuns.map(item => ({...item}));
  const wait = (ms=120) => new Promise(resolve => setTimeout(resolve, ms));
  const clone = value => JSON.parse(JSON.stringify(value));
  const mock = {
    mode:"mock",
    async listAgents(){await wait();return clone(agents);},
    async listRuns(){await wait();return clone(runs);},
    async createAgent(input){await wait();const agent={id:`agt-${String(Date.now()).slice(-5)}`,name:input.name.trim(),role:input.role,initial:Array.from(input.name.trim())[0]||"و",tone:["sky","yellow","mint","lilac"][agents.length%4],status:"paused",task:"لم تُسند مهمة بعد",lastRun:"لم يبدأ بعد",runs:0,description:"وكيل تجريبي جديد. لا يتصل بنموذج أو خدمة خارجية."};agents.unshift(agent);return clone(agent);},
    async setAgentStatus(id,status){await wait();const agent=agents.find(item=>item.id===id);if(!agent)throw new Error("الوكيل غير موجود.");agent.status=status;return clone(agent);},
    async simulateRun(id){await wait();const agent=agents.find(item=>item.id===id);if(!agent)throw new Error("الوكيل غير موجود.");const run={id:`run-${Date.now()}`,agentId:id,task:agent.task==="لا توجد مهمة قيد التنفيذ"||agent.task==="لم تُسند مهمة بعد"?`تشغيل تجريبي لـ ${agent.name}`:agent.task,result:"success",time:"الآن"};agent.runs+=1;agent.lastRun="الآن";if(agent.status==="paused")agent.status="active";runs.unshift(run);return clone(run);}
  };
  async function request(path, options={}){
    const response=await fetch(`${API_BASE.replace(/\/$/,"")}${path}`,{...options,headers:{"Content-Type":"application/json",...(options.headers||{})}});
    if(!response.ok){let message=`تعذر إتمام الطلب (${response.status}).`;try{const body=await response.json();message=body.message||body.error||message;}catch(_){}throw new Error(message);}
    if(response.status===204)return null;
    return response.json();
  }
  const rest={
    mode:"rest",
    listAgents:()=>request("/agents"),
    listRuns:()=>request("/runs?limit=8"),
    createAgent:input=>request("/agents",{method:"POST",body:JSON.stringify(input)}),
    setAgentStatus:(id,status)=>request(`/agents/${encodeURIComponent(id)}`,{method:"PATCH",body:JSON.stringify({status})}),
    simulateRun:id=>request(`/agents/${encodeURIComponent(id)}/runs`,{method:"POST",body:JSON.stringify({mode:"demo"})})
  };
  global.AgentsAPI=API_BASE.trim()?rest:mock;
})(window);

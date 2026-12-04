/* Mock-first data adapter. Set API_BASE to your own backend URL to enable REST. */
(() => {
  const P = window.PRODUCT;
  const API_BASE = ''; // e.g. '/api/v1'
  const key = `demo:${P.slug}`;
  const clone = value => JSON.parse(JSON.stringify(value));
  const initial = {items: P.entities.map((title,i)=>({id:`${P.slug}-${i+1}`,title,status:['قيد المراجعة','جاهز','يحتاج انتباه','مجدول'][i%4],meta:P.labels[i%P.labels.length],value:[18,42,7,31,24,11][i%6],done:i===1})), notes:[]};
  const local = {
    async overview(){let data;try{data=JSON.parse(localStorage.getItem(key))||clone(initial)}catch(_){data=clone(initial)}return {product:P,items:data.items,notes:data.notes,metrics:P.metrics.map((label,i)=>({label,value:[data.items.length,Math.max(3,data.items.length*4),data.notes.length+2][i%3]})),demo:true}},
    async create(title){let d=await this.overview();const item={id:`${P.slug}-${Date.now()}`,title,status:'جديد',meta:'أضيف محليًا',value:0,done:false};d.items.unshift(item);localStorage.setItem(key,JSON.stringify({items:d.items,notes:d.notes}));return item},
    async action(id, action){let d=await this.overview();const item=d.items.find(x=>x.id===id);if(item){item.done=!item.done;item.status=item.done?'مكتمل':'قيد المراجعة'}d.notes.unshift({text:action||'تم تحديث العنصر',at:new Date().toLocaleTimeString('ar',{hour:'2-digit',minute:'2-digit'})});localStorage.setItem(key,JSON.stringify({items:d.items,notes:d.notes}));return item},
    async search(query){let d=await this.overview();return d.items.filter(x=>`${x.title} ${x.meta}`.toLocaleLowerCase('ar').includes(query.toLocaleLowerCase('ar')))}
  };
  const rest = {async request(path,options={}){const r=await fetch(`${API_BASE}${path}`,{...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});if(!r.ok)throw new Error(`تعذر إكمال الطلب (${r.status})`);return r.status===204?null:r.json()},overview(){return this.request(`/products/${encodeURIComponent(P.slug)}/overview`)},create(title){return this.request(`/products/${encodeURIComponent(P.slug)}/items`,{method:'POST',body:JSON.stringify({title})})},action(id,action){return this.request(`/products/${encodeURIComponent(P.slug)}/items/${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify({action})})},search(query){return this.request(`/products/${encodeURIComponent(P.slug)}/items?q=${encodeURIComponent(query)}`)}};
  window.ProductAPI=Object.freeze({mode:API_BASE?'rest':'mock',overview:(...a)=>(API_BASE?rest:local).overview(...a),create:(...a)=>(API_BASE?rest:local).create(...a),action:(...a)=>(API_BASE?rest:local).action(...a),search:(...a)=>(API_BASE?rest:local).search(...a)});
})();

(() => {
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  const state = {query:"",kind:"all",period:"any",sources:[],sort:"relevance",shown:5,items:[],busy:false};
  const els = {form:$("#searchForm"),input:$("#searchInput"),list:$("#resultsList"),meta:$("#resultsMeta"),heading:$("#resultsHeading"),empty:$("#emptyState"),load:$("#loadMore"),active:$("#activeFilters"),sort:$("#sortSelect"),toast:$("#toast"),stat:$("#visibleStat")};
  const labels={all:"الكل",web:"الويب",news:"الأخبار",research:"الدراسات",video:"المرئيات"};
  const sourceLabels={official:"جهات رسمية",academic:"أكاديمي",media:"إعلام"};
  const kindLabels={web:"صفحة ويب",news:"خبر",research:"دراسة",video:"مرئي"};
  let toastTimer;

  function safe(value){return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));}
  function escapeRegExp(text){return text.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");}
  function highlight(text,query){const terms=query.trim().split(/\s+/).filter(word=>word.length>2).slice(0,4);let result=safe(text);terms.forEach(word=>{result=result.replace(new RegExp(`(${escapeRegExp(safe(word))})`,"giu"),"<mark>$1</mark>");});return result;}
  function getParams(){return {query:state.query,kind:state.kind,period:state.period,sources:state.sources.slice(),sort:state.sort};}
  function showToast(message){els.toast.textContent=message;els.toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>els.toast.classList.remove("show"),2400);}
  function card(item,index){const saved=localStorage.getItem(`mirqab-save-${item.id}`)==="1";return `<article class="result-card" style="animation-delay:${Math.min(index*45,220)}ms"><div class="result-meta"><span class="source-avatar" aria-hidden="true">${safe(item.initials||item.source?.charAt(0)||"م")}</span><span class="source-name">${safe(item.source)}</span><span class="meta-dot"></span><time datetime="${safe(item.date)}">${safe(item.dateLabel||item.date)}</time><span class="kind-badge ${safe(item.sourceType)}">${safe(kindLabels[item.kind]||"محتوى")}</span></div><a class="result-title" href="#" data-result-title>${safe(item.title)}</a><p class="result-description">${highlight(item.description,state.query)}</p><div class="result-bottom"><span class="source-url" title="${safe(item.url)}">${safe(item.url)}</span><div class="result-tags">${(item.tags||[]).slice(0,2).map(tag=>`<span class="result-tag">${safe(tag)}</span>`).join("")}</div><button class="save-button ${saved?"saved":""}" type="button" data-save="${safe(item.id)}" aria-label="${saved?"إزالة من المحفوظات":"حفظ النتيجة"}" aria-pressed="${saved}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3.5h10v13l-5-3.2-5 3.2z"/></svg></button></div></article>`;}
  function updateCounts(facets={}){["all","web","news","research","video"].forEach(kind=>{const node=$(`#count-${kind}`);if(node)node.textContent=String(facets[kind]??"—");});}
  function renderActive(){const chips=[];if(state.query)chips.push(["query",`بحث: ${state.query}`]);if(state.period!=="any")chips.push(["period",{week:"الأسبوع الماضي",month:"الشهر الماضي",year:"السنة الماضية"}[state.period]]);state.sources.forEach(source=>chips.push([`source:${source}`,sourceLabels[source]]));els.active.innerHTML=chips.map(([key,text])=>`<button class="filter-chip" type="button" data-remove="${safe(key)}">${safe(text)} ×</button>`).join("");}
  async function runSearch({resetShown=true}={}){
    if(state.busy)return;
    state.busy=true;if(resetShown)state.shown=5;
    els.list.setAttribute("aria-busy","true");els.empty.hidden=true;els.load.hidden=true;
    els.list.innerHTML='<div class="results-loading"><span class="loading-dots">جارٍ ترتيب النتائج</span></div>';
    try{
      const data=await api.search(getParams());
      state.items=Array.isArray(data.items)?data.items:[];updateCounts(data.facets||{});renderActive();
      const count=state.items.length;
      els.heading.textContent=state.query?`نتائج البحث عن «${state.query}»`:state.kind==="all"?"نتائج مقترحة":`نتائج ${labels[state.kind]}`;
      els.meta.textContent=count?`عُثر على ${count} ${count===1?"نتيجة":"نتائج"} في بيانات التجربة`:"لا توجد نتائج لهذه المجموعة";
      els.list.innerHTML=state.items.slice(0,state.shown).map(card).join("");
      els.empty.hidden=count!==0;els.load.hidden=count<=state.shown;
      els.stat.textContent=String(count);
    }catch(error){
      els.list.innerHTML=`<div class="empty-state"><span class="empty-mark">!</span><h3>تعذّر تحميل النتائج</h3><p>${safe(error.message||"تحقق من إعداد الخدمة ثم حاول مجدداً.")}</p><button type="button" id="retrySearch">حاول مجدداً</button></div>`;
      $("#retrySearch",els.list)?.addEventListener("click",()=>runSearch());els.meta.textContent="حدث خطأ أثناء البحث";els.stat.textContent="—";
    }finally{state.busy=false;els.list.setAttribute("aria-busy","false");}
  }
  function chooseQuery(query){state.query=query.trim();els.input.value=state.query;state.kind="all";$$('.type-tab').forEach(tab=>{const active=tab.dataset.kind==="all";tab.classList.toggle("active",active);tab.setAttribute("aria-selected",String(active));});runSearch();$("#results").scrollIntoView({behavior:"smooth",block:"start"});}

  els.form.addEventListener("submit",event=>{event.preventDefault();chooseQuery(els.input.value);});
  $$(".quick-searches button").forEach(button=>button.addEventListener("click",()=>chooseQuery(button.dataset.query)));
  $$(".type-tab").forEach((tab,index)=>{tab.addEventListener("click",()=>{state.kind=tab.dataset.kind;$$('.type-tab').forEach(item=>{const active=item===tab;item.classList.toggle("active",active);item.setAttribute("aria-selected",String(active));});runSearch();});tab.addEventListener("keydown",event=>{if(event.key==="ArrowLeft"||event.key==="ArrowRight"){event.preventDefault();const delta=event.key==="ArrowLeft"?1:-1;const next=(index+delta+$$(".type-tab").length)%$$(".type-tab").length;$$(".type-tab")[next].focus();}});});
  $$('input[name="period"]').forEach(input=>input.addEventListener("change",()=>{state.period=input.value;runSearch();}));
  $$('input[name="source"]').forEach(input=>input.addEventListener("change",()=>{state.sources=$$('input[name="source"]:checked').map(checkbox=>checkbox.value);runSearch();}));
  els.sort.addEventListener("change",()=>{state.sort=els.sort.value;runSearch();});
  els.load.addEventListener("click",()=>{state.shown+=5;els.list.innerHTML=state.items.slice(0,state.shown).map(card).join("");els.load.hidden=state.items.length<=state.shown;});
  els.list.addEventListener("click",event=>{const save=event.target.closest("[data-save]");if(save){const key=`mirqab-save-${save.dataset.save}`;const next=localStorage.getItem(key)!=="1";localStorage.setItem(key,next?"1":"0");save.classList.toggle("saved",next);save.setAttribute("aria-pressed",String(next));save.setAttribute("aria-label",next?"إزالة من المحفوظات":"حفظ النتيجة");showToast(next?"أُضيفت النتيجة إلى محفوظاتك التجريبية":"أُزيلت النتيجة من محفوظاتك التجريبية");return;}if(event.target.closest("[data-result-title]")){event.preventDefault();showToast("هذه نتيجة توضيحية — لا تفتح صفحة خارجية.");}});
  els.active.addEventListener("click",event=>{const button=event.target.closest("[data-remove]");if(!button)return;const key=button.dataset.remove;if(key==="query"){state.query="";els.input.value="";}else if(key==="period"){state.period="any";$('input[name="period"][value="any"]').checked=true;}else if(key.startsWith("source:")){const source=key.slice(7);state.sources=state.sources.filter(item=>item!==source);$(`input[name="source"][value="${source}"]`).checked=false;}runSearch();});
  function reset(){state.query="";state.kind="all";state.period="any";state.sources=[];state.sort="relevance";els.input.value="";els.sort.value="relevance";$('input[name="period"][value="any"]').checked=true;$$('input[name="source"]').forEach(input=>input.checked=false);$$('.type-tab').forEach(tab=>{const active=tab.dataset.kind==="all";tab.classList.toggle("active",active);tab.setAttribute("aria-selected",String(active));});runSearch();}
  $("#clearFilters").addEventListener("click",reset);$("#emptyReset").addEventListener("click",reset);
  const dialog=$("#aboutDialog");$("#helpButton").addEventListener("click",()=>dialog.showModal());$("#closeDialog").addEventListener("click",()=>dialog.close());$("#dialogDone").addEventListener("click",()=>dialog.close());dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
  document.addEventListener("keydown",event=>{const target=event.target;const typing=target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement||target instanceof HTMLSelectElement;if((event.key==="/"||((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==="k"))&&!typing){event.preventDefault();els.input.focus();}if(event.key==="Escape"&&dialog.open)dialog.close();});
  async function init(){try{const trends=await api.getTrending();if(Array.isArray(trends)&&trends.length){const container=$(".quick-searches");container.innerHTML='<span>مواضيع رائجة</span>'+trends.slice(0,3).map(query=>`<button type="button" data-query="${safe(query)}">${safe(query)}</button>`).join("");$$(".quick-searches button").forEach(button=>button.addEventListener("click",()=>chooseQuery(button.dataset.query)));}}catch(_error){/* الاتجاهات اختيارية في عقود REST. */}runSearch();}
  init();
})();

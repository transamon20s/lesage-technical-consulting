(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cases=[
{id:'ADX-24018',code:'U0235',title:'Front distance sensor communication lost',year:2023,make:'Ford',model:'F-150',system:'Front radar',category:'Communication',occurrences:42,severity:'High',status:'Review',symptoms:'Adaptive cruise control unavailable intermittently; driver assistance warning appears after start-up.',findings:'Synthetic case history shows an intermittent communication event recorded alongside a low-voltage event. No confirmed component failure is recorded.',checks:['Review all-module scan results and the order in which network codes set.','Verify battery condition and the vehicle-specific power and ground checks.','Inspect the radar module connector and harness routing for moisture, pin fit, or visible damage.','Follow the OEM network diagnostic and module communication procedure before considering replacement.']},
{id:'ADX-24011',code:'CAL-001',title:'Forward camera calibration out of range',year:2022,make:'Toyota',model:'Camry',system:'Front camera',category:'Calibration',occurrences:35,severity:'Medium',status:'Review',symptoms:'Lane assistance feature unavailable after windshield replacement.',findings:'The synthetic record notes a recent windshield service and an incomplete calibration event.',checks:['Confirm windshield, bracket, and camera installation requirements in OEM information.','Check for obstructions, incorrect glass, mounting concerns, or camera aiming issues.','Review calibration prerequisites, target placement, and environmental conditions.','Complete the specified static or dynamic calibration and verify related DTCs.']},
{id:'ADX-24007',code:'BSA-014',title:'Blind spot sensor alignment variance',year:2024,make:'Honda',model:'CR-V',system:'Blind spot monitoring',category:'Sensor',occurrences:29,severity:'Medium',status:'Monitor',symptoms:'Blind spot indicator is inconsistent after rear bumper repair.',findings:'The fictional case links the concern to prior rear body work. Alignment has not yet been independently verified.',checks:['Review repair history and confirm sensor mounting points and brackets.','Inspect bumper cover fitment and any nearby aftermarket accessories.','Check OEM sensor aiming specifications and calibration requirements.','Road-test only under the OEM validation procedure and document the result.']},
{id:'ADX-23992',code:'PKS-008',title:'Rear parking sensor intermittent signal',year:2021,make:'Chevrolet',model:'Silverado',system:'Parking assist',category:'Sensor',occurrences:21,severity:'Low',status:'Resolved',symptoms:'Intermittent rear obstacle detection during wet weather.',findings:'The example repair record notes moisture at a connector seal; the record is illustrative, not a repair directive.',checks:['Inspect the affected sensor area and connector sealing condition.','Check harness routing, pin tension, and corrosion using OEM procedures.','Verify sensor operation after any approved repair.','Document environmental conditions and confirm the symptom is no longer present.']},
{id:'ADX-23984',code:'VOLT-003',title:'ADAS module supply voltage below threshold',year:2023,make:'Hyundai',model:'Tucson',system:'Module power',category:'Power',occurrences:18,severity:'High',status:'Review',symptoms:'Multiple driver assistance warnings appear during engine start.',findings:'The synthetic record includes several low-voltage flags across different modules. A root cause is not confirmed.',checks:['Test battery state of health and charging system using approved test steps.','Review freeze-frame voltage values and identify which modules reported the event.','Inspect power and ground circuits using the vehicle wiring diagram.','Clear and retest only after correcting the verified source of the voltage concern.']},
{id:'ADX-23973',code:'LANE-021',title:'Lane camera calibration incomplete',year:2022,make:'BMW',model:'X3',system:'Lane camera',category:'Calibration',occurrences:16,severity:'Medium',status:'Resolved',symptoms:'Lane departure feature remains unavailable following front-end service.',findings:'The example close-out record notes that calibration prerequisites were not met during the first attempt.',checks:['Confirm ride height, tire condition, alignment, and other OEM calibration prerequisites.','Check camera mounting and windshield condition.','Perform the OEM-specified calibration in a suitable environment.','Verify feature availability and confirm no related faults return.']}
];
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const monthly=[77,84,91,88,105,99,112,108,118,124,136,142];
const makeModels={Ford:['F-150','Explorer','Mustang','Escape'],Chevrolet:['Silverado','Equinox','Traverse','Tahoe'],Toyota:['Camry','RAV4','Corolla','Highlander'],Honda:['CR-V','Accord','Civic','Pilot'],Hyundai:['Tucson','Santa Fe','IONIQ 5','Elantra'],BMW:['X3','X5','3 Series','5 Series']};
let selectedCase=cases[0],category='All',toastTimer;
const vehicle=()=>({year:$('#yearSelect').value,make:$('#makeSelect').value,model:$('#modelSelect').value});
const vehicleLabel=()=>{const v=vehicle();return v.year+' '+v.make+' '+v.model};
function notify(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600)}
function updateVehicle(){const label=vehicleLabel();$('#vehicleSummary').textContent=[vehicle().year,vehicle().make,vehicle().model].join(' • ');$('#assistantVehicle').textContent=label;notify('Vehicle context updated: '+label)}
function updateModels(){const make=$('#makeSelect').value;const list=makeModels[make]||[];$('#modelSelect').replaceChildren(...list.map((m,i)=>{const o=document.createElement('option');o.value=m;o.textContent=m;return o}));}
function filteredCases(){const q=$('#caseSearch').value.trim().toLowerCase();const cat=$('#categoryFilter').value;return cases.filter(c=>(cat==='All'||c.category===cat)&&(!q||[c.id,c.code,c.title,c.year,c.make,c.model,c.system,c.symptoms].join(' ').toLowerCase().includes(q)))}
function renderCases(){const body=$('#caseTableBody'),items=filteredCases();body.replaceChildren();if(!items.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=7;td.textContent='No sample cases match those filters.';td.style.cssText='padding:24px;text-align:center;color:#7890a4';tr.append(td);body.append(tr)}else{items.forEach(c=>{const tr=document.createElement('tr');tr.dataset.id=c.id;if(selectedCase?.id===c.id)tr.classList.add('selected');const severity=c.severity.toLowerCase(),status=c.status.toLowerCase();tr.innerHTML='<td><div class="case-code"><strong>'+esc(c.code)+'</strong><small>'+esc(c.id)+' · '+esc(c.title)+'</small></div></td><td>'+esc(c.year+' '+c.make+' '+c.model)+'</td><td><span class="system-cell"><i></i>'+esc(c.system)+'</span></td><td class="occurrences">'+c.occurrences+'</td><td><span class="severity '+severity+'">'+esc(c.severity.toUpperCase())+'</span></td><td><span class="status '+status+'">'+esc(c.status.toUpperCase())+'</span></td><td class="row-arrow">↗</td>';tr.addEventListener('click',()=>selectCase(c));body.append(tr)})}$('#caseCount').textContent='Showing '+items.length+' of '+cases.length+' sample cases';}
function selectCase(c){selectedCase=c;$('#assistantCode').textContent=c.code+' · sample case';renderCases();notify('Loaded '+c.code+' into assistant context');addAssistantMessage('assistant','Case '+c.id+' selected: '+c.title+'. This fictional record includes '+c.occurrences+' occurrences in the sample dataset. Ask me to outline an investigation path or compare the recorded pattern.')}
const chatHistory=[];
function setAiStatus(label,state){const badge=$('#aiStatus');if(!badge)return;badge.textContent=label;badge.dataset.status=state;}
function addAssistantMessage(kind,text,refs=[]){
 const win=$('#chatWindow'),row=document.createElement('div');
 row.className='chat-message '+(kind==='user'?'user-message':'assistant-message');
 const content=document.createElement('div');content.className='message-content';
 const meta=document.createElement('div');meta.className='message-meta';meta.textContent=kind==='user'?'YOU':'DIAGNOSTIC ASSISTANT';
 const time=document.createElement('time');time.textContent=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});meta.append(time);
 const p=document.createElement('p');p.textContent=text;content.append(meta,p);
 if(kind==='assistant'&&Array.isArray(refs)&&refs.length){
  const note=document.createElement('div');note.className='message-note';
  note.textContent='Knowledge records consulted: '+refs.map(r=>String(r.code||r.id||'')).filter(Boolean).join(', ');
  content.append(note);
 }
 if(kind==='assistant'){const av=document.createElement('span');av.className='chat-avatar';av.textContent='✳';row.append(av);}
 row.append(content);win.append(row);win.scrollTop=win.scrollHeight;
}
async function loadAiStatus(){
 try{
  const response=await fetch('/api/diagnose',{method:'GET',cache:'no-store',headers:{'Accept':'application/json'}});
  if(!response.ok)throw new Error('API status unavailable');
  const data=await response.json();
  if(data.configured)setAiStatus('LIVE AI','ready');
  else setAiStatus('API KEY REQUIRED','missing');
 }catch(error){setAiStatus('API OFFLINE','offline');}
}
async function sendChat(text){
 const value=String(text||'').trim();if(!value)return;
 const sendButton=$('#chatForm button'),input=$('#chatInput');
 addAssistantMessage('user',value);input.value='';sendButton.disabled=true;sendButton.textContent='…';
 chatHistory.push({role:'user',content:value});
 try{
  const response=await fetch('/api/diagnose',{
   method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
   body:JSON.stringify({
    message:value,
    vehicle:{year:$('#yearSelect').value,make:$('#makeSelect').value,model:$('#modelSelect').value},
    selectedCaseId:selectedCase&&selectedCase.id,
    history:chatHistory.slice(0,-1).slice(-6)
   })
  });
  const data=await response.json().catch(()=>({}));
  if(!response.ok){
   const error=new Error(data.error||'The assistant could not complete that request.');
   error.code=data.code||'API_ERROR';throw error;
  }
  recordApiUsage(data.usage);
  const reply=String(data.reply||'The assistant returned an empty response.');
  addAssistantMessage('assistant',reply,data.sources||[]);
  chatHistory.push({role:'assistant',content:reply});
  if(data.model)setAiStatus('LIVE AI','ready');
 }catch(error){
  let message=error.message||'The assistant is temporarily unavailable.';
  if(error.code==='AI_NOT_CONFIGURED'){
   message='The AI endpoint is deployed, but the OpenAI API key has not been added to Azure yet. Add OPENAI_API_KEY under your Static Web App → Settings → Environment variables → Production, then reload this page.';
   setAiStatus('API KEY REQUIRED','missing');
  }else if(error.code==='RATE_LIMITED'){
   message='This demo has reached its request limit for now. Please wait a minute before trying again.';
  }else if(error.code==='AI_REQUEST_FAILED'){
   message='The AI provider could not complete that request. Check the API key, model setting, and OpenAI project billing, then try again.';
  }else if(error instanceof TypeError){
   message='The AI endpoint is not reachable yet. Check the Azure deployment and try again.';
   setAiStatus('API OFFLINE','offline');
  }
  addAssistantMessage('assistant',message);
 }finally{
  sendButton.disabled=false;sendButton.textContent='↑';input.focus();
 }
}
const OPS_STORAGE_KEY='lesagetech:adas:api-usage:v1';
function emptyOpsState(){return{requestCount:0,inputTokens:0,outputTokens:0,totalTokens:0,estimatedSpendUsd:0,unpricedRequests:0,startingCreditUsd:null,baselineSpendUsd:0,baselineAt:null};}
function safeCount(value){const n=Number(value);return Number.isFinite(n)&&n>0?Math.floor(n):0;}
function loadOpsState(){
 try{
  const saved=JSON.parse(localStorage.getItem(OPS_STORAGE_KEY)||'null');
  if(!saved||typeof saved!=='object')return emptyOpsState();
  const state=emptyOpsState();
  ['requestCount','inputTokens','outputTokens','totalTokens','unpricedRequests'].forEach(k=>state[k]=safeCount(saved[k]));
  ['estimatedSpendUsd','baselineSpendUsd'].forEach(k=>{const n=Number(saved[k]);state[k]=Number.isFinite(n)&&n>0?n:0});
  const credit=Number(saved.startingCreditUsd);
  state.startingCreditUsd=saved.startingCreditUsd!==null&&saved.startingCreditUsd!==undefined&&Number.isFinite(credit)&&credit>=0?credit:null;
  state.baselineAt=typeof saved.baselineAt==='string'?saved.baselineAt:null;
  return state;
 }catch(error){return emptyOpsState();}
}
let opsState=loadOpsState();
function saveOpsState(){try{localStorage.setItem(OPS_STORAGE_KEY,JSON.stringify(opsState));}catch(error){notify('Browser storage is unavailable; usage will not persist after this visit.');}}
function money(value){
 if(!Number.isFinite(Number(value)))return'—';
 return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:4,maximumFractionDigits:6}).format(Number(value));
}
function renderOps(){
 $('#apiRequestCount').textContent=opsState.requestCount.toLocaleString();
 $('#apiInputTokens').textContent=opsState.inputTokens.toLocaleString();
 $('#apiOutputTokens').textContent=opsState.outputTokens.toLocaleString();
 $('#apiSpendValue').textContent=money(opsState.estimatedSpendUsd);
 const baselineSpend=Math.max(0,opsState.estimatedSpendUsd-opsState.baselineSpendUsd);
 if(opsState.startingCreditUsd===null){
  $('#apiRemainingValue').textContent='Set baseline';
  $('#apiRemainingNote').textContent='Enter the balance shown in OpenAI Billing';
  $('#creditBaselineStatus').textContent='No baseline saved. Enter your current prepaid balance to estimate future remaining credit.';
 }else{
  const remaining=opsState.startingCreditUsd-baselineSpend;
  $('#apiRemainingValue').textContent=money(remaining);
  $('#apiRemainingNote').textContent='Manual baseline minus tracked spend';
  $('#creditBaselineStatus').textContent='Baseline saved '+(opsState.baselineAt||'locally')+'. Estimate includes new tracked spend from that point forward.';
 }
}
function recordApiUsage(usage){
 if(!usage||typeof usage!=='object')return;
 opsState.requestCount+=1;
 opsState.inputTokens+=safeCount(usage.inputTokens);
 opsState.outputTokens+=safeCount(usage.outputTokens);
 opsState.totalTokens+=safeCount(usage.totalTokens);
 const cost=Number(usage.estimatedCostUsd);
 if(Number.isFinite(cost)&&cost>=0)opsState.estimatedSpendUsd+=cost;
 else opsState.unpricedRequests+=1;
 saveOpsState();renderOps();
}
function saveCreditBaseline(){
 const input=$('#startingCreditInput');
 const raw=input.value.trim();
 const amount=Number(raw);
 if(!raw||!Number.isFinite(amount)||amount<0){notify('Enter a valid non-negative credit amount.');input.focus();return;}
 opsState.startingCreditUsd=amount;
 opsState.baselineSpendUsd=opsState.estimatedSpendUsd;
 opsState.baselineAt=new Date().toLocaleString();
 saveOpsState();renderOps();input.value='';
 notify('Credit baseline saved in this browser.');
}
function resetOpsTracking(){
 if(!window.confirm('Reset this browser’s tracked API calls, tokens, and estimated spend? This does not change OpenAI billing history.'))return;
 const credit=opsState.startingCreditUsd;
 opsState=emptyOpsState();
 opsState.startingCreditUsd=credit;
 opsState.baselineSpendUsd=0;
 opsState.baselineAt=credit===null?null:new Date().toLocaleString();
 saveOpsState();renderOps();notify('Local API usage tracking reset.');
}
function drawChart(){const svg=$('#trendChart'),period=Number($('#periodSelect').value),values=monthly.slice(12-period),labels=months.slice(12-period),w=720,h=220,left=42,right=12,top=12,bottom=30,plotW=w-left-right,plotH=h-top-bottom,max=160;const pts=values.map((v,i)=>({x:left+(period===1?plotW/2:i*plotW/(period-1)),y:top+plotH-(v/max)*plotH,v}));const path=pts.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' ');const area=path+' L '+pts[pts.length-1].x+' '+(top+plotH)+' L '+pts[0].x+' '+(top+plotH)+' Z';let html='<defs><linearGradient id="areaGradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#58d9ec" stop-opacity=".26"/><stop offset="100%" stop-color="#58d9ec" stop-opacity="0"/></linearGradient></defs>';[0,50,100,150].forEach(v=>{const y=top+plotH-(v/max)*plotH;html+='<line class="grid-line" x1="'+left+'" y1="'+y+'" x2="'+(w-right)+'" y2="'+y+'"/><text class="axis-label" x="2" y="'+(y+3)+'">'+v+'</text>'});labels.forEach((m,i)=>{if(period===12||i%2===0||i===period-1)html+='<text class="axis-label" text-anchor="middle" x="'+pts[i].x+'" y="'+(h-7)+'">'+m+'</text>'});html+='<path class="chart-area" d="'+area+'"/><path class="chart-line" d="'+path+'"/>';pts.forEach((p,i)=>{if(i===pts.length-1||i===0||i===Math.floor(pts.length/2))html+='<circle class="chart-point" cx="'+p.x+'" cy="'+p.y+'" r="4"><title>'+labels[i]+': '+p.v+' sample cases</title></circle>'});svg.innerHTML=html;const total=values.reduce((a,b)=>a+b,0);$('#chartTotal').textContent=total.toLocaleString();$('#totalCases').textContent=total.toLocaleString();$('#caseCount').textContent='Showing '+filteredCases().length+' of '+cases.length+' sample cases';}
function categoryClick(cat){$('#categoryFilter').value=cat;$$('.distribution-row').forEach(b=>b.classList.toggle('is-selected',cat!=='All'&&b.dataset.category===cat));renderCases();$('#cases').scrollIntoView({behavior:'smooth',block:'start'});notify(cat==='All'?'Showing all sample categories':'Filtered case library: '+cat)}
function exportCsv(){const rows=filteredCases();const headers=['Case ID','Fault code','Description','Year','Make','Model','System','Category','Occurrences','Severity','Status'];const data=[headers,...rows.map(c=>[c.id,c.code,c.title,c.year,c.make,c.model,c.system,c.category,c.occurrences,c.severity,c.status])];const csv=data.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='adas-sample-cases.csv';document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);notify('Exported '+rows.length+' synthetic case records')}
$('#makeSelect').addEventListener('change',updateModels);
$('#applyVehicle').addEventListener('click',updateVehicle);
$('#caseSearch').addEventListener('input',renderCases);
$('#categoryFilter').addEventListener('change',()=>{const cat=$('#categoryFilter').value;$$('.distribution-row').forEach(b=>b.classList.toggle('is-selected',cat!=='All'&&b.dataset.category===cat));renderCases()});
$('#periodSelect').addEventListener('change',drawChart);
$$('.distribution-row').forEach(btn=>btn.addEventListener('click',()=>categoryClick(btn.dataset.category)));
$('#clearCaseFilter').addEventListener('click',()=>{categoryClick('All');$('#caseSearch').value='';renderCases()});
$('#viewAllSignals').addEventListener('click',()=>categoryClick('Communication'));
$('#exportCases').addEventListener('click',exportCsv);
$('#chatForm').addEventListener('submit',e=>{e.preventDefault();sendChat($('#chatInput').value)});
$$('[data-prompt]').forEach(btn=>btn.addEventListener('click',()=>sendChat(btn.dataset.prompt)));
const help=$('#helpDialog');$('#helpButton').addEventListener('click',()=>help.showModal());$('#closeHelp').addEventListener('click',()=>help.close());
$('#todayLabel').textContent='DEMO SNAPSHOT · '+new Date().toLocaleDateString('en-US',{month:'short',year:'numeric'}).toUpperCase();
renderCases();drawChart();renderOps();$('#saveCreditBaseline').addEventListener('click',saveCreditBaseline);$('#startingCreditInput').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();saveCreditBaseline()}});$('#resetApiUsage').addEventListener('click',resetOpsTracking);loadAiStatus();
})();
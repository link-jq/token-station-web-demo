(()=>{
'use strict';
const root=document.getElementById('station');
const cities=[{name:'岚江市',fund:'企业 AI 应用专项',pct:30,cap:280000},{name:'宁川市',fund:'制造业模型试用专项',pct:20,cap:100000}];
const projects=[
 {firm:'云帆科技',name:'客服工单',city:0,input:2000,output:500,runs:300000},
 {firm:'岚江数研',name:'合同条款抽取',city:0,input:6000,output:700,runs:100000},
 {firm:'宁川智造',name:'设备维修问答',city:1,input:3000,output:600,runs:200000}
];
// Demo prices are in yuan per million tokens.
const skus=[
 {city:0,vendor:'岚江智算',model:'Qwen3-32B',input:3,cached:1,output:12,capacity:1800},
 {city:0,vendor:'星洲云',model:'Qwen3-32B',input:4,cached:1,output:9,capacity:1200},
 {city:0,vendor:'岚江智算',model:'DeepSeek-R1',input:8,cached:2,output:24,capacity:1600},
 {city:1,vendor:'宁川云',model:'Qwen3-32B',input:3,cached:1,output:10,capacity:1800},
 {city:1,vendor:'河湾智算',model:'DeepSeek-R1',input:6,cached:2,output:18,capacity:1100}
];
const million=1000000;
const money=c=>'¥'+(c/100).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
const bill=(s,i,c,o)=>Math.round(((i-c)*s.input+c*s.cached+o*s.output)*100/million);
const storageKey='token-station-desktop-v1';
const nav={gov:{supply:'模型供给',review:'采购确认',ledger:'结算账单'},user:{market:'模型采购',orders:'我的订单'},ops:{meter:'调用计量'}};
const firstPage={gov:'supply',user:'market',ops:'meter'};
const icons={supply:'layers-3',review:'clipboard-check',ledger:'receipt-text',market:'store',orders:'files',meter:'activity'};
const aliases={gov:{home:'supply',resources:'supply',forecast:'supply'},user:{home:'market',requests:'orders',bills:'orders'},ops:{home:'meter',economics:'meter'}};
const statusText={pending:'待确认',active:'待计量',settled:'已出账',withdrawn:'已撤回'};
const requested=d=>d.quantity??d.runs*(projects[d.p].input+projects[d.p].output);
function measured(d){
 if(d.actual)return d.actual;
 const p=projects[d.p], batches=d.batches||[];
 return batches.reduce((t,b)=>({input:t.input+b.runs*p.input,output:t.output+b.runs*p.output,cached:t.cached+b.cache*p.input}),{input:0,output:0,cached:0});
}
function charges(d,values=measured(d)){
 const gross=bill(skus[d.k],values.input,values.cached,values.output);
 const gov=Math.min(d.reserve||0,Math.round(gross*cities[projects[d.p].city].pct/100));
 return {gross,gov,self:gross-gov};
}
function initial(){
 return {version:2,capacity:skus.map(s=>s.capacity*million),funds:[800000,15000],docs:[
  {id:2001,p:0,k:0,quantity:50*million,stage:'pending',reserve:0},
  {id:1998,p:0,k:0,quantity:200*million,stage:'settled',reserve:28800,actual:{input:64000000,output:16000000,cached:8000000}}
 ]};
}
function loadData(fallback=initial()){
 try{
  const old=JSON.parse(localStorage.getItem(storageKey));
  if(!old||![1,2].includes(old.version)||old.capacity?.length!==skus.length||!Array.isArray(old.docs)||old.funds?.length!==cities.length)return fallback;
  if(old.version===2)return old;
  const stages={returned:'pending',approved:'active',clearing:'active'};
  return {version:2,capacity:old.capacity,funds:old.funds,docs:old.docs.map(d=>({
   id:d.id,p:d.p,k:d.k,quantity:requested(d),reserve:d.reserve||0,stage:stages[d.stage]||d.stage,
   actual:measured(d),selfPay:d.fund==='none'
  }))};
 }catch{return fallback;}
}
let data=loadData();
const ui={role:'gov',page:'supply',actor:0,sku:0,order:0,purchase:50,addition:100,next:null};
try{
 const session=JSON.parse(sessionStorage.getItem('token-station-current'));
 if(session&&projects[session.actor]&&skus[session.sku]?.city===projects[session.actor].city){
  ui.actor=session.actor;ui.sku=session.sku;ui.order=session.order;
 }
}catch{}
const region=()=>projects[ui.actor].city;
const packs=()=>skus.map((s,k)=>({s,k})).filter(({s})=>s.city===region());
const sorted=docs=>docs.slice().sort((a,b)=>b.id-a.id);
function available(k){
 return data.capacity[k]-data.docs.filter(d=>d.k===k).reduce((n,d)=>{
  if(d.stage==='active')return n+requested(d);
  if(d.stage==='settled'){const t=measured(d);return n+t.input+t.output;}
  return n;
 },0);
}
function estimate(d){
 const p=projects[d.p],count=requested(d),input=Math.round(count*p.input/(p.input+p.output));
 return bill(skus[d.k],input,0,count-input);
}
function grant(d){
 if(d.selfPay)return 0;
 const city=projects[d.p].city;let cityFree=data.funds[city],firmFree=cities[city].cap;
 for(const order of data.docs){
  if(projects[order.p].city!==city)continue;
  const spend=order.stage==='active'?order.reserve:order.stage==='settled'?charges(order).gov:0;
  cityFree-=spend;if(order.p===d.p)firmFree-=spend;
 }
 return Math.max(0,Math.min(cityFree,firmFree,Math.round(estimate(d)*cities[city].pct/100)));
}
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(data));}catch{}}
const ic=name=>'<i class="icon" aria-hidden="true" style="--icon:url(assets/'+name+'.svg)"></i>';
const button=(cmd,label,id='',primary=false,disabled=false)=>'<button class="btn'+(primary?' primary':'')+'" type="button" data-cmd="'+cmd+'" data-id="'+id+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
const tag=d=>'<span class="tag'+(d.stage==='pending'?' wait':'')+'">'+statusText[d.stage]+'</span>';
const ref=d=>'TS-'+d.id;
const labelSku=k=>skus[k].model+' · '+skus[k].vendor;
const pageHead=(title,sub)=>'<div class="titlebar"><div><h1>'+title+'</h1><p class="sub">'+sub+'</p></div></div>';
const section=(title,body,unit='')=>'<section><div class="section-head"><h3>'+title+'</h3><small>'+unit+'</small></div>'+body+'</section>';
const table=(headers,body)=>'<div class="table-wrap"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+body.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const empty=t=>'<p class="empty">'+t+'</p>';
const qty=n=>(n/million).toLocaleString('zh-CN',{maximumFractionDigits:6});
const select=(name,label,opts,v)=>'<label>'+label+'<select name="'+name+'">'+opts.map(([k,t])=>'<option value="'+k+'"'+(k===v?' selected':'')+'>'+t+'</option>').join('')+'</select></label>';
const number=(name,label,val,min=0)=>'<label>'+label+'<input type="number" name="'+name+'" value="'+val+'" min="'+min+'" max="1000000" step="0.000001" required></label>';
const skuSelect=()=>select('sku','选择模型与服务商',packs().map(({s,k})=>[k,labelSku(k)]),ui.sku);
const form=(contents,label)=>'<form class="core-form"><div class="fields">'+contents+'<button class="btn primary" type="submit">'+label+'</button></div><div class="form-note" role="status" data-estimate></div></form>';
const steps=[['gov','supply','政府','发布额度'],['user','market','企业','提交采购'],['gov','review','政府','确认采购'],['ops','meter','平台','计量出账']];
function flow(){
 let i=steps.findIndex(([r,p])=>ui.role===r&&ui.page===p);
 if(i===-1)i=ui.page==='ledger'?3:1;
 return '<nav class="flow" aria-label="演示主流程">'+steps.map(([role,page,who,title],index)=>'<button type="button" data-route="'+role+'/'+page+'"'+(i===index?' aria-current="step"':'')+'><span class="step-number">'+(index+1)+'</span><small>'+who+'</small><b>'+title+'</b></button>').join('')+'</nav>';
}
function catalog(){
 return table(['模型','服务商','累计发布','可采购额度','输入 / 输出单价'],packs().map(({s,k})=>['<b>'+s.model+'</b>',s.vendor,qty(data.capacity[k]),'<b>'+qty(available(k))+'</b>',s.input+' / '+s.output+' 元']));
}
function supply(){
 return pageHead('模型供给',cities[region()].name+'发布本地企业可采购的模型和额度。')+section('本地模型资源',catalog(),'额度为百万 Token，单价为元 / 百万 Token')+
 section('发布额度',form(skuSelect()+number('quantity','新增额度（百万 Token）',ui.addition,0.000001),'发布额度'));
}
function market(){
 const p=projects[ui.actor];
 return pageHead('模型采购',p.firm+' · '+p.name)+section('可采购模型',table(['模型','服务商','可采购额度','输入单价','输出单价'],packs().map(({s,k})=>['<b>'+s.model+'</b>',s.vendor,qty(available(k)),s.input+' 元',s.output+' 元'])),'额度为百万 Token，单价为元 / 百万 Token')+
 section('提交采购单',form(skuSelect()+number('quantity','采购量（百万 Token）',ui.purchase,0.000001),'提交采购'));
}
function review(){
 const docs=sorted(data.docs.filter(d=>projects[d.p].city===region()&&d.stage==='pending'));
 const rows=docs.map(d=>[ref(d),projects[d.p].firm,labelSku(d.k),qty(requested(d)),qty(available(d.k)),button('approve','确认采购',d.id,true,requested(d)>available(d.k))]);
 return pageHead('采购确认',cities[region()].name+'核对企业需求。确认后锁定相应额度，订单直接进入计量。')+
 section('待确认采购单',docs.length?table(['订单号','采购企业','模型 / 服务商','采购量','当前可用量','操作'],rows):empty('当前没有待确认采购单。'),'单位 / 百万 Token');
}
function orderList(docs){
 return table(['订单号','企业','模型 / 服务商','采购量','状态','实际费用','操作'],docs.map(d=>[ref(d),projects[d.p].firm,labelSku(d.k),qty(requested(d)),tag(d),d.stage==='settled'?money(charges(d).gross):'—',d.stage==='settled'?button('receipt','查看账单',d.id):'—']));
}
function receipt(d){
 const m=measured(d),c=charges(d);
 return section(ref(d)+' · 用量账单',table(['实际输入','实际输出','模型服务费','政府承担','企业应付'],[[qty(m.input),qty(m.output),money(c.gross),money(c.gov),'<b>'+money(c.self)+'</b>']])+'<p class="sub">已释放未用额度 '+qty(requested(d)-m.input-m.output)+' 百万 Token。</p>','用量单位 / 百万 Token');
}
function documents(){
 const isGov=ui.role==='gov';
 const docs=sorted(data.docs.filter(d=>isGov?projects[d.p].city===region()&&d.stage==='settled':d.p===ui.actor));
 const selected=docs.find(d=>d.id===ui.order&&d.stage==='settled')||(isGov?docs.find(d=>d.stage==='settled'):null);
 return pageHead(isGov?'结算账单':'我的订单',isGov?cities[region()].name+'的实际模型用量和结算金额。':projects[ui.actor].firm+'的采购状态和实际费用。')+
 section(isGov?'已出账订单':'采购记录',docs.length?orderList(docs):empty('暂无相关订单。'),'采购量单位 / 百万 Token')+
 (selected?receipt(selected):'');
}
function activeOrder(){
 const docs=sorted(data.docs.filter(d=>d.stage==='active'));return docs.find(d=>d.id===ui.order)||docs[0];
}
function meter(){
 const orders=sorted(data.docs.filter(d=>d.stage==='active')),d=activeOrder();
 const header=pageHead('调用计量','按模型返回的输入和输出 Token 计算费用，出账后释放未用额度。');
 if(!d)return header+section('待计量订单',empty('还没有待计量订单。政府确认采购后，订单会出现在这里。'));
 const old=measured(d),quantity=requested(d),used=old.input+old.output;
 const sample=Math.max(1,Math.round(quantity*.4));
 const output=used?old.output:Math.floor(sample/5),input=used?old.input:sample-output;
 return header+section('计量订单',select('order','待计量订单',orders.map(o=>[o.id,ref(o)+' · '+projects[o.p].firm+' · '+skus[o.k].model]),d.id)+
 table(['服务商','采购额度','输入单价','输出单价'],[[skus[d.k].vendor,qty(quantity)+' 百万 Token',skus[d.k].input+' 元 / 百万',skus[d.k].output+' 元 / 百万']]))+
 section('模拟调用并出账',form(number('input','实际输入（百万 Token）',input/million,old.input/million)+number('output','实际输出（百万 Token）',output/million,old.output/million),'按实际用量出账'));
}
const views={supply,market,review,ledger:documents,orders:documents,meter};
function nextBar(){
 if(!ui.next)return '';
 const n=ui.next;
 return '<div class="next-action" role="status"><span>'+ic('circle-check')+n.text+'</span>'+button('next',n.label)+'</div>';
}
function render(){
 try{sessionStorage.setItem('token-station-current',JSON.stringify({actor:ui.actor,sku:ui.sku,order:ui.order}));}catch{}
 const role=ui.role,c=region(),org=role==='gov'?cities[c].name+'专项办':role==='user'?projects[ui.actor].firm:'Token 站计量中心';
 root.dataset.role=role;
 root.querySelector('#avatar').textContent=org[0];
 root.querySelector('#organization').innerHTML='<span class="org-icon">'+ic(role==='gov'?'landmark':role==='user'?'building-2':'activity')+'</span><div><b class="org-title">'+org+'</b><span class="org-en">'+({gov:'Government',user:'Enterprise',ops:'Metering'})[role]+'</span></div>';
 const picker=root.querySelector('[name=pair]');
 const options=role==='gov'?cities.map((v,i)=>[projects.findIndex(p=>p.city===i),v.name+'政府']):role==='user'?projects.map((p,i)=>[i,p.firm]):[[ui.actor,'平台计量员']];
 picker.innerHTML=options.map(([i,t])=>'<option value="'+i+'">'+t+'</option>').join('');
 picker.value=role==='gov'?projects.findIndex(p=>p.city===c):ui.actor;
 root.querySelectorAll('button[data-role]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.role===role)));
 root.querySelector('#navigation').innerHTML=Object.entries(nav[role]).map(([k,t])=>'<button type="button" data-route="'+role+'/'+k+'"'+(k===ui.page?' aria-current="page"':'')+'>'+ic(icons[k])+t+'</button>').join('');
 const main=root.querySelector('#page');main.innerHTML=flow()+nextBar()+views[ui.page]();
 document.title=nav[role][ui.page]+' · Token 站';
 refreshEstimate();
}
function setActor(i){
 if(!projects[i])return;ui.actor=i;ui.order=0;ui.next=null;
 if(skus[ui.sku].city!==region())ui.sku=packs()[0].k;
}
function route(role,page,push=true){
 if(!Object.hasOwn(nav,role))role='gov';
 page=Object.hasOwn(nav[role],page)?page:Object.hasOwn(aliases[role],page)?aliases[role][page]:firstPage[role];
 ui.role=role;ui.page=page;ui.next=null;
 const target='#/'+role+'/'+page;
 if(location.hash!==target){if(push)history.pushState(null,'',target);else history.replaceState(null,'',target);}
 render();window.scrollTo(0,0);
}
function readLocation(){const [role,page]=location.hash.slice(2).split('/');route(role,page,false);}
const toTokens=e=>Math.round(Number(e.value)*million);
function refreshEstimate(){
 const area=root.querySelector('[data-estimate]');if(!area)return;
 const f=area.closest('form');const numbers=Array.from(f.querySelectorAll('input'));
 if(numbers.some(e=>!e.validity.valid)){area.textContent='请输入有效的 Token 数量。';return;}
 if(ui.page==='market'){
  const k=Number(f.elements.sku.value),quantity=toTokens(f.elements.quantity);
  const d={p:ui.actor,k,quantity};
  area.textContent=quantity>available(k)?'采购量超过当前可用额度。':'预计服务费 '+money(estimate(d))+'，当前预计政府承担 '+money(grant(d))+'。最终按实际用量结算。';
 }else if(ui.page==='meter'){
  const d=activeOrder(),input=toTokens(f.elements.input),output=toTokens(f.elements.output);
  area.textContent=input+output>requested(d)?'实际用量超过采购额度。':input+output===0?'实际总用量须大于零。':'本次实际用量 '+qty(input+output)+' 百万 Token，模型服务费 '+money(charges(d,{input,output,cached:measured(d).cached}).gross)+'。';
 }
}
function completed(text,label,role,page){ui.next={text,label,role,page};persist();render();}
// Re-read the ledger under a per-origin lock before spending inventory from another tab.
function transact(action){
 const run=()=>{data=loadData(data);action();};
 if(navigator.locks)return navigator.locks.request(storageKey,run);
 run();
}
root.addEventListener('submit',e=>{
 e.preventDefault();
 const f=e.target;if(!f.reportValidity())return;
 const fields=new FormData(f),selected=activeOrder()?.id,sourcePage=ui.page,sourceActor=ui.actor;
 transact(()=>{
  if(ui.page===sourcePage&&ui.actor===sourceActor)submit(fields,selected);
 });
});
function submit(fields,selected){
 if(ui.page==='supply'||ui.page==='market'){
  const k=Number(fields.get('sku')),quantity=Math.round(Number(fields.get('quantity'))*million);if(!Number.isSafeInteger(quantity)||quantity<=0||skus[k]?.city!==region())return;
  ui.sku=k;
  if(ui.page==='supply'){
   data.capacity[k]+=quantity;ui.addition=quantity/million;
   completed('已发布 '+qty(quantity)+' 百万 Token。','进入企业采购','user','market');
  }else{
   if(quantity>available(k)){refreshEstimate();return;}
   ui.purchase=quantity/million;
   const d={id:1+Math.max(2000,...data.docs.map(x=>x.id)),p:ui.actor,k,quantity,stage:'pending',reserve:0};
   data.docs.push(d);ui.order=d.id;ui.role='user';ui.page='orders';history.replaceState(null,'','#/user/orders');
   completed(ref(d)+' 已提交。','去政府端确认','gov','review');
  }
 }else if(ui.page==='meter'){
  const d=data.docs.find(o=>o.id===selected);if(!d||d.stage!=='active'){render();return;}
  const old=measured(d),input=Math.round(Number(fields.get('input'))*million),output=Math.round(Number(fields.get('output'))*million);
  if(input+output<1||input+output>requested(d)||input<old.input||output<old.output){refreshEstimate();return;}
  d.actual={input,output,cached:old.cached};d.stage='settled';ui.order=d.id;ui.actor=d.p;ui.sku=d.k;
  completed(ref(d)+' 已出账，服务费 '+money(charges(d).gross)+'。','查看企业账单','user','orders');
 }
}
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.role){route(b.dataset.role,firstPage[b.dataset.role]);return;}
 if(b.dataset.route){route(...b.dataset.route.split('/'));return;}
 if(b.dataset.cmd==='next'&&ui.next){route(ui.next.role,ui.next.page);return;}
 const d=data.docs.find(o=>o.id===Number(b.dataset.id));
 if(!d)return;
 if(b.dataset.cmd==='approve'&&ui.role==='gov'&&ui.page==='review'&&projects[d.p].city===region()&&d.stage==='pending'){
  transact(()=>{
   const current=data.docs.find(o=>o.id===d.id);
   if(!current||current.stage!=='pending'||requested(current)>available(current.k)){render();return;}
   current.reserve=grant(current);current.stage='active';ui.order=current.id;
   completed(ref(current)+' 已确认，已锁定 '+qty(requested(current))+' 百万 Token。','去平台计量','ops','meter');
  });
 }
 if(b.dataset.cmd==='receipt'){ui.order=d.id;ui.next=null;render();}
});
root.addEventListener('change',e=>{
 const el=e.target;
 if(el.name==='pair'){setActor(Number(el.value));render();}
 if(el.name==='sku'){ui.sku=Number(el.value);refreshEstimate();}
 if(el.name==='order'){ui.order=Number(el.value);ui.next=null;render();}
});
root.addEventListener('input',refreshEstimate);
window.addEventListener('popstate',readLocation);
window.addEventListener('storage',e=>{if(e.key===storageKey){data=loadData();ui.next=null;render();}});
readLocation();
})();

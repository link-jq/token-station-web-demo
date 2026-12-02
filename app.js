(()=>{
'use strict';
const root=document.getElementById('station');
const cities=[{name:'岚江市',fund:'企业 AI 应用专项',pct:30,cap:280000},{name:'宁川市',fund:'制造业模型试用专项',pct:20,cap:100000}];
const projects=[
 {firm:'云帆科技',name:'客服工单',city:0,input:2000,output:500,runs:300000,quality:94,latency:1800,eval:['客服回答准确且有依据','工单抽样']},
 {firm:'岚江数研',name:'合同条款抽取',city:0,input:6000,output:700,runs:100000,quality:96,latency:4000,eval:['关键条款全部正确','合同样本']},
 {firm:'宁川智造',name:'设备维修问答',city:1,input:3000,output:600,runs:200000,quality:94,latency:2500,eval:['维修步骤与手册一致','故障工单']}
];
// Prices are simulated yuan per million tokens. Quality and p95 are fixture benchmark results.
const skus=[
 {city:0,vendor:'岚江智算',model:'Qwen3-32B',input:3,cached:1,output:12,latency:1420,score:[95,92,95],capacity:1800},
 {city:0,vendor:'星洲云',model:'Qwen3-32B',input:4,cached:1,output:9,latency:860,score:[98,96,96],capacity:1200},
 {city:0,vendor:'岚江智算',model:'DeepSeek-R1',input:8,cached:2,output:24,latency:2900,score:[98,99,98],capacity:1600},
 {city:1,vendor:'宁川云',model:'Qwen3-32B',input:3,cached:1,output:10,latency:1210,score:[95,94,96],capacity:1800},
 {city:1,vendor:'河湾智算',model:'DeepSeek-R1',input:6,cached:2,output:18,latency:2380,score:[99,98,98],capacity:1100}
];
const million=1000000;
const num=n=>n.toLocaleString('zh-CN'), money=c=>'¥'+(c/100).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}), mt=n=>(n/million).toLocaleString('zh-CN',{maximumFractionDigits:n>0&&n<10000?6:2})+' M';
const bill=(s,i,c,o)=>Math.round(((i-c)*s.input+c*s.cached+o*s.output)*100/million);
const requested=(d)=>d.runs*(projects[d.p].input+projects[d.p].output);
const forecast=(d,k)=>bill(skus[k],d.runs*projects[d.p].input,0,d.runs*projects[d.p].output);
const subsidy=(fee,city)=>Math.round(fee*cities[city].pct/100);
function totals(o){
 const p=projects[o.p];
 const done=o.batches.reduce((a,b)=>a+b.runs,0),input=done*p.input,output=done*p.output,cached=o.batches.reduce((a,b)=>a+b.cache*p.input,0);
 const gross=bill(skus[o.k],input,cached,output);
 const gov=Math.min(o.reserve,subsidy(gross,p.city));
 return {done,input,output,cached,gross,gov,self:gross-gov,volume:input+output};
}
const labels={pending:'待政府审核',returned:'待企业补件',approved:'已获批 · 待采购',active:'使用中',clearing:'待政府核销',settled:'已结算',withdrawn:'已撤回'};
const nav={gov:{home:'政府首页',resources:'资源投放',review:'申请审核',ledger:'资金台账',forecast:'投放推演'},user:{home:'企业首页',market:'模型市场',requests:'我的申请',bills:'用量账单'},ops:{home:'运营总览',meter:'计量对账',economics:'经营测算'}};
const held=r=>['approved','active','clearing'].includes(r.stage);
const billed=r=>['active','clearing','settled'].includes(r.stage);
const ref=r=>'A-'+r.id,orderRef=r=>'TS-'+r.id;
const evidence=['最近四周业务量统计','试点上线计划及用量测算'];
function application(id,p,k,runs,stage='pending',fund='full'){
 return {id,p,k,runs,stage,fund,reserve:0,batches:[],evidence:-1,history:['企业提交采购需求']};
}
function initial(){
 const a=application(2001,0,0,300000);
 const b=application(2002,1,2,40000);
 const c=application(2003,2,3,200000);
 const used=application(1998,0,0,80000,'settled');used.reserve=28800;used.batches=[{runs:16000,cache:4000},{runs:16000,cache:0}];used.history.push('政府批准资助','企业确认采购','企业确认用量','政府核销完成');
 const diff=application(1999,1,2,40000,'active');diff.reserve=77760;diff.batches=[{runs:8000,cache:2000},{runs:8000,cache:0}];diff.extra=5600000;diff.history.push('政府批准资助，企业确认采购','服务商账单存在输出用量差异');
 return {version:1,rev:0,p:0,mode:'gov',ops:'home',osel:1999,whatIf:500,econ:{annual:120000,fixed:8000,perM:1},quality:94,latency:1800,cashLimit:10000,parent:0,gov:'home',user:'home',funds:[800000,15000],capacity:skus.map(s=>s.capacity*million),docs:[a,b,c,used,diff],gsel:2001,usel:2001,bsel:1998,lsel:0,issue:'quota',pack:0,append:100,pick:0,runs:300000,fund:'full',ev:0};
}
let state=initial();
const actor=()=>projects[state.p],region=()=>actor().city;
const own=()=>state.docs.filter(r=>r.p===state.p);
const local=()=>state.docs.filter(r=>projects[r.p].city===region()&&r.fund!=='none');
const latest=docs=>docs.slice().sort((a,b)=>b.id-a.id);
const visiblePacks=()=>skus.map((s,i)=>[i,s]).filter(([,s])=>s.city===region());
function budget(c,p=null){
 const docs=state.docs.filter(r=>projects[r.p].city===c&&(p===null||r.p===p));
 const used=docs.filter(r=>r.stage==='settled').reduce((n,r)=>n+totals(r).gov,0);
 const locked=docs.filter(held).reduce((n,r)=>n+r.reserve,0);
 const total=p===null?state.funds[c]:cities[c].cap;
 return {used,locked,total,free:total-used-locked};
}
function stock(k){return state.capacity[k]-state.docs.filter(r=>r.k===k).reduce((sum,r)=>sum+(held(r)?requested(r):r.stage==='settled'?totals(r).volume:0),0);}
function quote(r){
 const c=projects[r.p].city,fee=forecast(r,r.k),want=r.fund==='none'?0:subsidy(fee,c);
 const grant=Math.min(want,Math.max(0,budget(c).free),Math.max(0,budget(c,r.p).free));
 const hard=[];const s=skus[r.k];
 if(r.quality&&s.score[r.p]<r.quality)hard.push('样本通过率不足');
 if(r.latency&&s.latency>r.latency)hard.push('P95 延迟超限');
 if(r.cashLimit!=null&&fee-grant>r.cashLimit*100)hard.push('企业自付预算不足');
 const why=hard.slice();
 if(requested(r)>stock(r.k))why.push('服务商可售额度不足');
 if(r.fund==='full'&&grant<want)why.push('专项或本企业剩余资助不足');
 return {fee,want,grant,self:fee-grant,why,hard};
}
const section=(t,body,unit='')=>'<section><div class="section-head"><h3>'+t+'</h3><small>'+unit+'</small></div>'+body+'</section>';
const hdr=(k,t,s)=>pageHead(k,t,s);
const stats=items=>'<dl class="stats">'+items.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
const rows=items=>items.map(([k,v])=>'<div class="row"><span>'+k+'</span><b>'+v+'</b></div>').join('');
const tag=(t,w=false)=>'<span class="tag'+(w?' wait':'')+'">'+t+'</span>';
const badge=r=>tag(labels[r.stage],['pending','returned','clearing'].includes(r.stage));
const btn=(a,t,k='',primary=false,disabled=false)=>'<button type="button" class="btn'+(primary?' primary':'')+'" data-action="'+a+'" data-key="'+k+'"'+(disabled?' disabled':'')+'>'+t+'</button>';
const actions=(...a)=>'<div class="actions">'+a.join('')+'</div>';
const empty=t=>'<p class="empty">'+t+'</p>';
const note=(t,w=false)=>'<p class="note'+(w?' warn':'')+'">'+t+'</p>';
const sel=(n,label,opts,value)=>'<label>'+label+'<select name="'+n+'">'+opts.map(([k,t])=>'<option value="'+k+'"'+(String(k)===String(value)?' selected':'')+'>'+t+'</option>').join('')+'</select></label>';
const input=(n,label,v,max)=>'<label>'+label+'<input type="number" min="'+(['whatIf','annual','fixed','perM','cashLimit'].includes(n)?0:1)+'" max="'+max+'" step="1" required name="'+n+'" value="'+v+'"></label>';
const fields=(...items)=>'<div class="fields">'+items.join('')+'</div>';
const modeName={full:'要求足额资助',partial:'接受余额内资助',none:'企业全额自费'};
const skuName=k=>skus[k].vendor+' · '+skus[k].model;
const trail=r=>'<details><summary>办理记录（'+r.history.length+'）</summary><ol class="trail">'+r.history.map(h=>'<li>'+h+'</li>').join('')+'</ol></details>';
function resources(){
 const c=region(),f=budget(c),packs=visiblePacks();
 return hdr('政府 / 资源投放','资源与预算',cities[c].name+' · '+cities[c].fund)+stats([['本期专项预算',money(f.total)],['已核销资助',money(f.used)]])+
 rows([['支持比例 / 每企上限',cities[c].pct+'% / '+money(cities[c].cap)],['投放范围','本地参与试点企业']])+
 section('已发布额度',packs.map(([k,s])=>'<div class="row"><div><b>'+s.model+'</b><small>'+s.vendor+'</small></div><div><b>'+mt(stock(k))+' 可售</b><small>累计发布 '+mt(state.capacity[k])+'</small></div></div>').join(''),'M = 百万 Token')+
 section('追加投放',fields(sel('issue','追加类型',[['quota','模型服务额度'],['cash','专项资金']],state.issue),state.issue==='quota'?sel('pack','服务商与模型',packs.map(([k])=>[k,skuName(k)]),state.pack):'',input('append',state.issue==='quota'?'新增额度（百万 Token）':'新增资金（元）',state.append,100000))+
 actions(btn('issue','确认发布','',true)));
}
const focused=(docs,id)=>docs.find(r=>r.id===id)||latest(docs)[0];
function review(){
 const docs=local(),r=focused(docs,state.gsel);
 let body=hdr('政府 / 企业申请','申请审核','审核本地区企业的用量依据、资助金额和可用额度。');
 if(!r)return body+empty('暂无本地申请。');
 const q=quote(r),p=projects[r.p],t=totals(r);
 body+=fields(sel('gsel','本地申请',latest(docs).map(x=>[x.id,ref(x)+' · '+projects[x.p].firm+' · '+labels[x.stage]]),r.id))+
 section(ref(r)+' · '+p.firm,badge(r)+rows([['项目 / 任务数',p.name+' / '+num(r.runs)],['申请模型',skuName(r.k)],['预计用量',mt(requested(r))+' Token'],['预计服务费 / 申请类型',money(q.fee)+' / '+modeName[r.fund]],['已提交的用量依据',r.evidence<0?'企业项目用量申报':evidence[r.evidence]]]));
 if(r.stage==='pending'){
  body+=stats([['按政策计算资助',money(q.want)],['当前可预留',money(q.grant)]])+
  (q.why.length?note(q.why.join('、')+'。可调整本期投放，再重新审核。',true):'')+
  actions(btn('approve','批准并预留额度',r.id,true,!!q.why.length),btn('return','要求补充用量依据',r.id));
 }else if(r.stage==='returned'){body+=note('已通知企业补充用量依据，等待重新提交。',true);}
 else if(r.stage==='clearing'){body+=note('企业已确认用量，本单待核销 '+money(t.gov)+'。')+actions(btn('ledgerPick','查看核销明细',r.id,true));}
 else if(r.stage==='approved'){body+=note('已预留 '+money(r.reserve)+' 专项资金，等待企业确认采购。');}
 return body+trail(r);
}
function ledger(){
 const docs=latest(local().filter(r=>r.fund!=='none'&&['approved','active','clearing','settled'].includes(r.stage))),f=budget(region());
 const r=focused(docs,state.lsel);
 let body=hdr('政府 / 资金台账','资助核销','按企业和采购单核对已预留、应核销及已释放的资金。')+
 stats([['已预留资金',money(f.locked)],['已核销资金',money(f.used)]]);
 if(!r)return body+empty('当前没有已获批的资助记录。');
 const t=totals(r),closed=r.stage==='settled';
 body+=fields(sel('lsel','本地资助记录',docs.map(x=>[x.id,ref(x)+' · '+projects[x.p].firm+' · '+labels[x.stage]]),r.id))+
 section(projects[r.p].firm+' · '+ref(r),badge(r)+rows([['模型服务商',skuName(r.k)],['下单预留资助',money(r.reserve)],['已计量服务费',money(t.gross)],['按实核销资助',money(t.gov)],['企业承担',money(t.self)],['核销后释放资金',money(r.reserve-t.gov)]]));
 if(r.stage==='clearing')body+=note('企业已确认计量账单。核销后，未使用的模型额度和预留资金将回到本市资源池。')+actions(btn('settle','确认核销',r.id,true));
 else body+=note(closed?'本单已核销，企业可查看同一笔最终账单。':'等待企业完成采购并确认用量。');
 return body+trail(r);
}
function marketDraft(){return {p:state.p,k:state.pick,runs:state.runs,fund:state.fund,quality:state.quality,latency:state.latency,cashLimit:state.cashLimit};}
function vendorTable(d){
 const bids=visiblePacks().map(([k,s])=>{const q=quote({...d,k});return {k,s,q,unit:Math.round(q.self/(d.runs*s.score[d.p]/100)*1000)};}).sort((a,b)=>Number(!!a.q.why.length)-Number(!!b.q.why.length)||a.unit-b.unit);
 return table(['模型 / 服务商','测评通过率','P95 延迟','千项合格任务自付','匹配结果','报价'],bids.map(({k,s,q,unit})=>['<b>'+s.model+'</b><small>'+s.vendor+'</small>',s.score[d.p]+'%',s.latency/1000+' 秒',money(unit),q.why.length?tag(q.why[0],true):tag('满足条件'),btn('choose',k===d.k?'已选报价':'选择报价',k,k===d.k)]));
}
function market(){
 const d=marketDraft(),s=skus[d.k],q=quote(d),p=actor();
 return pageHead('企业端 / 模型市场','模型采购市场',p.firm+' · '+p.name+' · 按任务质量、响应时间和预算比较本地服务商。')+
 section('业务需求',fields(input('runs','预计业务任务数',d.runs,2000000),input('cashLimit','企业自付预算（元）',d.cashLimit,1000000),sel('fund','采购方式',Object.entries(modeName),d.fund))+
 fields(sel('quality','样本通过率下限',[90,94,96,98,99].map(x=>[x,x+'%']),d.quality),sel('latency','P95 延迟上限',[1000,1800,2500,4000].map(x=>[x,x/1000+' 秒']),d.latency)))+
 section('本地供应商比选','<div data-vendors>'+vendorTable(d)+'</div>','按每千项合格任务的预计自付成本排序')+
 section('采购报价 · '+s.vendor+' / '+s.model,rows([['输入 / 缓存输入 / 输出单价',s.input+' / '+s.cached+' / '+s.output+' 元每百万 Token'],['企业业务采样',p.eval[0]+' · 100 项样本']])+
 '<div data-estimate>'+estimate(d,q)+'</div>'+actions(btn('submit',d.fund==='none'?'确认自费采购':'提交采购申请','',true,Boolean(q.hard.length||(d.fund==='none'&&q.why.length)))));
}
function estimate(d,q){return stats([['预计服务费',money(q.fee)],['预计企业自付',money(q.self)]])+rows([['预计 Token 用量',mt(requested(d))],['预计资助（以审批为准）',money(q.grant)]])+(q.why.length?note(q.why.join('、')+'。可调整需求或等待追加投放。',true):'');}
function requests(){
 const docs=latest(own()),r=focused(docs,state.usel);
 let body=hdr('企业 / 我的申请','采购申请进度',actor().firm+' · 本企业申请记录');
 if(!r)return body+empty('还没有采购申请。')+actions(btn('uMarket','选择模型','',true));
 const q=quote(r);
 body+=fields(sel('usel','申请记录',docs.map(x=>[x.id,ref(x)+' · '+skus[x.k].model+' · '+labels[x.stage]]),r.id))+
 section(ref(r)+' · '+projects[r.p].name,badge(r)+rows([['模型与服务商',skuName(r.k)],['申请用量',mt(requested(r))+' Token'],['预计模型服务费',money(q.fee)],['资助方式',modeName[r.fund]]]));
 if(r.stage==='pending'){body+=note('已提交给'+cities[region()].name+'，等待审核。')+actions(btn('withdraw','撤回申请',r.id));}
 if(r.stage==='returned'){body+=note('政府要求补充本期任务量测算依据。',true)+fields(sel('ev','补充材料',evidence.map((e,i)=>[i,e]),state.ev))+actions(btn('resubmit','补件并重新提交',r.id,true),btn('withdraw','撤回申请',r.id));}
 if(r.stage==='approved'){body+=stats([['获批资助上限',money(r.reserve)],['足量使用预计自付',money(q.fee-r.reserve)]])+actions(btn('activate','确认采购并开通',r.id,true),btn('withdraw','放弃并释放额度',r.id));}
 if(billed(r))body+=actions(btn('bPick','查看用量与账单',r.id,true));
 return body+trail(r);
}
function bills(){
 const docs=latest(own().filter(billed)),r=focused(docs,state.bsel),p=actor();
 let body=hdr('企业 / 用量账单','项目用量与账单',p.firm+' · '+p.name);
 if(!r)return body+empty('采购开通后，可查看本项目用量和账单。')+actions(btn('uRequests','查看我的申请','',true));
 const t=totals(r);
 body+=fields(sel('bsel','本企业订单',docs.map(x=>[x.id,orderRef(x)+' · '+skus[x.k].model+' · '+labels[x.stage]]),r.id))+
 section(orderRef(r)+' · '+skus[r.k].model,badge(r)+stats([['实际模型服务费',money(t.gross)],['本企业自付',money(t.self)]])+rows([['输入 / 输出 Token',mt(t.input)+' / '+mt(t.output)],['其中缓存命中输入',mt(t.cached)],['政府资助承担',money(t.gov)],['已执行 / 采购任务',num(t.done)+' / '+num(r.runs)]]));
 if(r.extra)body+=note('服务商输出用量存在差异，平台正在复核账单。',true);
 if(r.stage==='settled'&&t.gov>0)body+=actions(btn('renew','发起自费续购',r.id));
 if(r.stage==='active')body+=actions(btn('usage','模拟业务调用',r.id,true,t.done>=r.runs),btn('confirm',r.fund==='none'?'确认自费账单':'确认用量并送核销',r.id,false,!t.done||!!r.extra));
 if(r.stage==='clearing')body+=note('已确认用量，等待地方专项核销。');
 if(r.stage==='settled')body+=note('本单已结算，未消耗的模型额度已释放。');
 return body+trail(r);
}
const icons={home:'layout-dashboard',resources:'layers-3',review:'clipboard-check',ledger:'wallet',market:'store',requests:'files',bills:'receipt-text',forecast:'sliders-horizontal',meter:'activity',economics:'chart-no-axes-combined'};
const roleLabel={gov:'政府端',user:'企业端',ops:'平台运营'};
const ic=name=>'<i class="icon" aria-hidden="true" style="--icon:url(assets/'+name+'.svg)"></i>';
function pageHead(context,title,subtitle,action=''){
 return '<div class="titlebar"><div><div class="crumb">'+context+'</div><h1>'+title+'</h1><p class="sub">'+subtitle+'</p></div>'+action+'</div>';
}
function kpis(items){return '<div class="kpis">'+items.map(([label,value,unit,icon],i)=>'<div class="kpi'+(!i?' emphasis':'')+'"><div class="kpi-label">'+ic(icon)+label+'</div><strong>'+value+'</strong><small>'+unit+'</small></div>').join('')+'</div>';}
function table(headers,data){return '<div class="table-wrap"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+data.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
function appTable(docs,role){
 return docs.length?table(['申请单号','企业 / 项目','目标模型','申请额度','状态','操作'],latest(docs).map(r=>[ref(r),'<b>'+projects[r.p].firm+'</b><small>'+projects[r.p].name+'</small>',skus[r.k].model,mt(requested(r)),badge(r),btn(role==='gov'?'gPick':role==='user'?'uPick':'opsInspect','查看详情',r.id)])):empty('当前没有记录。');
}
function chart(packs){
 const max=Math.max(...packs.map(([k])=>state.capacity[k]),1);
 return section('模型供给分布','<p class="plot-meta">各服务商发布的模型额度</p><div class="hbar-list">'+packs.map(([k,s])=>'<div class="bar-line"><div class="bar-name">'+s.vendor+'<small>'+s.model+'</small></div><div class="bar-track"><div class="bar-value" style="width:'+100*state.capacity[k]/max+'%"></div></div><b class="bar-num">'+num(state.capacity[k]/million)+'</b></div>').join('')+'</div>','单位 / 百万 Token');
}
function ring(title,values,total,center,caption,format){
 const colors=['#428b65','#a7d1ac','#d6bc88'];let cursor=0;
 const stops=values.map(([,v],i)=>{const start=cursor;cursor+=100*v/(total||1);return colors[i]+' '+start+'% '+cursor+'%';});
 return section(title,'<div class="ring-layout"><div class="ring" style="background:'+(total?'conic-gradient('+stops.join(',')+')':'#e6ede7')+'"><div class="ring-core"><strong>'+center+'</strong><small>'+caption+'</small></div></div><div class="legend">'+values.map(([label,v],i)=>'<div><i style="background:'+colors[i]+'"></i><span>'+label+'</span><b>'+format(v)+'</b></div>').join('')+'</div></div>');
}
function govDesk(){
 const c=region(),f=budget(c),docs=local(),packs=visiblePacks(),total=packs.reduce((n,[k])=>n+state.capacity[k],0),pending=docs.filter(r=>r.stage==='pending');
 return pageHead('政府端 / 专项总览','政府工作台',cities[c].name+' · '+cities[c].fund,btn('gResources',ic('plus')+' 追加投放','',true))+
 kpis([['专项可用资金',money(f.free),'本期预算 '+money(f.total),'wallet'],['已发布额度',(total/1e8).toLocaleString('zh-CN')+' 亿','Token · '+packs.length+' 项服务','layers-3'],['待审申请',pending.length+' 笔','来自本地试点企业','clipboard-list'],['已核销资助',money(f.used),'按实际用量结算','circle-check']])+
 '<div class="dashboard-grid">'+chart(packs)+ring('专项资金分布',[['可用',f.free],['预留',f.locked],['核销',f.used]],f.total,Math.round(100*f.free/f.total)+'%','可用比例',money)+'</div>'+
 section('本地采购申请',appTable(docs,'gov'),docs.length+' 笔申请');
}
function userDesk(){
 const docs=own(),orders=docs.filter(billed),recent=orders.filter(r=>r.stage==='settled'),t=recent.reduce((a,r)=>a+totals(r).self,0),used=orders.reduce((a,r)=>a+totals(r).volume,0);
 const p=actor(),profile=budget(region(),state.p);
 return pageHead('企业端 / 业务总览','企业工作台',p.firm+' · '+p.name,btn('uMarket',ic('plus')+' 发起采购','',true))+
 kpis([['已结算自付',money(t),'本期 '+recent.length+' 笔结算','wallet'],['已用额度',mt(used),'百万 Token · 输入及输出','activity'],['进行中订单',orders.filter(r=>r.stage==='active').length+' 笔','按项目归集调用','files'],['剩余资助上限',money(profile.free),'本企业本账期','landmark']])+
 '<div class="dashboard-grid">'+section('本地模型报价',table(['服务商','模型','输入 / 输出单价'],visiblePacks().map(([k,s])=>[s.vendor,s.model,s.input+' / '+s.output])),'元 / 百万 Token')+
 ring('本企业资助额度',[['剩余',profile.free],['预留',profile.locked],['核销',profile.used]],profile.total,Math.round(profile.free/profile.total*100)+'%','剩余比例',money)+'</div>'+section('我的采购申请',appTable(docs,'user'));
}
function projectionTable(c,extra){
 let cash=budget(c).free+extra*100;
 const firmLeft=projects.map((p,i)=>budget(p.city,i).free),stocks=skus.map((s,k)=>stock(k)),pending=state.docs.filter(r=>projects[r.p].city===c&&r.stage==='pending').sort((a,b)=>a.id-b.id),results=[];
 for(const r of pending){
  const fee=forecast(r,r.k),want=subsidy(fee,c),grant=Math.min(want,cash,firmLeft[r.p]),ok=stocks[r.k]>=requested(r)&&(r.fund==='partial'||grant===want)&&(r.cashLimit==null||fee-grant<=r.cashLimit*100);
  if(ok){cash-=grant;firmLeft[r.p]-=grant;stocks[r.k]-=requested(r);}
  results.push({id:r.id,ok,grant,self:ok?fee-grant:0});
 }
 return results;
}
function forecastDesk(){
 const c=region(),a=projectionTable(c,0),b=projectionTable(c,state.whatIf),eligible=b.filter(r=>r.ok);
 return pageHead('政府端 / 投放推演','预算投放推演',cities[c].name+' · 按已有申请的提交顺序，测算追加预算后可覆盖的企业需求。')+
 section('试算条件',fields(input('whatIf','拟追加专项预算（元）',state.whatIf,1000000))+btn('simulate','更新测算','',true))+
 stats([['当前可成交',a.filter(r=>r.ok).length+' 笔'],['追加后可成交',eligible.length+' 笔'],['企业预计投入',money(eligible.reduce((n,r)=>n+r.self,0))]])+
 section('逐笔测算',b.length?table(['申请','企业','当前条件','追加后','拟预留资助','企业预计自付'],b.map((r,i)=>[ref(r),projects[state.docs.find(x=>x.id===r.id).p].firm,a[i].ok?'可成交':'待追加',tag(r.ok?'可成交':'仍受限',!r.ok),r.ok?money(r.grant):'—',r.ok?money(r.self):'—'])):empty('当前地区没有待审采购申请。'));
}
function opsDesk(){
 const docs=state.docs,orders=docs.filter(billed),settled=orders.filter(r=>r.stage==='settled'),gmv=settled.reduce((n,r)=>n+totals(r).gross,0);
 return pageHead('平台运营 / 全站总览','运营工作台','跨地区查看模型资源、调用计量、差异账单和已结算交易。')+
 kpis([['已结算交易额',money(gmv),'模型服务商应收','wallet'],['累计用量',mt(orders.reduce((n,r)=>n+totals(r).volume,0)),'百万 Token','activity'],['待复核差异',orders.filter(r=>r.extra>0).length+' 笔','按回执追踪','scan-line'],['试点企业',projects.length+' 家',cities.length+' 个资源地区','building-2']])+
 section('地区资源池',table(['发布地区','专项预算','可用资金','已核销','已发布模型额度','待审申请'],cities.map((c,i)=>{const f=budget(i);return [c.name,money(f.total),money(f.free),money(f.used),mt(state.capacity.reduce((n,v,k)=>n+(skus[k].city===i?v:0),0)),docs.filter(r=>projects[r.p].city===i&&r.stage==='pending').length];})))+
 section('调用订单',table(['订单','企业','服务商 / 模型','已计量费','对账状态','操作'],latest(orders).map(r=>[orderRef(r),projects[r.p].firm,skuName(r.k),money(totals(r).gross),tag(r.extra?'存在差异':labels[r.stage],!!r.extra),btn('opsInspect','查看明细',r.id)])));
}
function meterDesk(){
 const docs=latest(state.docs.filter(billed)),r=focused(docs,state.osel);
 let body=pageHead('平台运营 / 计量对账','网关计量与账单核对','按批次回执归集输入、缓存输入和输出，核对服务商账单。');
 if(!r)return body+empty('暂无调用订单。');const t=totals(r),p=projects[r.p],s=skus[r.k],vendor=bill(s,t.input,t.cached,t.output+(r.extra||0)),last=r.batches.length;
 return body+fields(sel('osel','业务订单',docs.map(x=>[x.id,orderRef(x)+' · '+projects[x.p].firm+' · '+skus[x.k].model]),r.id))+
 stats([['网关计费',money(t.gross)],['服务商报账',money(vendor)],['账单差额',money(vendor-t.gross)],['去重回执',num(r.duplicates||0)+' 次']])+
 section('调用批次',last?table(['回执编号','任务数','输入 Token','其中缓存命中','输出 Token'],r.batches.map((b,i)=>[orderRef(r)+'-B'+String(i+1).padStart(2,'0'),num(b.runs),mt(b.runs*p.input),mt(b.cache*p.input),mt(b.runs*p.output)])):empty('等待企业录入首批调用。'))+
 section('对账处理',(r.extra?note('服务商重复上报最后一批输出 '+mt(r.extra)+' Token。差异处理完成后，企业才能确认用量。',true):note(r.corrected?'更正账单已与网关回执核对一致。':'网关用量与模拟服务商账单一致。'))+
 (r.stage==='active'&&last?actions(btn('replay','模拟重复回执',r.id),r.extra?(r.underReview?btn('fix','导入更正账单',r.id,true):btn('dispute','退回服务商复核',r.id,true)):btn('inject','导入有差异账单',r.id)):''))+trail(r);
}
function economyDesk(){
 const e=state.econ,orders=state.docs.filter(billed),eligible=new Set(orders.filter(r=>r.stage==='settled'&&totals(r).gov>0).map(r=>r.p)),renewed=new Set(orders.filter(r=>r.stage==='settled'&&r.parent&&totals(r).self>0&&state.docs.some(o=>o.id===r.parent&&totals(o).gov>0)).map(r=>r.p));
 const used=orders.reduce((n,r)=>n+totals(r).volume,0),monthly=e.annual*100/12,cost=e.fixed*100+used/1e6*e.perM*100;
 return pageHead('平台运营 / 经营测算','平台经营测算','模型交易额与平台服务收入分别核算。')+
 section('园区服务合同',fields(input('annual','年度服务合同（元）',e.annual,10000000),input('fixed','每月固定成本（元）',e.fixed,1000000),input('perM','网关成本（元 / 百万 Token）',e.perM,10000))+btn('recalc','更新测算','',true))+
 kpis([['按月摊算收入',money(Math.round(monthly)),'园区年度服务合同','wallet'],['本期模拟成本',money(Math.round(cost)),'固定成本及网关成本','activity'],['本期贡献',money(Math.round(monthly-cost)),'未计税费和获客投入','chart-no-axes-combined'],['自费续购企业',renewed.size+' 家','已结算获资助企业 '+eligible.size+' 家','building-2']]);
}
const pages={gov:{home:govDesk,resources,review,ledger,forecast:forecastDesk},user:{home:userDesk,market,requests,bills},ops:{home:opsDesk,meter:meterDesk,economics:economyDesk}};
const storageKey='token-station-desktop-v1';
let toastTimer;
function render(message=''){
 const role=state.mode,screen=state[role],org=role==='gov'?cities[region()].name+'专项办':role==='user'?actor().firm:'Token 站运营中心';
 root.dataset.role=role;
 root.querySelector('#avatar').textContent=org[0];
 root.querySelector('#organization').innerHTML='<span class="org-icon">'+ic(role==='gov'?'landmark':role==='user'?'building-2':'network')+'</span><div><b class="org-title">'+org+'</b><span class="org-en">'+(role==='gov'?'Government':role==='user'?'Enterprise':'Operations')+'</span></div>';
 const picker=root.querySelector('[name=pair]');
 picker.innerHTML=(role==='gov'?cities.map((c,i)=>[projects.findIndex(p=>p.city===i),c.name+'政府']):role==='user'?projects.map((p,i)=>[i,p.firm]):[[state.p,'平台运营员']]).map(([i,label])=>'<option value="'+i+'">'+label+'</option>').join('');
 picker.value=role==='gov'?projects.findIndex(p=>p.city===region()):state.p;
 root.querySelectorAll('[data-role]').forEach(el=>{if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',String(el.dataset.role===role));});
 root.querySelector('#navigation').innerHTML=Object.entries(nav[role]).map(([key,label])=>'<button type="button" data-page="'+key+'"'+(key===screen?' aria-current="page"':'')+'>'+ic(icons[key])+label+'</button>').join('');
 const page=root.querySelector('#page');page.dataset.side=role;page.innerHTML=pages[role][screen]();
 const route='#/'+role+'/'+screen;if(location.hash!==route)history.replaceState(null,'',route);
 document.title=nav[role][screen]+' · Token 站';
 const toast=root.querySelector('#toast');toast.textContent=message;clearTimeout(toastTimer);if(message)toastTimer=setTimeout(()=>{toast.textContent='';},5500);
}
function persist(){state.rev++;try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}}
function save(msg=''){render(msg);persist();}
function readRoute(){
 const [role,page]=location.hash.slice(2).split('/');
 if(Object.hasOwn(nav,role)&&Object.hasOwn(nav[role],page)){state.mode=role;state[role]=page;}
}
function openRoute(role,page){
 if(!pages[role]||!Object.hasOwn(pages[role],page))return;
 history.pushState(null,'','#/'+role+'/'+page);state.mode=role;state[role]=page;save();window.scrollTo(0,0);
}
window.addEventListener('popstate',()=>{readRoute();render();});
function setActor(p){
 state.p=p;state.parent=0;state.quality=projects[p].quality;state.latency=projects[p].latency;const pack=visiblePacks()[0][0];state.pick=state.pack=pack;state.runs=actor().runs;state.fund='full';state.ev=0;state.usel=latest(own())[0]?.id??0;state.gsel=state.usel;state.bsel=latest(own().filter(billed))[0]?.id??0;state.lsel=0;state.gov=state.user='home';
}
function updateEstimate(){
 const d=marketDraft(),q=quote(d),area=root.querySelector('[data-estimate]');
 if(!area)return;
 area.innerHTML=estimate(d,q);root.querySelector('[data-vendors]').innerHTML=vendorTable(d);
 const submit=root.querySelector('[data-action=submit]');
 submit.textContent=d.fund==='none'?'确认自费采购':'提交采购申请';
 submit.disabled=Boolean(q.hard.length||(d.fund==='none'&&q.why.length));
}
root.addEventListener('input',event=>{
 const el=event.target;
 if(['runs','cashLimit'].includes(el.name)&&el.validity.valid&&state.mode==='user'&&state.user==='market'){state[el.name]=Number(el.value);updateEstimate();}
 if(el.name==='append'&&el.validity.valid&&state.gov==='resources')state.append=Number(el.value);
});
root.addEventListener('change',event=>{
 const el=event.target,n=el.name,x=el.value,side=state.mode;
 if(n==='osel'&&side==='ops'){state.osel=Number(x);save();return;}
 if(['quality','latency'].includes(n)&&side==='user'){state[n]=Number(x);save();return;}
 if(n==='pair'){setActor(Number(x));save();return;}
 if(side==='gov'){
  if(n==='issue'){state.issue=x;state.append=x==='quota'?100:500;save();return;}
  if(['gsel','pack','lsel'].includes(n)){state[n]=Number(x);save();return;}
  if(n==='append'&&el.validity.valid){state.append=Number(x);persist();return;}
 }
 if(side==='user'){
  if(['usel','bsel'].includes(n)){state[n]=Number(x);save();return;}
  if(n==='ev'){state.ev=Number(x);persist();return;}
  if(n==='fund'){state.fund=x;updateEstimate();persist();return;}
  if(['cashLimit','runs'].includes(n)&&el.validity.valid){state[n]=Number(x);updateEstimate();persist();}
 }
});
const actionsBySide={gov:new Set(['simulate','gPick','gResources','gLedger','issue','approve','return','ledgerPick','settle']),user:new Set(['renew','uPick','bPick','uMarket','uRequests','choose','submit','withdraw','resubmit','activate','usage','confirm']),ops:new Set(['opsInspect','dispute','fix','inject','replay','recalc'])};
root.addEventListener('click',event=>{
 const el=event.target.closest('button');if(!el||el.disabled)return;
 if(el.dataset.role){openRoute(el.dataset.role,state[el.dataset.role]);return;}
 const side=state.mode;if(!side)return;
 if(el.dataset.page){if(Object.hasOwn(nav[side],el.dataset.page))openRoute(side,el.dataset.page);return;}
 const action=el.dataset.action,id=Number(el.dataset.key);if(!actionsBySide[side].has(action))return;
 const r=(side==='gov'?local():side==='ops'?state.docs:own()).find(x=>x.id===id);
 let msg='';
 switch(action){
 case 'simulate':{const e=root.querySelector('[name=whatIf]');if(!e.reportValidity())return;state.whatIf=Number(e.value);break;}
 case 'opsInspect':if(!r||!billed(r))return;state.osel=r.id;state.ops='meter';break;
 case 'recalc':for(const key of ['annual','fixed','perM']){const e=root.querySelector('[name='+key+']');if(!e.reportValidity())return;}for(const key of ['annual','fixed','perM'])state.econ[key]=Number(root.querySelector('[name='+key+']').value);break;
 case 'inject':if(!r||r.stage!=='active'||r.extra||!r.batches.length)return;r.extra=r.batches.at(-1).runs*projects[r.p].output;r.history.push('检测到末批输出重复上报');break;
 case 'dispute':if(!r?.extra||r.underReview||r.stage!=='active')return;r.underReview=true;r.history.push('已提交服务商复核');break;
 case 'fix':if(!r?.extra||!r.underReview||r.stage!=='active')return;r.underReview=false;r.extra=0;r.corrected=true;r.history.push('已导入更正账单，输出用量与网关一致');break;
 case 'replay':if(!r||r.stage!=='active'||!r.batches.length)return;r.duplicates=(r.duplicates||0)+1;msg='回执编号已存在，未重复计费。';break;
 case 'renew':if(!r||r.stage!=='settled'||!totals(r).gov)return;state.quality=r.quality??projects[r.p].quality;state.latency=r.latency??projects[r.p].latency;state.cashLimit=r.cashLimit??10000;state.parent=r.id;state.pick=r.k;state.runs=r.runs;state.fund='none';state.user='market';break;

 case 'gPick':if(!r)return;state.gov='review';state.gsel=id;break;
 case 'uPick':if(!r)return;state.user='requests';state.usel=id;break;
 case 'bPick':if(!r||!billed(r))return;state.user='bills';state.bsel=id;break;
 case 'ledgerPick':if(!r)return;state.gov='ledger';state.lsel=id;break;
 case 'gResources':state.gov='resources';break;
 case 'gLedger':state.gov='ledger';break;
 case 'uMarket':state.user='market';break;
 case 'uRequests':state.user='requests';break;
 case 'choose':if(skus[id]?.city!==region())return;state.pick=id;break;
 case 'issue':{
  const field=root.querySelector('[data-side=gov] [name=append]');if(!field||!field.reportValidity())return;
  const n=Number(field.value);
  if(state.issue==='cash'){state.funds[region()]+=n*100;msg='政府端已追加 '+money(n*100)+' 专项预算。';}
  else{if(skus[state.pack].city!==region())return;state.capacity[state.pack]+=n*million;msg='已追加 '+n+' M Token，企业模型市场的可售额度已更新。';}break;
 }
 case 'submit':{
  const field=root.querySelector('[data-side=user] [name=runs]');if(!field||!field.reportValidity()||skus[state.pick].city!==region())return;
  const next=application(1+Math.max(2000,...state.docs.map(d=>d.id)),state.p,state.pick,Number(field.value),'pending',state.fund);
  const budgetInput=root.querySelector('[name=cashLimit]');if(!budgetInput.reportValidity())return;next.quality=state.quality;next.latency=state.latency;next.cashLimit=Number(budgetInput.value);
  const q=quote(next);if(q.hard.length||(next.fund==='none'&&q.why.length)){save(q.why.join('、'));return;}
  if(next.fund==='none'&&state.parent){next.parent=state.parent;state.parent=0;}
  state.docs.push(next);state.usel=next.id;if(next.fund!=='none')state.gsel=next.id;
  if(next.fund==='none'){next.stage='active';next.history=['企业确认全额自费采购'];state.user='bills';state.bsel=next.id;msg='已生成自费订单 '+orderRef(next)+'。';}
  else{state.user='requests';msg=ref(next)+' 已进入'+cities[region()].name+'的审核队列。';}
  break;
 }
 case 'approve':{
  if(!r||r.stage!=='pending'||r.fund==='none')return;const q=quote(r);if(q.why.length){save(q.why.join('、'));return;}
  r.reserve=q.grant;r.stage='approved';r.history.push('政府批准并预留 '+money(q.grant)+' 资助');msg=ref(r)+' 已批准，企业可确认采购。';break;
 }
 case 'return':if(!r||r.stage!=='pending')return;r.stage='returned';r.history.push('政府要求补充本期任务量测算依据');msg=ref(r)+' 的补件意见已同步到企业端。';break;
 case 'withdraw':if(!r||!['pending','returned','approved'].includes(r.stage))return;r.stage='withdrawn';r.history.push('企业撤回，解除相关预留');msg=ref(r)+' 已撤回。';break;
 case 'resubmit':if(!r||r.stage!=='returned')return;r.evidence=state.ev;r.stage='pending';r.history.push('企业补交'+evidence[state.ev]);msg='材料已提交，政府端可继续审核 '+ref(r)+'。';break;
 case 'activate':if(!r||r.stage!=='approved')return;r.stage='active';r.history.push('企业确认采购，订单开通');state.user='bills';state.bsel=r.id;msg=orderRef(r)+' 已开通。';break;
 case 'usage':{
  if(!r||r.stage!=='active')return;const done=totals(r).done,count=Math.min(r.runs-done,Math.ceil(r.runs/5));if(count<1)return;
  r.batches.push({runs:count,cache:Math.floor(count/4)});msg='已收到模拟服务商回执，本批完成 '+num(count)+' 项任务。';break;
 }
 case 'confirm':if(!r||r.stage!=='active'||!totals(r).done||r.extra)return;
  if(r.fund==='none'){r.stage='settled';r.history.push('企业确认自费账单并结算');msg='自费订单已结算。';}
  else{r.stage='clearing';r.history.push('企业确认用量，账单送政府核销');state.lsel=r.id;msg=orderRef(r)+' 待政府核销。';}break;
 case 'settle':if(!r||r.stage!=='clearing'||r.fund==='none')return;r.stage='settled';r.history.push('政府按实际用量核销 '+money(totals(r).gov)+'，释放剩余额度');msg=orderRef(r)+' 已核销，两端账单已同步。';break;
 default:return;
 }
 save(msg);
});
try{
 const prior=JSON.parse(localStorage.getItem(storageKey)||'null');
 if(prior?.version===1&&Array.isArray(prior.docs)&&Object.hasOwn(nav,prior.mode)&&projects[prior.p]&&['gov','user','ops'].every(role=>Object.hasOwn(nav[role],prior[role])))state=prior;
}catch{}
readRoute();render();
})();

'use strict';
const $=id=>document.getElementById(id), D=window.STUDY;
const games=Object.entries(D.games), genres=[...new Set(games.map(([,v])=>v[1]))];
const cells=D.cells.map(([id,lang,bin,n,pos,first,last])=>({id:String(id),game:D.games[id][0],genre:D.games[id][1],lang,bin,n,pos,first,last}));
const num=n=>n.toLocaleString('en-US'),pct=x=>Number.isFinite(x)?(100*x).toFixed(1)+'%':'—';
const pp=x=>(x>0?'+':'')+(100*x).toFixed(1)+' 个百分点';
const total=a=>{let n=0,p=0;for(const x of a){n+=x.n;p+=x.pos}return {n,p,r:p/n}};
const palette=['#59edcf','#82aaff','#b59bff','#ffc685'];
const charts={};
function scene(){
 const c=$('sky').getContext('2d');
 let seed=73;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
 const gradient=c.createLinearGradient(0,0,0,85);
 ['#101d41','#28356a','#4f609c','#77c6cc','#254979'].forEach((v,i)=>gradient.addColorStop(i/4,v));
 rect(0,0,620,95,gradient);
 for(let i=0;i<200;i++)rect(620*rand(),rand()*53,1,1,'rgba(211,255,249,'+rand()+')');
 for(let i=1;i<6;i++){let x=250+rand()*330,y=rand()*29+4;rect(x-1,y,3,1,'#bcfff9');rect(x,y-1,1,3,'#bcfff9')}
 for(let y=-13;y<=13;y++){let x=Math.floor(Math.sqrt(169-y*y));rect(480-x,30+y,x*2+1,1,'#baffed')}
 for(let i=0;i<28;i++)rect(320+rand()*265,29+rand()*20,8+Math.floor(rand()*42),1,'#8fb9d96b');
 function ridge(pts,color,stop){
  for(let i=1;i<pts.length;i++){
   const [x,y]=pts[i-1],[u,v]=pts[i];
   for(let j=x;j<u;j++){let t=Math.round(y+(j-x)*(v-y)/(u-x)+rand()*2);rect(j,t,1,stop-t,color)}
  }
 }
 ridge([[0,54],[297,41],[354,58],[392,31],[409,44],[424,40],[460,63],[484,56],[503,48],[515,50],[549,22],[567,30],[608,12],[620,17]],'#344e81',73);
 ridge([[0,41],[356,38],[384,53],[408,48],[455,68],[482,65],[510,59],[549,42],[570,46],[620,21]],'#203861',73);
 for(let i=0;i<130;i++)rect(330+rand()*260,73+rand()*21,Math.ceil(rand()*14),1,'#6eafc593');
 for(let i=0;i<35;i++)rect(474+rand()*16-rand()*12,73+rand()*20,Math.ceil(rand()*7),1,'#abefdb96');
 function tree(x,y,h,color){
  rect(x,y-h,1,h,color);
  for(let i=2;i<h*.85;i++){let w=Math.floor(i*.23*(1-(i%4)*.13));rect(x-w,y-h+i,2*w+1,1,color)}
 }
 const ink='#0b1c36';
 ridge([[0,40],[294,45],[341,66],[370,61],[392,69],[434,81],[454,95],[492,95],[530,79],[564,68],[620,55]],ink,95);
 for(let i=0;i<100;i++){let x=rand()*162;tree(x+240,40+x*.2,6+rand()*18,ink)}
 for(let i=0;i<70;i++){let x=rand()*77;tree(x+544,80-x*.26,6+rand()*27,ink)}
 for(let x of [330,360,579,606])tree(x,77,30+rand()*29,'#08172c');
 // A small lookout on the near shore
 rect(532,55,2,26,ink);rect(543,55,2,26,ink);rect(528,55,21,2,ink);rect(531,48,15,7,ink);
 for(let i=0;i<6;i++)rect(538-2*i,42+i,1+4*i,1,ink);
 for(let i=0;i<3;i++)rect(532+i*5,49,3,4,'#ffc594');
 rect(541,33,1,12,ink);rect(541,32,1,1,'#ffbd97');
 for(let i=0;i<12;i++){rect(533+i,58+i,1,2,ink);rect(544-i,58+i,1,2,ink)}
}
scene();
const pages={
 overview:['01   /   PLAYTIME','玩得越久，越愿意推荐吗？','用 '+num(D.n)+' 条 Steam 评论，观察发评时长、游戏类型与推荐倾向的关系。'],
 matrix:['02   /   LANGUAGES','同一类型，不同语种的玩家怎么评？','对比八种评论语言标签，查看每一格背后的样本量和时长分布。'],
 lab:['03   /   MODEL LAB','换一款游戏，模型还能读懂评论吗？','对比随机留出与整款游戏留出，检验模型对新游戏的适应能力。'],
 themes:['04   /   REVIEW TOPICS','玩了上千小时，为什么还给差评？','对照四组评论，看看玩家聊到哪些相同话题，又在哪些方面出现分歧。'],
 method:['05   /   METHODOLOGY','从一条评论到一个结论','了解数据来源、样本筛选、建模步骤和结果的适用范围。']
};
let page,subset;
function options(id,all,items){$(id).replaceChildren(new Option(all,''),...items.map(x=>new Option(x,x)))}
options('genre','全部类型',genres);options('lang','全部语种',D.langs);
function gameOptions(){options('game','全部游戏',games.filter(([,v])=>!$('genre').value||v[1]===$('genre').value).map(([,v])=>v[0]))}
gameOptions();
function navigate(){
 page=location.hash.slice(1);if(!Object.hasOwn(pages,page))page='overview';
 for(const key in pages)$(key).hidden=page!==key;
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+page));
 ['eyebrow','title','intro'].forEach((id,i)=>$(id).textContent=pages[page][i]);
 $('controls').hidden=!['overview','matrix'].includes(page);
 window.scrollTo(0,0);refresh();
}
function refresh(){
 subset=cells.filter(x=>['game','lang','genre'].every(k=>!$(k).value||$(k).value===x[k]));
 const dates=subset.flatMap(x=>[x.first,x.last]).sort();
 $('scope').textContent=$('controls').hidden?'':dates.length?dates[0]+' — '+dates.at(-1)+'　·　'+num(total(subset).n)+' 条评论　·　按发评时间统计（UTC）':'该组合没有评论，请调整筛选。';
 if(page==='overview'){stats();trend('trend',subset);rank()}
 if(page==='matrix')matrix();
 if(page==='lab')lab();if(page==='themes')showThemes();
}
function stats(){
 const a=total(subset),long=total(subset.filter(x=>x.bin>=6));
 const paths=['M4 4h16v13H9l-5 4z M8 9h8M8 13h5','M7 21H3V10h4v11l12-1 2-10h-7l1-6-3-2-5 8','M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M12 7v6l4 2','M3 3h18v13H9l-6 5z M12 6v4M12 13v1'];
 $('stats').innerHTML=[['有效评论',num(a.n)],['样本好评率',pct(a.r)],['满 100 小时的评论',num(long.n)],['满 100 小时的差评率',pct((long.n-long.p)/long.n)]].map(([k,v],i)=>'<div class="stat"><div class="icon" style="color:'+palette[i]+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+paths[i]+'"/></svg></div><div>'+k+'<strong>'+v+'</strong></div></div>').join('');
}
function interval({n,r}){
 if(!n)return '—';
 const z=1.96,q=z*z/n,center=(r+q/2)/(1+q),e=z*Math.sqrt((r*(1-r)+q/4)/n)/(1+q);
 return pct(center-e)+' – '+pct(center+e);
}
function trend(id,rows){
 if(id==='detail')currentDetail=rows;
 const g=charts[id]??=echarts.init($(id),null,{renderer:'svg'});g.resize();
 const points=D.labels.map((_,i)=>total(rows.filter(x=>x.bin===i)));
 const axis={axisLine:{show:false},axisTick:{show:false},axisLabel:{color:'#9cafc7',fontSize:11},splitLine:{lineStyle:{color:'#26364c',type:'dashed'}}};
 const mobile=$(id).clientWidth<550;
 g.setOption({animation:false,grid:{left:45,right:48,top:26,bottom:mobile?53:34},
 tooltip:{trigger:'axis',backgroundColor:'#0b1627',borderColor:'#324762',textStyle:{color:'#f0faff'},confine:true,
 formatter:items=>{const i=items[0].dataIndex,a=points[i];return D.labels[i]+' 小时<br>好评率　'+pct(a.r)+'<br>推荐　'+num(a.p)+' / '+num(a.n)+'<br>95% 区间　'+interval(a)+(a.n<30?'<br>样本较少，谨慎解读':'')}},
 xAxis:{...axis,type:'category',data:D.labels,splitLine:{show:false},axisLabel:{...axis.axisLabel,interval:0,rotate:mobile?43:0,margin:14}},
 yAxis:[{...axis,type:'value',min:0,max:100,interval:20,axisLabel:{...axis.axisLabel,formatter:'{value}%'}},
 {...axis,type:'value',min:0,minInterval:1,splitLine:{show:false},axisLabel:{...axis.axisLabel,formatter:n=>n>=1000?+(n/1000).toFixed(1)+'k':n}}],
 series:[{type:'bar',yAxisIndex:1,data:points.map(a=>a.n),barWidth:'46%',itemStyle:{borderRadius:[5,5,0,0],color:new echarts.graphic.LinearGradient(0,0,0,1,[{offset:0,color:'#4373ad'},{offset:1,color:'#213957'}])}},
 {type:'line',data:points.map(a=>a.n?a.r*100:null),symbol:'circle',symbolSize:8,lineStyle:{width:3},itemStyle:{color:'#59edcf',borderWidth:2,borderColor:'#102634'}}]},true)
}
function groups(list,k){return [...new Set(list.map(x=>x[k]))]}
function rank(){
 const k=$('rankBy').value;
 $('rank').innerHTML=groups(subset,k).map(name=>({name,...total(subset.filter(x=>x[k]===name))})).sort((a,b)=>b.r-a.r).map(({name,n,r},i)=>'<div><div class="row"><div>'+name+'<span>'+num(n)+' 条'+(n<30?'＊':'')+'</span></div><strong>'+pct(r)+'</strong></div><div class="track"><div style="width:'+100*r+'%;background:'+palette[i%4]+'"></div></div></div>').join('')||'暂无数据';
 $('rank').scrollTop=0;
}
function matrix(){
 const key=$('matrixBy').value, langs=D.langs.filter(l=>!$('lang').value||$('lang').value===l),items=[];
 $('heat').innerHTML='<table><tr><th>分组</th>'+langs.map(l=>'<th>'+l+'</th>').join('')+'</tr>'+groups(subset,key).map(k=>'<tr><td>'+k+'</td>'+langs.map(l=>{
 const arr=subset.filter(x=>x[key]===k&&x.lang===l),a=total(arr);
 if(!a.n)return '<td>—</td>';
 const j=items.push([k,l,arr])-1,t=Math.max(0,(a.r-.5)*2);
 return '<td><button data-i="'+j+'" style="background:hsl('+(225-55*t)+' 52% '+(23+t*16)+'%)">'+pct(a.r)+(a.n<30?'＊':'')+'<small>'+num(a.n)+' 条</small></button></td>'}).join('')+'</tr>').join('')+'</table>';
 const buttons=$('heat').querySelectorAll('button');
 buttons.forEach(el=>el.onclick=()=>{buttons.forEach(a=>a.classList.remove('chosen'));el.classList.add('chosen');const [k,l,arr]=items[el.dataset.i];$('cellTitle').textContent=k+' · '+l+' 的时长与好评率';trend('detail',arr)});
 if(buttons.length)buttons[0].onclick();else{$('cellTitle').textContent='暂无数据';trend('detail',[])}
}


function calc(which){
 return groups(D.metrics,'model').map(model=>{
   const a=D.metrics.filter(x=>x.model===model&&(which==='跨游戏均值'?x.split.startsWith('跨游戏'):x.split===which));
   return [model,...['accuracy','f1','neg_recall','auc'].map(k=>a.reduce((s,x)=>s+x[k],0)/a.length)]
 })
}
function lab(){
 const which=$('split').value, rows=calc(which), top=Math.max(...rows.map(r=>r[2]));
 $('scores').innerHTML='<table><tr><th>模型</th><th>准确率</th><th>宏 F1</th><th>差评召回</th><th>AUC</th></tr>'+rows.map(([m,a,f,n,u])=>'<tr><td>'+m+'</td><td>'+pct(a)+'</td><td style="color:'+(f===top?'#59edcf':'inherit')+'">'+f.toFixed(3)+'</td><td>'+pct(n)+'</td><td>'+u.toFixed(3)+'</td></tr>').join('')+'</table>';
 $('test').textContent=which==='新类型'?'原有 12 款游戏训练，新增 18 款游戏测试。六种新增玩法均未参与训练。':which==='跨游戏均值'?'三轮测试各留出十款游戏，指标按轮取算术平均。':which==='随机'?'按推荐标签分层，80% 训练，20% 测试。':'本轮未参与训练的游戏有 '+D.folds[Number(which.at(-1))-1].join('、')+'。';
 const r=calc('随机')[2],t=calc('跨游戏均值')[2],mix=calc('跨游戏均值')[4];
 $('labnote').innerHTML='<h2>游戏换了，表现变了多少？</h2><p>文本逻辑回归的宏 F1 从随机切分的 '+r[2].toFixed(3)+' 变为跨游戏的 '+t[2].toFixed(3)+'。加入时长、语种和类型后，跨游戏宏 F1 为 '+mix[2].toFixed(3)+'。不同切分的训练规模也有差异，分数变化不能完全归因于游戏差异。</p><p>样本中有 '+num(D.unique)+' 条去重文本，其中 '+num(D.negative)+' 条为不推荐。多数类模型把所有评论都判为好评，因此无法识别差评。</p>';
 const novel=calc('新类型'),info=D.metrics.find(x=>x.split==='新类型');
 $('labnote').innerHTML+='<h2>原模型能迁移到六种新玩法吗？</h2><p>仅用原来四类游戏的 '+num(info.train)+' 条文本训练，排除与训练集重复的文本后，在 '+num(info.test)+' 条新增评论上测试。文本 LR 宏 F1 为 '+novel[2][2].toFixed(3)+'，融合 LR 为 '+novel[4][2].toFixed(3)+'。新类型在独热编码中对应全零向量。训练规模和测试集的好评比例也会影响分数。</p>';
 predict();
}
function predict(){
 const s=Array.from($('input').value.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim()).slice(0,500),count=new Map();
 for(let i=0;i<s.length;i++)for(let n=1;n<=3&&i+n<=s.length;n++){
 const k=s.slice(i,i+n).join('');if(Object.hasOwn(MODEL.vocab,k))count.set(k,(count.get(k)||0)+1)}
 let sum=0,norm=0;
 for(const [k,c] of count){const [idf,w]=MODEL.vocab[k],x=idf*(1+Math.log(c));sum+=w*x;norm+=x*x}
 const z=MODEL.bias+sum/Math.sqrt(norm);
 $('prediction').textContent=norm?(z>=0?'倾向推荐':'倾向不推荐')+'　·　决策分值 '+z.toFixed(3):'等待可识别的文字';
}
function notes(){
 const c=D.contrast;
 $('match').innerHTML='<h2>每条评论等权和每个组合等权，结论一致吗？</h2><p>固定使用全样本，比较不足 10 小时与至少 50 小时两组。以下结果不随上方筛选变化。</p><div class="grid">'+[c.raw,c.pooled,c.matched].map(([a,b],i)=>'<div class="note">'+['① 全部样本，按评论等权','② 合格组合，按评论等权','③ 合格组合，按组合等权'][i]+'<strong>'+pct(a)+' → '+pct(b)+'</strong>长时组减去短时组　'+pp(b-a)+'</div>').join('')+'</div><p>两侧各有至少 10 条评论的 '+c.groups+' 个组合中，长时组好评率更高的有 '+c.up+' 个，更低的有 '+c.down+' 个。从①到②只改变纳入的样本，从②到③只改变权重。不能据此推断延长游玩时间会改变评价。</p>';
 $('notes').innerHTML='<h2>样本如何产生</h2><p>从 Steam GetAppReviews 按发评时间倒序抽取 2025-12-12 至 2026-12-11（UTC）的公开评论。每款游戏每个语种最多 300 条，前 24 款使用 Steam 购买来源，新增竞技射击和撤离射击使用全部购买来源以覆盖免费游戏。两批均使用默认离题过滤，来源不同可能影响比较。游戏热度不同，实际覆盖时段也不同。核对语种、时间并在组内按评论 ID 去重后共 '+num(D.raw)+' 条，其中 '+num(D.n)+' 条具备有效时长。未保存账号 ID。</p><h2>分组与指标</h2><p>好评率为选择推荐的评论数除以该组评论总数。百小时指发评时已玩满 100 小时。评论语种由平台标记，地区化语言版本不能替代地理位置。样本按游戏与语种配额抽取，不能推算全站好评率。区间只反映二项抽样近似下的波动，不涵盖选样偏差。</p>'+genres.map(k=>'<p>'+k+'　'+games.filter(([,v])=>v[1]===k).map(([,v])=>v[0]).join('、')+'</p>').join('')+'<p>十种类型按主要玩法人工归组，游戏可能跨类型。每类只有三款游戏，单款作品的评价可能主导组间差异。</p><h2>文本与模型</h2><p>文本经过 NFKC 规范化、转小写、合并空白、截取前 500 字符，保留包含文字、数字或下划线的 '+num(D.usable)+' 条。相同文本仅保留最早一条，得到 '+num(D.unique)+' 条。训练集内拟合 1–3 字符 TF-IDF，最多 35,000 维。结构化模型使用对数时长标准化及语种、类型独热编码。LR 为逻辑回归，SVM 为线性支持向量机，两者均采用类别平衡权重。</p><h2>如何理解结论</h2><p>目标是复现玩家的推荐选择。愿意长期游玩或主动评价的玩家本身就有选择性。跨游戏测试没有隔离同一作者，也没有预测未来版本的表现。所有推断限于本次评论样本。</p>';
}
$('download').onclick=()=>{
 const csv=['游戏,类型,语种,时长区间(小时),评论数,推荐数,好评率,最早日期,最晚日期',...subset.map(x=>[x.game,x.genre,x.lang,D.labels[x.bin]+' h',x.n,x.pos,pct(x.pos/x.n),x.first,x.last].join(','))].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='Steam-分组评论.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
};
$('genre').onchange=()=>{gameOptions();refresh()};
$('game').onchange=$('lang').onchange=refresh;
$('rankBy').onchange=rank;$('matrixBy').onchange=matrix;
$('reset').onclick=()=>{for(const id of ['genre','game','lang','rankBy','matrixBy'])$(id).selectedIndex=0;gameOptions();refresh()};
$('split').onchange=lab;$('input').oninput=predict;
document.querySelectorAll('.examples button').forEach(btn=>btn.onclick=()=>{$('input').value=btn.dataset.case||btn.textContent;predict()});
window.addEventListener('hashchange',navigate);
window.addEventListener('resize',()=>{for(const k in charts)if($(k).clientWidth)trend(k,k==='trend'?subset:currentDetail)});
let currentDetail=[];
notes();robustness();navigate();
function robustness(){
 const box=$('robust');
 box.innerHTML='<div class="row"><h2>扩样复验 · 换一批游戏，结论还成立吗？</h2><label>每组两侧至少<select id="minimum">'+[10,15,20,30].map(n=>'<option value="'+n+'">'+n+' 条</option>').join('')+'</select></label></div><p>比较发评不足 10 小时和至少 50 小时的玩家。仅保留两侧样本都达到门槛的游戏与语种组合，在同一批评论上切换权重。表中差值均为长时组减去短时组。</p><div class="scroll" id="recheck"></div><small>只改变上方样本门槛，不跟随页面顶部筛选。新增组同时更换了游戏与类型。方向变化可以反映样本构成差异，无法单独归因于游戏类型。</small>';
 const ids=[...new Set(cells.map(x=>x.id))];
 const pairs=ids.flatMap(id=>D.langs.map(lang=>{
   const a=cells.filter(x=>x.id===id&&x.lang===lang);
   return {id,s:total(a.filter(x=>x.bin<3)),l:total(a.filter(x=>x.bin>=5))};
 }));
 function render(){
  const min=Number($('minimum').value);
  const rows=pairs.filter(x=>Math.min(x.s.n,x.l.n)>=min);
  const outputs=[ids.slice(0,12),ids.slice(12),ids].map((group,i)=>{
    const a=rows.filter(x=>group.includes(x.id));
    const sum=(key,field)=>a.reduce((s,x)=>s+x[key][field],0);
    const raw=sum('l','p')/sum('l','n')-sum('s','p')/sum('s','n');
    const equal=(sum('l','r')-sum('s','r'))/a.length;
    const up=a.filter(x=>x.l.r>x.s.r).length;
    return '<tr><td>'+['原有 12 款','新增 18 款','全部 30 款'][i]+'</td><td>'+up+' / '+a.length+'</td><td>'+pp(raw)+'</td><td>'+pp(equal)+'</td><td style="color:'+(raw*equal<0?palette[0]:palette[1])+'">'+(raw*equal<0?'方向反转':'方向未反转')+'</td></tr>';
  });
  $('recheck').innerHTML='<table><tr><th>游戏范围</th><th>长时组更高 / 合格组合</th><th>每条评论等权</th><th>每个组合等权</th><th>比较</th></tr>'+outputs.join('')+'</table>';
 }
 $('minimum').onchange=render;render();
}

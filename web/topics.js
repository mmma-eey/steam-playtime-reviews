function showThemes(){
 const T=window.THEMES, sel=$('scopeGame');
 if(!sel.options.length){
  sel.add(new Option('全部 30 款','all'));sel.add(new Option('新增联机射击 6 款','online'));sel.add(new Option('其余 24 款','base'));
  for(const [id,[name]] of games)sel.add(new Option(name,id));
  options('scopeLang','全部语种',D.langs);
  for(const id of ['scopeGame','scopeLang','hoursLimit'])$(id).onchange=showThemes;
 }
 const idx=sel.value,lang=$('scopeLang').value;
 const groups4=Array.from({length:4},()=>({n:0,covered:0,counts:T.names.map(()=>0)}));
 for(const [id,l,duration,y,n,covered,...counts] of T.rows){
  if(lang&&lang!==l)continue;
  if(idx!=='all'&&idx!==String(id)&&!(idx==='online'&&T.online.includes(id))&&!(idx==='base'&&!T.online.includes(id)))continue;
  if(duration&&duration<Number($('hoursLimit').value))continue;
  const g=groups4[(duration?2:0)+1-y];
  g.n+=n;g.covered+=covered;counts.forEach((v,i)=>g.counts[i]+=v);
 }
 const labels=['短时好评','短时差评','长时好评','长时差评'];
 const table=(heads,rows)=>'<table><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</table>';
 const order=T.names.map((_,i)=>i).sort((a,b)=>groups4[3].counts[b]-groups4[3].counts[a]);
 $('counts').textContent='按长时差评中的提及次数排序。分母保留含文字或数字的评论，包括未命中词典的文本。';
 $('mentions').innerHTML=table(['主题',...labels],[['有效文本',...groups4.map(g=>num(g.n)+(g.n<30?'＊':''))],
 ['至少命中一项',...groups4.map(g=>num(g.covered))],
 ...order.map(i=>[T.names[i],...groups4.map(g=>g.n?'<div class="mention" style="background:rgba(52,201,182,'+Math.min(.55,2*g.counts[i]/g.n)+')">'+pct(g.counts[i]/g.n)+' ('+g.counts[i]+')</div>':'—')])]);
 const common=order.filter(i=>groups4.every(g=>g.counts[i]>=5));
 $('common').textContent=common.length?'四组各有至少 5 条评论提及的共同话题包括'+common.map(i=>T.names[i]).join('、')+'。':'暂无四组都至少有 5 条评论提及的共同主题。';
 const pairs=[[0,2],[1,3],[0,1],[2,3],[0,3],[1,2]];
 $('similarity').innerHTML=table(['对比组','相似度','双方均常提的主题（最多三项）'],pairs.map(([i,j])=>{
 const a=groups4[i],b=groups4[j];
 const dot=a.counts.reduce((s,x,k)=>s+x*b.counts[k],0);
 const score=dot/(Math.hypot(...a.counts)*Math.hypot(...b.counts));
 const overlap=k=>Math.min(a.counts[k]/a.n,b.counts[k]/b.n);
 const same=order.filter(k=>Math.min(a.counts[k],b.counts[k])>=5).sort((x,y)=>overlap(y)-overlap(x)).slice(0,3);
 return [labels[i]+' × '+labels[j],Math.min(a.covered,b.covered)<10?'样本不足':score.toFixed(3),same.map(k=>T.names[k]).join('、')||'—']
 }));
 $('nmfInfo').textContent='固定使用全部游戏的 '+num(T.en)+' 条去重英语长时差评（至少 50 小时），不跟随上方筛选。用 TF-IDF 和非负矩阵分解（NMF）提取 10 个主题。每条有非零权重的文本按最高权重归组，词组也可能体现游戏名称。';
 $('nmf').innerHTML=table(['条数','主题关键词'],T.topics.map(([n,words])=>[n,words.join(' · ')]));
}

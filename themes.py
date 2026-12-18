"""Comparable multilingual mentions and exploratory English topic discovery."""
import re
from sklearn.decomposition import NMF
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS
from analyze import read, dump_js, OUT, ONLINE, TfidfVectorizer, threadpool_limits
import pandas as pd
import numpy as np

PATTERNS={
'外挂与反作弊':r'外挂|开挂|挂狗|作弊|挂哥|透视挂|自瞄|チート|チーター|читер|античит|читов|\b(?:cheat\w*|hackers?|aimbot\w*|wallhack\w*|anticheat|tramp[ao]s?|trapaceir\w*|hackeo)\b',
'匹配与排位':r'匹配|排位|段位|定级|マッチング|ランク|подбор|рейтинг|матчмейк|\b(?:matchmaking|match making|ranked|ranks?|sbmm|mmr|emparejamiento|pareamento|ranquead\w*)\b',
'服务器与网络':r'服务器|延迟|丢包|掉线|断线|网络|回線|サーバ|ラグ|сервер|пинг|соединени|\b(?:servers?|ping|latency|lag\w*|disconnect\w*|netcode|servidor\w*|conexi[oó]n|conexão)\b',
'更新与平衡':r'更新|平衡|版本|削弱|加强|补丁|アプデ|アップデート|バランス|обновлен|баланс|патч|нерф|\b(?:updat\w*|patch\w*|nerf\w*|buffs?|balanc\w*|unbalanced|actualiza\w*|atualiza\w*|parches?)\b',
'付费与定价':r'氪|付费|价格|定价|打折|内购|充值|通行证|課金|値段|донат|цен[ауые]|платн|\b(?:dlcs?|p2w|pay.to.win|price\w*|expensive|microtransactions?|overpriced|battle pass|pre[cç]os?|precio\w*|car[oa]s?|monetiz\w*)\b',
'朋友与组队':r'朋友|队友|组队|开黑|联机|好友|友達|仲間|フレンド|друз|команд|тиммейт|\b(?:friends?|teammates?|squads?|co.op|amig[oa]s?|equipo|equipe)\b',
'性能与故障':r'优化|帧率|掉帧|闪退|卡顿|崩溃|漏洞|バグ|最適化|クラッシュ|вылет|оптимизац|баг[иао]?|\b(?:fps drops?|crash\w*|bug[s]?|buggy|stutter\w*|optimi[sz]\w*|performance|rendimiento|desempenho|travando|falhas?)\b',
'重复与刷取':r'重复|刷材料|太肝|爆肝|枯燥|单调|反復|作業ゲー|однообраз|гринд|\b(?:grind\w*|repetiti\w*|repetitiv\w*|monoton\w*|farmear)\b'
}
def main():
    d,_=read()
    d=d[d.text.str.contains(r'[^\W_]',regex=True)].copy()
    d['duration']=np.select([d.hours<10,d.hours>=1000,d.hours>=50],[0,2,1],default=-1)
    d=d[d.duration>=0].copy()
    keys=['id','lang','duration','y']
    d['n']=1
    for name,pattern in PATTERNS.items():
        d[name]=d.text.str.contains(pattern).astype(int)
    d['covered']=d[list(PATTERNS)].any(axis=1).astype(int)
    table=d.groupby(keys,sort=False)[['n','covered',*PATTERNS]].sum().reset_index()
    table.to_csv(OUT/'mentions.csv',index=False,encoding='utf-8-sig')
    # Find themes independently of the dictionary, on English long-play negatives only.
    english=d[(d.lang=='英语')&(d.y==0)&(d.hours>=50)].drop_duplicates('text')
    filler='game games just like time fun don did didn dont playing play want good bad fuck fucking trash shit ass sucks wasn weren won wont does recommend hate life used use uses using buy buying make new going really got way years hours still best people feel think say know let long things thing actually year need better'.split()
    tf=TfidfVectorizer(stop_words=sorted(ENGLISH_STOP_WORDS.union(filler)),min_df=5,max_df=.55,max_features=6000,
                       token_pattern=r'(?u)\b(?:ai|[a-z]{3,})\b',sublinear_tf=True)
    matrix=tf.fit_transform(english.text)
    model=NMF(n_components=10,random_state=42,init='nndsvda',max_iter=600)
    weights=model.fit_transform(matrix)
    topics=[]
    for i,row in enumerate(model.components_):
        words=tf.get_feature_names_out()[row.argsort()[::-1][:7]].tolist()
        chosen=(weights.argmax(1)==i)&(weights.max(1)>0)
        topics.append([int(chosen.sum()),words])
    print(len(english),topics)
    dump_js('themes',dict(names=list(PATTERNS),online=list(ONLINE),rows=table.values.tolist(),
                           topics=sorted(topics,reverse=True),en=len(english)))
if __name__=='__main__':
    with threadpool_limits(limits=1): main()

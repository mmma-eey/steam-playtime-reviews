"""Build aggregate tables, evaluate classifiers and export a local text demo."""
import gzip, json, hashlib, re, unicodedata
from pathlib import Path
import numpy as np
import pandas as pd
from scipy.sparse import hstack
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.metrics import accuracy_score, f1_score, recall_score, confusion_matrix, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from threadpoolctl import threadpool_limits
from collect import DATA, GAMES, LANG, START, END, ONLINE

OUT=Path('results')
WEB=Path('web')
SEED=42
BINS=[0,2,5,10,20,50,100,200,500,np.inf]
LABELS=['<2','2–5','5–10','10–20','20–50','50–100','100–200','200–500','≥500']

def normalize(s):
    return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',s).lower()).strip()[:500]

def read():
    rows=[]
    manifest=[]
    for i,(app,(name,genre)) in enumerate(GAMES.items()):
        for lang,label in LANG.items():
            path=DATA/f"{app}-{lang}{'-all' if app in ONLINE else ''}.json.gz"
            payload=gzip.decompress(path.read_bytes())
            records=json.loads(payload)
            manifest.append([path.name,len(records),hashlib.sha256(payload).hexdigest()])
            for stamp,minutes,y,text in records:
                assert START<=stamp<=END and y in (0,1)
                rows.append([app,name,genre,i%3,label,stamp,minutes,y,normalize(text)])
    pd.DataFrame(manifest,columns=['file','n','sha256_uncompressed']).to_csv(OUT/'manifest.csv',index=False)
    df=pd.DataFrame(rows,columns=['id','game','genre','fold','lang','time','min','y','text'])
    valid=df[df['min'].ge(0)].copy()
    valid['hours']=valid['min']/60
    valid['bin']=pd.cut(valid.hours,BINS,labels=False,right=False)
    valid['date']=pd.to_datetime(valid.time,unit='s',utc=True).dt.strftime('%Y-%m-%d')
    return valid,len(df)

def contrast(df):
    # Compare short/long play in strata with at least ten observations on both sides.
    short=df[df.hours<10]
    long=df[df.hours>=50]
    def group(d):
        return d.groupby(['game','lang']).y.agg(['size','mean'])
    pairs=group(short).add_suffix('_s').join(group(long).add_suffix('_l'),how='inner')
    pairs=pairs[(pairs.size_s>=10)&(pairs.size_l>=10)].copy()
    pairs['diff']=pairs.mean_l-pairs.mean_s
    pairs.to_csv(OUT/'matched.csv',encoding='utf-8-sig')
    pooled=[np.average(pairs['mean_'+v],weights=pairs['size_'+v]) for v in ('s','l')]
    sensitivity=[]
    for threshold in (10,15,20,30):
        g=pairs[(pairs.size_s>=threshold)&(pairs.size_l>=threshold)]
        sensitivity.append([threshold,len(g),g.mean_s.mean(),g.mean_l.mean()])
    return dict(raw=[short.y.mean(),long.y.mean()],pooled=pooled,sensitivity=sensitivity,matched=[pairs.mean_s.mean(),pairs.mean_l.mean()],
                groups=len(pairs),up=int((pairs['diff']>0).sum()),down=int((pairs['diff']<0).sum()))

def describe(df,raw):
    counts=df.groupby(['id','game','genre','lang','bin'],sort=False).agg(n=('y','size'),pos=('y','sum'),first=('date','min'),last=('date','max')).reset_index()
    counts.to_csv(OUT/'cells.csv',encoding='utf-8-sig',index=False)
    return dict(raw=raw,n=len(df),pos=int(df.y.sum()),first=df.date.min(),last=df.date.max(),
                contrast=contrast(df),labels=LABELS,games=GAMES,langs=list(LANG.values()),
                cells=counts[['id','lang','bin','n','pos','first','last']].values.tolist())

def vectorizer():
    return TfidfVectorizer(analyzer='char',ngram_range=(1,3),min_df=3,max_features=35000,
                           lowercase=False,sublinear_tf=True)
def lr():
    return LogisticRegression(alpha=1/3,class_weight='balanced',max_iter=500,random_state=SEED)

def experiment(d,train,test,tag):
    a,b=d.iloc[train],d.iloc[test]
    tf=vectorizer()
    x,z=tf.fit_transform(a.text),tf.transform(b.text)
    cat=OneHotEncoder(handle_unknown='ignore')
    scale=StandardScaler()
    def numeric(data,fit):
        c=data[['genre','lang']]
        h=np.log1p(data[['hours']])
        return hstack([cat.fit_transform(c) if fit else cat.transform(c),
                       scale.fit_transform(h) if fit else scale.transform(h)],format='csr')
    m,n=numeric(a,True),numeric(b,False)
    results=[]
    for name,model,u,v in [('多数类',None,None,None),('时长＋语种＋类型',lr(),m,n),
                            ('文本 LR',lr(),x,z),('文本 SVM',LinearSVC(class_weight='balanced',random_state=42),x,z),
                            ('融合 LR',lr(),hstack([x,m]),hstack([z,n]))]:
        if model is None:
            pred=np.full(len(b),int(a.y.mean()>.5))
            score=pred
        else:
            model.fit(u,a.y)
            pred=model.predict(v)
            score=model.decision_function(v)
        tn,fp,fn,tp=confusion_matrix(b.y,pred,labels=[0,1]).ravel()
        results.append(dict(split=tag,model=name,train=len(a),test=len(b),accuracy=accuracy_score(b.y,pred),
                            f1=f1_score(b.y,pred,average='macro'),neg_recall=recall_score(b.y,pred,pos_label=0),
                            auc=roc_auc_score(b.y,score),tn=int(tn),fp=int(fp),fn=int(fn),tp=int(tp)))
        print(tag,name,round(results[-1]['f1'],4),flush=True)
    return results

def evaluate(df,info):
    nonempty=df[df.text.str.contains(r'\w',regex=True)]
    d=nonempty.sort_values('time',kind='stable').drop_duplicates('text').reset_index(drop=True)
    info.update(usable=len(nonempty),unique=len(d),negative=int((d.y==0).sum()))
    ix=np.arange(len(d))
    tr,te=train_test_split(ix,test_size=.2,random_state=SEED,stratify=d.y)
    metrics=experiment(d,tr,te,'随机')
    # Preserve the original training cohort when a text occurs in both batches.
    old=nonempty.id.isin(list(GAMES)[:12])
    base=nonempty[old].sort_values('time',kind='stable').drop_duplicates('text')
    fresh=nonempty[~old].sort_values('time',kind='stable').drop_duplicates('text')
    fresh=fresh[~fresh.text.isin(base.text)]
    combined=pd.concat([base,fresh],ignore_index=True)
    assert len(combined)==len(d)
    metrics+=experiment(combined,ix[:len(base)],ix[len(base):],'新类型')
    for k in range(3):
        tr,te=ix[d.fold!=k],ix[d.fold==k]
        assert set(d.iloc[tr].game).isdisjoint(d.iloc[te].game)
        metrics+=experiment(d,tr,te,f'跨游戏 {k+1}')
    pd.DataFrame(metrics).to_csv(OUT/'metrics.csv',index=False,encoding='utf-8-sig')
    info['metrics']=metrics
    info['folds']=[list(d.loc[d.fold==k,'game'].unique()) for k in range(3)]
    # Deployment only. Never use the following all-data fit for reported metrics.
    tf=vectorizer()
    model=lr().fit(tf.fit_transform(d.text),d.y)
    vocab={s:[float(i),float(w)] for s,i,w in zip(tf.get_feature_names_out(),tf.idf_,model.coef_[0])}
    export=dict(bias=float(model.intercept_[0]),vocab=vocab)
    dump_js('model',export)
    examples=['很好玩，值得推荐','不好玩，浪费时间，退款','great game','boring and full of bugs']
    (OUT/'inference.json').write_text(json.dumps(dict(zip(examples,model.decision_function(tf.transform([normalize(s) for s in examples])).tolist())),ensure_ascii=False),encoding='utf8')

def dump_js(name,obj):
    payload=json.dumps(obj,ensure_ascii=False,allow_nan=False,separators=(',',':'))
    (WEB/f'{name}.js').write_text('window.'+name.upper()+'='+payload+';\n',encoding='utf8')

if __name__=='__main__':
    OUT.mkdir(exist_ok=True)
    df,total=read()
    info=describe(df,total)
    print({k:v for k,v in info.items() if k not in ['cells','games']},flush=True)
    with threadpool_limits(limits=1):
        evaluate(df,info)
    dump_js('study',info)
    (OUT/'summary.json').write_text(json.dumps({k:v for k,v in info.items() if k!='cells'},ensure_ascii=False,indent=2),encoding='utf8')


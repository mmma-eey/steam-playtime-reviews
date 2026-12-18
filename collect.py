"""Fetch a bounded snapshot. No account IDs or profile data are retained."""
import datetime as dt
import gzip, json, time, hashlib
from pathlib import Path
import requests

GAMES = {1144200:('严阵以待','合作射击'),553850:('绝地潜兵 2','合作射击'),548430:('深岩银河','合作射击'),
         1091500:('赛博朋克 2077','动作冒险'),1245620:('艾尔登法环','动作冒险'),2358720:('黑神话：悟空','动作冒险'),
         394360:('钢铁雄心 IV','策略推演'),281990:('群星','策略推演'),289070:('文明 VI','策略推演'),
         413150:('星露谷物语','模拟经营'),255710:('城市：天际线','模拟经营'),227300:('欧洲卡车模拟 2','模拟经营')}
LANG = dict(schinese='简体中文',english='英语',japanese='日语',russian='俄语',spanish='西语（西班牙）',latam='西语（拉美）',brazilian='葡语（巴西）',portuguese='葡语（葡萄牙）')
API='https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/'
START,END=1765497600,1797033599
DATA=Path('data')
def fetch():
    DATA.mkdir(exist_ok=True)
    s=requests.Session()
    for app in GAMES:
        for lang in LANG:
            file=DATA/f"{app}-{lang}{'-all' if app in ONLINE else ''}.json.gz"
            if file.exists(): continue
            rows={}
            cursor='*'
            for page in range(3):
                params=dict(appid=app, languages=[lang], filter=1,num_per_page=100, cursor=cursor,
                            date_range_start=START,date_range_end=END)
                if app in ONLINE: params['purchase_type']=1
                for attempt in range(6):
                    time.sleep(0.55)
                    try:
                        r=s.get(API,params={'input_json':json.dumps(params,separators=(',',':'))},timeout=22)
                        r.raise_for_status()
                        obj=r.json()['response']
                        break
                    except (requests.RequestException,ValueError,KeyError) as e:
                        print('retry',app,lang,str(e)[:60],flush=True)
                        if attempt==5: raise
                        time.sleep((30 if getattr(e.response if hasattr(e,'response') else None,'status_code',0)==429 else 2)*(attempt+1))
                batch=obj.get('reviews',[])
                for x in batch:
                    if x['language']!=lang or not START<=x['timestamp_created']<=END:
                        print('excluded',app,lang,x['language'],x['timestamp_created'],flush=True)
                        continue
                    rows[x['recommendationid']]=[x['timestamp_created'],x['author'].get('playtime_at_review'),int(x['voted_up']),x['review']]
                nxt=obj.get('cursor')
                if not batch or not nxt or nxt==cursor: break
                cursor=nxt
            with gzip.open(file.with_suffix('.tmp'),'wt',encoding='utf8') as f:
                json.dump(list(rows.values()),f,ensure_ascii=False)
            file.with_suffix('.tmp').replace(file)
            print(app,lang,len(rows),flush=True)
GAMES.update({
    892970:('英灵神殿','生存建造'),105600:('泰拉瑞亚','生存建造'),322330:('饥荒联机版','生存建造'),
    620:('传送门 2','解谜探索'),753640:('星际拓荒','解谜探索'),400:('传送门','解谜探索'),
    1145360:('哈迪斯','肉鸽闯关'),646570:('杀戮尖塔','肉鸽闯关'),2379780:('小丑牌','肉鸽闯关'),
    1551360:('极限竞速：地平线 5','赛车竞速'),244210:('神力科莎','赛车竞速'),805550:('神力科莎 竞速','赛车竞速')
})
ONLINE={1172470:('Apex 英雄','竞技射击'),730:('CS2','竞技射击'),578080:('PUBG','竞技射击'),
        3932890:('逃离塔科夫','撤离射击'),594650:('猎杀：对决 1896','撤离射击'),2073620:('暗区突围：无限','撤离射击')}
GAMES.update(ONLINE)
if __name__=='__main__': fetch()

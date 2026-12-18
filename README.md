# Steam 玩家时长与推荐行为研究

覆盖 30 款游戏、10 种玩法、8 个评论语言标签，共 59,283 条公开评论。研究时长与推荐率的关系、长短时好差评的共同主题，以及分类器迁移到新游戏时的表现。

## 查看成果

下载仓库并打开 Steam-Demo.html 即可离线体验。也可在项目目录运行 python -m http.server 8000 后访问 http://localhost:8000/ 。评论主题页可切换六款联机射击游戏及千小时门槛。

## 从头运行

使用 Python 3.12，建议新建隔离环境。在仓库根目录依次执行以下命令。

    python -m pip install -r requirements.txt
    python collect.py
    python analyze.py
    python themes.py
    python bundle.py

数据来自 [Steam GetAppReviews](https://partner.steamgames.com/doc/webapi/IUserReviewsService)。时间窗为 2025-12-12 至 2026-12-11 UTC。每个游戏和语种按最新顺序取至多三页、每页 100 条。前 24 款限 Steam 购买，新增 6 款联机射击使用全部购买来源。游戏与语种顺序见 collect.py，分组依赖此顺序。

原始文本和账号标识不随仓库发布。采集在本地 data 目录缓存不含账号 ID 的记录，重复运行会跳过已缓存的文件。评论可被编辑、删除，重新采集的版本可能变化。请在独立副本重跑以保留原结果。results/manifest.csv 为解压后快照的 SHA-256 和条数。

## 复核结果

- results/cells.csv 记录各时长档样本数和推荐数，bin 从 0 开始，对应 analyze.py 中的 LABELS。
- results/matched.csv 为不足 10 小时和至少 50 小时各有 10 条以上的游戏与语种组合。summary.json 含门槛敏感性与三轮留出游戏名单。
- results/metrics.csv 保存五种分类方案的随机留出、新类型迁移和跨游戏三折指标。负类为差评，tn 是正确识别的差评。网页试评模型另用全部去重文本拟合。
- results/mentions.csv 为多标签词典命中数。duration 的 0、1、2 分别为不足 10 小时、50 至不足 1000 小时、至少 1000 小时。y 为 1 代表推荐。英语差评 NMF 关键词见 web/themes.js。
- web 目录包含页面源码、聚合数据及推理权重。图表使用 Apache ECharts 5.6.0，许可和声明见 web 下的 LICENSE 和 NOTICE。

样本只覆盖主动发评的玩家，语种无法确认玩家所在地。主题提及率不代表投诉率，横截面差异不能证明个人评价随时间改变。

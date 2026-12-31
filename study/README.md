# 学伴 · 初中课程馆

[最终媒体目录与续接位置](R10.md) · [课程馆](index.html) · [学习计划](student.html) · [第八轮学生指南与媒体证据](R8.md) · [独立核查](review.html) · [第七轮审校与教师指南](R7.md) · [第六轮验收](R6.md) · [第五轮证据](REVIEW.md) · [版本与差错报告](AUDIT.md) · [学科提交](lock.json) · [总览数据](data/index.json) · [五课资料与验收](../platform/README.md) · [许可边界](../platform/SOURCES.md)

在 learning-mate 的集成分支根目录运行 Python 3.11+ 静态服务。打开 `http://127.0.0.1:3177/study/`，按年级、学科、题型或关键词筛选。回到课程馆会保留筛选条件和页码。原地理站仍在仓库根目录，教研室在 `/platform/`。不要从包含私有听审材料的目录提供服务。

```sh
python3 -m http.server 3177 --bind 127.0.0.1
```

- 按课号、题名、核心问题、篇目或题干搜索。语文与道法的 EPC 课号可相同，选择学科即可区分。章测从所在章或单元开始，仍按各学科的解锁条件和判题流程进行。语文任务经单元入口定位，历史 R1–R3 通过跨册研习面板定位。生物可按 EPB 课号、KB 知识点编号或教材节次检索。旧审稿仍在教研室，50 份旧稿与 53 课新教材不可按序号直套。英语五步按每课单列，历史地图从找材料开始，道法研讨使用单独的案例页。
- “已学”和“待复习”由学生手动切换。章测通关和待订正按学科页读取，均不替代听审。保存位置是当前浏览器、当前站点与端口，换设备不会同步。禁用存储时会提示，临时标记仅在当前页面有效。旧稿、外部引用及来源链接需联网访问。
- 版本标签随学科记录展示。教研室和命令行依据同一份 [限制表](../platform/snapshot.mjs)，对标记了版本或稿音复用限制的课保留拦截。具体纸书版次、地方教学进度与人工审核请回看各科出处。

- 九下 126 课受版本限制。生物 53 课的册界、节次和印次仍需结合纸书复核。题位含开放任务与自评，各科的本地通关规则见审查报告。教师签审与媒体放行均需另行验收。
- “版本与覆盖”内可查逐课与共享五级、题位去重、科内重复题和各科返修记录。已核影片按证据范围链接文件或清单，ZIP 不含音视频。外部链接需要网络和相应权限。

## 独立核查

课程馆右上角进入核查台。跟踪原 14 对题与 22 套五级，目前仍有 7 对、12 套共用图签。另列当前 70 个额外题位、179 条印本限制、22 个重点抽查、130 条成片记录和 1,189 行矩阵。搜索 `=课号` 精确匹配。同号可用 `=chinese/EPC009` 或 `=civics/EPC009` 区分。原题与课组按学科流程解锁，历史两题使用独立审校页，返回后保留筛选。草记、教师复核和学生作答分开保存。教师清单支持本地 CSV 导出、预览、整批导入、撤销与重验，矩阵只读。归档表内 50 条仅核清单，64 条沿用解码记录，16 条仅核文件字节和摘要。地理 5 条跨版参照，化学 8 条关联课题，绪论、实验活动各 1 条。详见[最终核查](R10.md)。

## 离线运行包

从仓库根目录执行以下命令。在单独的空目录解压 ZIP，按包内 README 启动服务。访问本机回环地址的 `/study/`，点“保存离线课程”，等到提示已保存再断网或关闭服务。需要支持 Service Worker 的浏览器。源仓库的根页与静态服务不会自动注册缓存。离线按钮只出现在导出包的本机地址。请给这个包使用独立端口，不与其他应用或私人材料共用。清除站点数据也会清除进度与离线内容。

```sh
python3 -B study/package.py /tmp/learning-mate.zip
python3 -B study/tests/offline.py /tmp/learning-mate.zip
```

包内 SHA256SUMS 列出每个运行文件。离线实测先逐项校验摘要，再断开网络、关闭服务，使用原网址复测。教材页和本地验收示例可离线使用，外部出处、原站地图、旧媒体及 GitHub 原件仍需联网。

## 数字课程接口 v1

每科提供一份 UTF-8 JSON。由 [build.mjs](build.mjs) 读取固定版课程模型、原生题组和学科题目函数生成。构建会检查题干、答案或参考思路、反馈，输出只保留检索字段。主键为学科与本地编号的组合，不成套的层级、丢失的前置、错位的课号、重复题号或章测归属异常均阻断构建。

| 对象 | 字段和含义 |
| --- | --- |
| 课程 | v 为 1，id、name、sha、storage、source 对应学科、名称、完整提交、原页存储键和来源路径。groups、lessons、tasks 各为有序数组 |
| groups | id 以 @ 开头。title、book、route 为分组名、册次和原页锚点。kind 取 unit、project 或 topic。专题不计教材章 |
| lessons | id、title、book、unit、hook、context、requires、route 为本地课号、名称、册次、分组、首问、检索提示、先修列表、原页锚点。kind 取 lesson、project 或 draft。hold 为版本或录制限制，note 记录其他证据边界 |
| tasks | key 为科内唯一题号，owner 指向本课或共享分组。kind 取 diagnostic、level、exam 或 practice。五级组的 level 恰为 1 到 5，其余为 0。prompt 是搜索题干，context 可给材料背景。track 区分同一归属下的多套练习或扩展活动。章测归属分组，避免重复计入各课 |
| 状态 | [state.mjs](state.mjs) 读取各科真实错题与通关记录。学习标记键为 learning-mate.study.v1. 加学科名，计划为 learning-mate.study.plan.v2. 加学科名，存课号、打开时间、复习和学习标记。不上传学生答案或作文 |
| 生产证据 | [教研室清单 v1](../platform/README.md) 保留稿音与教材分离的门禁。可附 snapshotSha 与本次学科提交绑定，标明时拒绝未知课号、提交不符。新版本需复核后重新生成限制表。旧稿不能当作新课通过 |

[统计索引](data/index.json) 的 raw 为题位，stems 为按科内题干去重的数量，items 为按题干与所需材料去重的数量。[重复记录](data/duplicates.json)保留原题号及 SHA。local 为有逐课五级的课数，localSets 是逐课套数。exclusive 为至少一套题在学科内都不重复的课数。shared 与 sharedOwners 分别为共享套数和共享分组数。units 不含专题，exams 与 examItems 分别统计有出口题的分组和去重章测题。成绩沿用学科原页规则，历史排序需按单元流程解锁，物理单元拓展计算不作为通关条件，地理按最佳满分计。

## 复核与更新

静态运行无需 Node。重新构建使用 Node 24 和 Python 3.11+。测试还使用 Python 和 Node 的 Playwright、独立无头 Chromium、化学测试用的 axe-core 4.10.3。Node 的模块可单独装在仓库外并用 NODE_PATH 指向对应 node_modules。完整旧片检查需固定版 mrcloud 目录、ffprobe、ffmpeg。以下从仓库根目录运行。

```sh
python3 -B study/sync.py
node study/check.mjs
python3 -B study/tests/recount.py
node biology/tests/check.mjs "$PWD/study/contract.mjs"
node --test study/tests/*.test.mjs platform/tests/*.test.mjs
(cd platform && python3 -B -m unittest discover -s tests && python3 -B tests/browser.py && python3 -B tests/standalone.py)
python3 -B study/tests/browser.py
python3 -B study/tests/student.py
python3 -B study/tests/isolation.py
python3 -B study/tests/review.py
python3 -B study/tests/roundtrip.py
python3 -B study/tests/repeated.py
python3 -B study/tests/journey.py
python3 -B study/tests/delta.py
python3 -B study/tests/offline.py
bash study/tests/subjects.sh
node study/check.mjs --full
```

`sync.py` 需本地已有锁定提交的 Git 对象。首次浅克隆可执行 `git fetch --no-tags origin 'refs/heads/edu/20261231-*:refs/remotes/origin/edu/20261231-*'`。脚本比对工作树、暂存区和各科固定提交中的文件对象，核查体积与隐私风险。`tests/delta.py` 比较第五轮提交与九科原分支祖先，需完整历史。运行原科脚本时若设置 MRCLOUD_GEO 指向固定提交的 geography 目录，将额外执行 410 条记录溯源及 15 个旧视频归档检查。集成浏览器检查可指定 STUDY_CAPTURES 为仓库外目录。

`check.mjs` 检查快照可复现性，`--full` 额外要求逐课五级、分组章测、无待核重复题位、无版本阻塞且九科都可用。当前快照的完整覆盖检查预期退出 1。生成成功不放行任何音视频批次。

[归档检查](tests/archive.py)另需可读取相应 Git 对象的 mrcloud 本地副本。文件只读，视频解码在临时目录完成。数学播放器测试需要独立检出的归档根目录，包含 mathematics/episodes/B01-v2 及分课目录。语文无声排练测试使用仓库外的学科副本，按其 stage/README.md 安装并构建。英语桥接器的外置原型测试只在已提供授权原型且设置 ENGLISH_PROTOTYPE_DIR 时执行。

```sh
python3 -B study/tests/r10.py /path/to/mrcloud
python3 -B study/tests/archive.py /path/to/mrcloud
python3 -B mathematics/remotion/B01/player_test.py /path/to/math-archive
```

升级某科时只在新集成工作区检出该科已审核目录，保留各科原分支，写入 lock.json 的精确 SHA。逐科核对来源，再更新 media.mjs 中的证据路径、状态与完整提交号，旧记录不可直接沿用。重新核查数据模型、路由与本地状态适配器，再运行 `python3 -B study/sync.py --write` 和 `node study/build.mjs --write`，审阅实测差异后更新独立期望值及审查报告。历史大幅审查截图不随工作树交付，源分支仍保留。运行包可用 `python3 -B study/package.py /tmp/learning-mate.zip` 生成。


跨版本审查逻辑见 [audit.mjs](audit.mjs) 和 [criteria.mjs](criteria.mjs)。新提交要重新审定学科版本、重复分组、风险证据和跨科建议，更新版本键，随后执行 `node study/audit.mjs --write` 刷新数据。用 `node study/tests/export.mjs /tmp/study-r7-lists` 将七份空白复核 CSV 写入仓库外尚不存在的新目录。浏览器草记不会被命令行读取。

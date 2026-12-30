"""Render the dispatcher's pinned, read-only packet index."""
import json
from pathlib import Path

s=json.loads((Path(__file__).resolve().parents[1]/'inventory.json').read_text())
print("""# 首批资料交接索引

只由总调度提交给 Gemini。每个链接指向学科分支的固定提交，文件包括五课资料，未在本目录复制原题、脚本或音视频。更换版本时请重建索引并重新核对。标题、疑问、题与答、素材和衔接仅作结构筛查，学科内容、教材版本和下一批首课仍需核实。

| 学科 | 五课原件 | 课号范围 | 快照 | 结构待查 |
| --- | --- | --- | --- | --- |""")
for key,name in s['subjects'].items():
    packet=s['packets'].get(key)
    if not packet or not packet['items']:
        print(f'| {name} | 未纳入快照 | — | — | 待核分支及路径 |')
        continue
    items=packet['items']
    path=packet['path']
    href=f"https://github.com/Tiee7/learning-mate/blob/{packet['sha']}/{path}"
    issues=packet['flags'] + [i['id']+' '+','.join(i['flags']) for i in items if i['flags']]
    print(f"| {name} | [{path}]({href}) | {items[0]['id']}–{items[-1]['id']} | {packet['sha'][:8]} | {' / '.join(issues) or '未触发'} |")
print("""
## 已收录的备料批次

数量按分支中已识别的 Markdown 原件统计，不等同于学科全册覆盖。首批之外均为备料，前批未通过不得继续送制。

| 学科 | 已收录批次 | 备课条目 | 含版本或重配限制的批次 | 原件目录 |
| --- | ---: | ---: | --- | --- |""")
for key,p in s['packets'].items():
    if not p['items']:
        continue
    batches=[p]+p['later']
    holds=[Path(b['path']).stem for b in batches if any('禁' in flag or '新版待核' in flag for flag in b['flags']) or any({'目录待核','旧版过渡'}.intersection(i['flags']) for i in b['items'])]
    root=f"https://github.com/Tiee7/learning-mate/tree/{p['sha']}/{Path(p['path']).parent}"
    print(f"| {s['subjects'][key]} | {len(batches)} | {sum(len(b['items']) for b in batches)} | {'、'.join(holds) or '—'} | [核对]({root}) |")
print("""
生物末三课单列，未计作整批。已有稿音和图片需按版本逐件核对。九科制作进度、返修单与独立证据见[本轮审查](../study/AUDIT.md)。未取得教师整体验收，不能根据备课包条数安排重配。

## 总调度核对

1. 以学科目录、批次、课号、版本联合定位。语文与道法同用 EPC 编号，文件需分别保存在 chinese 和 civics 下。历史 7B 开头是新课号。地理 G 与已归档 EPG 独立。地理 B03 禁止整包送制，G15 起保留已有稿音，禁止重配。生物旧审稿与成片不得按数字顺序自动对齐。
2. 比较已有资产、首包 SHA-256（inventory.json）与学科任务树，包括第 5 课指向的下一课。确认纸本版次、来源等级、出处、读音和素材边界。不要将“结构未触发”当作审核通过。
3. 每次只发一科五课原件给 Gemini，使用 @oral-script-anti-hedge，先核稿再以 Gemini TTS 制作无配乐人声。缺技能、缺版本或存在重复时保留记录并暂停对应送制。
4. 稿音各五份交 Google Drive，私下记录每课版本、摘要、交接时间和回执。逐轨完整独立复听，记录多音字、口误、断句和稿音对应，退修后绑定新摘要重新验收。整批通过才可制作视频或送下一批。数字教材可先行。
5. 后续归档 Tiee7/mrcloud 的单科 episodes 目录，保留旧版、单独使用新文件名并附无配乐确认、字幕、时间码、解码和画面报告。此索引不触发发布，不含私有凭据。""")

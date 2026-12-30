# 地理 · Remotion 制片准备

适用于[三册旧音返修](../REUSE.md)，独立于学生页面。当前无整批通过，仓库内没有已签收清单、工作音频、原文、私有素材或成片。R01 先修，R02–R08 在前批通过后依次处理。两课尾批 R09 需要总调度单独安排，不能复制三条音频凑齐五课。

这套工具负责核对文件版本、时轴和复听记录的一致性。它不能证明签收来源、身份、模型、内容与读音正确，也不会自行放行或上传。实际听审仍执行[交接规则](../REVIEW.md)。开片前由总调度核对五课原始记录。

## 在私有工作区登记

在 geography 目录运行。生成空表时把输出保存到新文件。不要放进教材仓或任何静态站点。使用 Node 24 与 FFmpeg。只需做核验时无需安装 Remotion。

```bash
node production/check.cjs blank R01
node production/check.cjs inspect /private/received/manifest.json
```

每条记录使用以下信息。来源、生成方、复听人或模型、结论与调度凭据只据实登记。题答和时轴按修订稿重做，不能复制旧音时间戳。

- `batch` 和 `slot` 保持原始批次与顺序。`previousReceipt` 指前一批通过记录，首批留空。`releaseReceipt` 指本批五课的实际调度放行记录。
- `revision` 记录版本。`voice`、`script` 和每个 `asset` 使用同一目录的 `file` 文件名与 `sha256` 小写摘要。不接收目录、链接、空文件或校验值不符的材料。修订由 Gemini 用 @oral-script-anti-hedge 处理，Gemini TTS 负责录音。MP3 使用完整干声，稿件使用 TXT 或 Markdown。
- `review` 的 `record`、`reviewer`、`producer` 分别对应真实独立全课复听记录、独立复听方与配音方。`voiceHash`、`scriptHash` 必须是当时听审版本的两份 SHA-256，修改后旧记录即失效。`approved` 只由实际审核流程确认。
- `title`、`question`、`next` 对应片名、核心疑问与下节真实预告。末课换成收束要点。课程顺序按原包，教材任务号用于核对关联，不能替代正片号。
- `ms` 为 FFmpeg 解码成 16 kHz 单声道有符号 16 位 PCM 后的字节数除以 32，四舍五入到毫秒。所有时刻以相同原点的整数毫秒记录。区间含起点、不含终点。自动校验帧边界、答前静音和首尾字幕存在。仍需实际核对语义、转场与尾字。
- `cues` 中每项包含 `start`、`end`、`text`，按原声逐句校对。每条不超过 54 个字符，优先单行。字幕不能伸入留白。选项与题解字幕须分别跟随对应语音，不提前显示答案。
- `quiz` 记录 `prompt`、四条 `choices`、`correct`（A–D）、题目开始 `start`、思考开始 `pauseAt`、公布答案 `answerAt`、预告开始 `end`。依原题 3 秒或 5 秒核查。程序检查至少 3 秒，略去两侧各 100 毫秒后，按 10 毫秒帧检查均方根低于 0.003。有底噪或计时异常时先重新核对，不自动剪音。
- `scenes` 从 0 连续覆盖至 `ms`，最后一幕从 `quiz.end` 开始。第一幕引入问题，中间各幕承接证据与推理，题目与答案时段以练习面板覆盖，末幕显示预告。每项含 `start`、`end`、`heading`、`note`、`credit`、`kind`。限制标题 22 字、说明 68 字、简短来源 32 字。完整出处另存审核记录。
- `kind` 为 `generated` 时须用真实生图模型的插画，并记录 `asset`、`provenance`、`checked`。正式地图用 `map`，核合规底图、图例、标注、比例、方向、边界与使用要求，另记 `boundariesChecked`。不让图像模型绘制正式边界。图片保持原始宽高比。使用 PNG、JPEG 或 WebP。
- `quantitative` 用于有数据来源的非负量比较。给出 `unit` 和 2 至 5 项 `series`，每行有 `label`、`value`，单位一致，零基线，最大值归一到图宽。不能用这张条形图代替含负温的气候图或空间分布图。

## 五课正式通过后

以下命令仅为调度放行后的私有构建说明。输出目录须全新，位于教材仓和收件目录之外。预检后仅复制同版素材、干声和必要的屏显字段。私有审核单、原稿、来源文件路径不进入 Remotion 的 public 目录。准备程序不直接渲染。

```bash
node production/prepare.cjs /private/received/manifest.json /private/render-v2
cd /private/render-v2
npm install --no-audit --no-fund
npx --no-install remotion compositions index.jsx
```

准备后的每课有独立合成项，命名如 `R01-Lesson-1`。按实际授权核对 Remotion 使用条件。只在授予的云端环境中构建，不新增付费。按原项目配色，1920 × 1080，30 帧每秒，单声源，无 BGM。先逐场检查开头、字幕断行、题目、留白、首次揭晓、片尾与地图细节，再使用独立的新文件名出片。全片还要复验语音、画面可读性、事实、音画同步与完整解码。验收后由总调度按新集号归档，原 15 集不动。

## 已验证范围

- `node --test tests/production.test.cjs` 使用内存单元测试，覆盖帧边界、字幕与答案先后、场景连接、错版、漏审、重复素材、地图边界记录、目录穿越和空批阻断。测试不提供真实放行记录，不输出样片。
- 在独立私有目录用空合成列表、Remotion 与 bundler 4.0.550、React 19.3.1 运行了打包测试，没有带入工作音频。对 42 条原始 MP3 用相同解码方法复算时长与留白。制片目录提取及成片视觉验收需等五课通过。

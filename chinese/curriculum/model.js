"use strict";

// Plain scripts also work when index.html is opened without a web server.
const Chinese = (() => {
  const books = {
    "7a": ["七年级上册", "2024 秋起用修订本", "人教社修订说明与目录互核，写作栏目名称待核"],
    "7b": ["七年级下册", "2025 春起用修订本", "人教社修订说明与教研目录互核"],
    "8a": ["八年级上册", "2025 秋修订目录", "据地方教研目录，个别篇目迁移待核"],
    "8b": ["八年级下册", "2026 春修订目录", "据地方教研目录，写作及整本书栏目待核"],
    "9a": ["九年级上册", "2026 秋修订目录", "据地方教研目录，二、五单元顺序有异说"],
    "9b": ["九年级下册", "2027 春拟用目录", "待核版本，只有二手修订资料，暂不按新版录制"]
  };
  const skills = {
    "读1": ["朗读与节奏", "对读卡，标出重音和停连"],
    "读2": ["内容与思路", "上下文卡，标出指向或转折"],
    "读3": ["表达与文体", "文体比较卡，圈出表达方式"],
    "读4": ["形象与感受", "词句批注卡，分列证据与推想"],
    "读5": ["实用与思辨", "材料卡，区分事实与结论"],
    "读6": ["古诗文", "原创新例卡，逐词标义并说明语境"],
    "读7": ["整本书阅读", "读书记录卡，保留篇章位置和依据"],
    "读8": ["语文基础", "替换卡，标出改动前后意义"],
    "表1": ["对象与场合", "情境卡与两种措辞"],
    "表2": ["表达观点", "观点卡与回应卡"],
    "表3": ["讲述与讨论", "转述卡与听众反馈"],
    "表4": ["观察写作", "观察清单与改写框"],
    "表5": ["选材与构思", "材料清单与取舍理由"],
    "表6": ["文体写作", "写作任务与示例对照"],
    "表7": ["修改与互评", "初稿与修改稿对读"],
    "梳2": ["跨媒介阅读", "两种媒介的信息对照"],
    "梳3": ["活动与调查", "访问提纲与现场记录"],
    "梳4": ["专题探究", "问题、方法与出处记录"]
  };
  const units = [];
  const lessons = [];
  const pad = (n, size = 2) => String(n).padStart(size, "0");
  const eid = n => "EPC" + pad(n, 3);
  function prompt(fields) {
    if (fields.length !== 4 || fields.some(t => !t)) throw Error("题目缺项 " + fields[0]);
    const [question, answer, trap, why] = fields;
    return { question, answer, trap, why };
  }
  // Each unit contains a comparison, diagnostic, five knowledge tasks and an exit check.
  function addBook(book, source) {
    if (Object.keys(books)[units.length / 6] !== book) throw Error("册次错误 " + book);
    const rows = source.trim().split("\n");
    if (rows.length !== 48) throw Error("单元缺行 " + book);
    for (let i = 1; i <= 6; i++) {
      const header = rows.shift();
      const [title, base, before, after, compare, write] = header.slice(1).split("|");
      const batch = "B" + pad(units.length + 1);
      const unit = { index: units.length, book, no: i, batch, title, before, after, compare, write, tasks: [] };
      const readMarked = mark => {
        const line = rows.shift();
        if (!line.startsWith(mark)) throw Error("缺少 " + mark + batch);
        return prompt(line.slice(1).split("|"));
      };
      unit.diagnostic = readMarked("?");
      for (let j = 0; j < 5; j++) {
        const fields = rows.shift().split("|");
        if (![7,8].includes(fields.length)) throw Error("知识点缺项 " + fields[0]);
        const [skill, anchor, name, question, answer, trap, why, override] = fields;
        const id = lessons.length + 1;
        // Suggested study dependencies, not a lock on access.
        const prereq = (override ?? (j ? String(id - 1) : base)).split(",").map(Number).filter(n => n !== 0);
        const task = { id, code: eid(id), batch, skill, anchor, name, prereq, ...prompt([question, answer, trap, why]) };
        unit.tasks.push(task);
        lessons.push(task);
      }
      unit.exit = readMarked("!");
      units.push(unit);
    }
  }
  const next = task => lessons[task.id] ?? null;
  const preview = task => {
    const following = next(task);
    return following ? following.code + "《" + following.name + "》 " + following.question
      : "本系列收束。回看首稿与修订稿，汇编个人读写档案。";
  };
  const requires = task => task.prereq.map(n => lessons[n-1]);
  return { books, skills, units, lessons, addBook, eid, preview, requires, prompt };
})();

(function () {
  "use strict";

  const storageKey = "yantu.workbench.v1";
  const taskCategories = ["科研", "课程", "生活", "组会"];
  const researchTypes = ["论文阅读", "实验进展", "组会记录"];
  const statuses = ["待开始", "进行中", "已完成"];
  const moods = ["愉快", "平静", "复杂", "疲惫", "焦虑"];
  const demoCollections = ["tasks", "habits", "journals", "research", "sessions"];
  const categories = {
    科研: "lavender", 课程: "blue", 生活: "green", 组会: "amber",
    论文阅读: "lavender", 实验进展: "green", 组会记录: "amber",
    待开始: "neutral", 进行中: "amber", 已完成: "green"
  };

  const pad = (value) => String(value).padStart(2, "0");
  const localDate = (date = new Date()) => [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
  const asDate = (date) => new Date(date + "T00:00:00");
  const shift = (date, days) => {
    const value = asDate(date);
    value.setDate(value.getDate() + days);
    return localDate(value);
  };
  const validDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(asDate(value).getTime()) && localDate(asDate(value)) === value;
  const daysUntil = (start, end) => Math.round((Date.parse(end) - Date.parse(start)) / 86400000);
  const monday = (date) => shift(date, -((asDate(date).getDay() + 6) % 7));
  const shortDate = (date) => date ? new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric" }).format(asDate(date)) : "";
  const id = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  const tr = (value, limit = 20000) => typeof value === "string" ? value.slice(0, limit) : "";
  const dict = (value) => value && typeof value === "object" && !Array.isArray(value);
  const dateField = (value) => validDate(value) ? value : "";
  const oneOf = (value, values, defaultValue) => values.includes(value) ? value : defaultValue;
  const listOfStrings = (value) => (Array.isArray(value) ? value : []).filter(item => typeof item === "string" && item.trim()).slice(0, 12).map(item => item.slice(0, 160));

  function empty() {
    return { version: 1, tasks: [], habits: [], journals: [], research: [], reports: [], sessions: [], focus: null };
  }

  function task(values, date = localDate()) {
    return { id: id(), title: "", category: "生活", dueDate: date, time: "", notes: "", created: date, completed: "", reminded: "", ...values };
  }

  const isDemoId = value => /^demo-[thjrs]\d+$/.test(value);
  const hasDemo = data => demoCollections.some(key => data[key].some(entry => isDemoId(entry.id)));

  function clearDemo(data) {
    for (const key of demoCollections) data[key] = data[key].filter(entry => !isDemoId(entry.id));
    if (data.focus && isDemoId(data.focus.taskId)) data.focus = null;
  }

  function demo(today = localDate()) {
    const past = shift(today, -1);
    const data = empty();
    data.tasks = [
      task({ id: "demo-t1", title: "阅读两篇相关论文", category: "科研", time: "10:00" }, today),
      task({ id: "demo-t2", title: "整理人工智能基础作业思路", category: "课程", time: "16:00" }, today),
      task({ id: "demo-t3", title: "到驿站拿快递", category: "生活", time: "19:00" }, today),
      task({ id: "demo-t4", title: "整理昨天的实验记录", category: "科研", time: "09:00", completed: today }, today),
      task({ id: "demo-t5", title: "准备本周组会汇报", category: "组会", dueDate: shift(today, 2), time: "14:00" }, today),
      task({ id: "demo-t6", title: "提交人工智能基础作业", category: "课程", dueDate: shift(today, 4), time: "23:59" }, today),
      task({ id: "demo-t7", title: "完成实验对照组复跑", category: "科研", dueDate: shift(today, 6) }, today)
    ];
    const pastTasks = [
      ["阅读实验设计章节", "科研", -6], ["整理本周授课笔记", "课程", -5], ["汇总组会修改意见", "组会", -4],
      ["更新参考文献清单", "科研", -4], ["检查实验数据格式", "科研", -2], ["完成课程阅读作业", "课程", -1],
      ["整理下周要读的论文", "科研", -1]
    ];
    data.tasks.push(...pastTasks.map(([title, category, daysAgo], i) => {
      const date = shift(today, daysAgo);
      return task({ id: "demo-t" + (8 + i), title, category, completed: date }, date);
    }));
    data.habits = [
      { id: "demo-h1", title: "吃一份水果", icon: "apple", created: shift(today, -6), archived: "", checks: [-6, -5, -3, -2, -1, 0].map(day => shift(today, day)) },
      { id: "demo-h2", title: "运动 30 分钟", icon: "activity", created: shift(today, -6), archived: "", checks: [-6, -3, -1].map(day => shift(today, day)) },
      { id: "demo-h3", title: "阅读 20 分钟", icon: "book", created: shift(today, -6), archived: "", checks: [-5, -4, -3, -1].map(day => shift(today, day)) }
    ];
    data.sessions = [[-6, 24], [-5, 42], [-4, 30], [-2, 52], [-1, 35], [0, 20]].map(([day, minutes], i) => ({
      id: "demo-s" + (i + 1), taskId: data.tasks.find(entry => entry.completed === shift(today, day)).id,
      date: shift(today, day), seconds: minutes * 60
    }));
    data.journals = [
      { id: "demo-j1", title: "实验有了一点新进展", date: today, mood: "平静", body: "上午跑出了比昨天稳定的结果，终于松了一口气。写实验记录时又发现一个参数还需要进一步验证，心里有些着急。下午和同门聊了聊，决定明天优先复跑对照组。晚饭后走了十几分钟，整个人放松了不少。", analysis: null },
      { id: "demo-j2", title: "给自己留半小时", date: past, mood: "愉快", body: "今天在图书馆读完了一篇论文的实验部分，感觉很有成就感。回宿舍的路上特意绕去操场，留了半小时散步。", analysis: null }
    ];
    data.research = [
      { id: "demo-r1", title: "读自主学习相关论文", type: "论文阅读", status: "进行中", date: today, progress: "读完引言和方法部分，记下了关键假设。", blocker: "需要对比两篇文章的评价指标。", next: "整理两个评价指标的适用场景。" },
      { id: "demo-r2", title: "基线模型对照实验", type: "实验进展", status: "进行中", date: past, progress: "首轮运行完成，初步结果已归档。", blocker: "其中一组结果的波动偏大。", next: "复跑对照组并核对随机种子。" }
    ];
    return data;
  }

  function normalize(raw) {
    if (!dict(raw) || raw.version !== 1
      || !["tasks", "habits", "journals", "research", "reports", "sessions"].every(key => Array.isArray(raw[key]))) {
      throw new Error("备份格式不正确，请选择研途助手导出的 JSON 文件。");
    }
    const data = empty();
    const today = localDate();
    function records(items, convert, hasContent) {
      const seen = new Set();
      return items.map((entry) => {
        if (!dict(entry) || typeof entry.id !== "string" || !entry.id || seen.has(entry.id) || entry.id.length > 150) {
          throw new Error("备份内含无效或重复的记录编号。");
        }
        seen.add(entry.id);
        const record = { id: entry.id, ...convert(entry) };
        if (!hasContent(record)) throw new Error("备份内含无效记录，请检查文件。");
        return record;
      });
    }
    data.tasks = records(raw.tasks, entry => ({
      title: tr(entry.title, 120), category: oneOf(entry.category, taskCategories, "生活"), dueDate: dateField(entry.dueDate),
      time: /^([01]\d|2[0-3]):[0-5]\d$/.test(entry.time) ? entry.time : "", notes: tr(entry.notes, 2000),
      created: dateField(entry.created) || today, completed: dateField(entry.completed), reminded: tr(entry.reminded, 50)
    }), entry => entry.title.trim());
    data.habits = records(raw.habits, entry => ({
      title: tr(entry.title, 70), icon: oneOf(entry.icon, ["apple", "activity", "book", "leaf"], "leaf"),
      created: dateField(entry.created) || today, archived: dateField(entry.archived),
      checks: Array.isArray(entry.checks) ? [...new Set(entry.checks.filter(validDate))] : []
    }), entry => entry.title.trim());
    data.journals = records(raw.journals, entry => ({
      title: tr(entry.title, 120), date: dateField(entry.date), mood: oneOf(entry.mood, moods, ""),
      body: tr(entry.body), analysis: dict(entry.analysis) && typeof entry.analysis.summary === "string"
        ? { source: entry.analysis.source === "云端大模型" ? "云端大模型" : "本地规则", summary: tr(entry.analysis.summary) } : null
    }), entry => entry.title.trim() && entry.date && entry.body.trim());
    data.research = records(raw.research, entry => ({
      title: tr(entry.title, 120), type: oneOf(entry.type, researchTypes, "论文阅读"), status: oneOf(entry.status, statuses, "待开始"),
      date: dateField(entry.date), progress: tr(entry.progress, 3000), blocker: tr(entry.blocker, 3000), next: tr(entry.next, 3000)
    }), entry => entry.title.trim() && entry.date);
    data.reports = records(raw.reports, entry => ({
      week: dateField(entry.week), body: tr(entry.body), suggestions: listOfStrings(entry.suggestions),
      source: oneOf(entry.source, ["云端大模型", "本地模板", "手动编辑"], "手动编辑")
    }), entry => entry.week);
    data.sessions = records(raw.sessions, entry => ({
      taskId: tr(entry.taskId, 150), date: dateField(entry.date),
      seconds: Number.isFinite(entry.seconds) ? Math.round(Math.max(0, entry.seconds)) : 0
    }), entry => entry.date && entry.seconds > 0);
    if (dict(raw.focus) && data.tasks.some(entry => entry.id === raw.focus.taskId)
      && Number.isFinite(raw.focus.started) && raw.focus.started > 0 && raw.focus.started <= Date.now()) {
      data.focus = { taskId: raw.focus.taskId, started: raw.focus.started };
    }
    return data;
  }

  function merge(local, imported) {
    const output = { ...local };
    for (const key of ["tasks", "habits", "journals", "research", "reports", "sessions"]) {
      const current = new Set(local[key].map(row => key === "reports" ? row.week : row.id));
      output[key] = [...local[key], ...imported[key].filter(row => {
        const identity = key === "reports" ? row.week : row.id;
        if (current.has(identity)) return false;
        current.add(identity);
        return true;
      })];
    }
    return output;
  }

  function read() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) return { data: normalize(JSON.parse(raw)), error: "" };
      const data = empty();
      localStorage.setItem(storageKey, JSON.stringify(data));
      return { data, error: "" };
    } catch {
      return { data: empty(), error: "暂时无法读取浏览器记录" };
    }
  }

  function write(data) {
    localStorage.setItem(storageKey, JSON.stringify(data));
  }

  function clearStorage() {
    localStorage.removeItem(storageKey);
  }

  function weekSnapshot(data, week) {
    const end = shift(week, 6);
    const within = (date) => date && date >= week && date <= end;
    return {
      week, end,
      tasks: data.tasks.filter(entry => within(entry.dueDate || entry.created) || within(entry.completed)),
      completed: data.tasks.filter(entry => within(entry.completed)).length,
      habits: data.habits.map(entry => ({
        title: entry.title,
        dates: entry.checks.filter(within)
      })).filter(entry => entry.dates.length),
      journals: data.journals.filter(entry => within(entry.date)),
      research: data.research.filter(entry => within(entry.date)),
      focus: data.sessions.filter(entry => within(entry.date)).reduce((sum, entry) => sum + entry.seconds, 0)
    };
  }

  function localReflection(entry) {
    const signals = [
      ["紧张或担忧", ["担心", "焦虑", "压力", "紧张", "害怕", "着急", "来不及"]],
      ["疲惫或挫败", ["累", "疲惫", "挫败", "失落", "难过", "失败", "卡住"]],
      ["轻松或积极", ["开心", "轻松", "放松", "高兴", "顺利", "松了一口气", "成就感"]],
      ["平静或专注", ["平静", "安心", "专注", "踏实"]]
    ];
    const findings = signals.map(([label, words]) => [label, words.filter(word => entry.body.includes(word))])
      .filter(([, words]) => words.length);
    const described = findings.length
      ? findings.map(([label, words]) => label + "（" + words.map(word => "“" + word + "”").join("、") + "）").join("；")
      : "文字中没有匹配到明显的情绪词，可以先回看你对当天心情的选择。";
    const chosen = entry.mood ? "\n你的自评心情｜" + entry.mood : "";
    const hint = findings.some(([label]) => label === "紧张或担忧")
      ? "哪一个具体情境让你感到压力？明天能为它做的最小一步是什么？"
      : "哪一个时刻对今天影响最大？你想把什么做法带到明天？";
    return "文字线索｜" + described + chosen + "\n\n反思提示｜" + hint;
  }

  function localReport(snapshot, selected) {
    const completed = snapshot.tasks.filter(entry => entry.completed && entry.completed >= snapshot.week && entry.completed <= snapshot.end);
    const habitCount = snapshot.habits.reduce((sum, entry) => sum + entry.dates.length, 0);
    const progress = snapshot.research.filter(entry => entry.progress);
    const blocked = snapshot.research.filter(entry => entry.blocker);
    const next = snapshot.research.map(entry => entry.next).filter(Boolean)
      .concat(snapshot.tasks.filter(entry => !entry.completed).map(entry => entry.title));
    const suggestions = [...new Set(next)].map(item => item.slice(0, 120)).slice(0, 5);
    const summary = [
      "本周完成",
      completed.length ? completed.map(entry => "• " + entry.title).join("\n") : "本周还没有任务完成记录。",
      "",
      "科研进展",
      progress.length ? progress.map(entry => "• " + entry.title + "｜" + entry.progress).join("\n") : "本周还没有填写科研进展。",
      "",
      "遇到的卡点",
      blocked.length ? blocked.map(entry => "• " + entry.title + "｜" + entry.blocker).join("\n") : "本周还没有填写科研卡点。",
      "",
      "生活回顾",
      "习惯打卡 " + habitCount + " 次，专注 " + Math.floor(snapshot.focus / 60) + " 分钟。"
    ];
    if (selected.length) summary.push("本次纳入的日记｜" + selected.map(entry => entry.title + (entry.mood ? "（" + entry.mood + "）" : "")).join("、"));
    return { summary: summary.join("\n"), suggestions };
  }

  function localMeeting(notes) {
    const lines = notes.split(/[\n；;]+/).map(line => line.trim()).filter(Boolean);
    const suggestions = lines.filter(line => /下一步|待办|需要|务必|请|补充|提交|复跑|确认|完成|安排|跟进/.test(line))
      .map(line => line.replace(/^(?:[-•*]|\d+[.、])\s*/, "").replace(/^(?:下一步|待办|行动项)[：:]\s*/, "").slice(0, 120));
    return { summary: suggestions.length ? "根据行动关键词提取了以下候选事项，请逐条核对。"
      : "没有找到带行动关键词的句子。可以在笔记里补充明确的下一步，再试一次。", suggestions: [...new Set(suggestions)].slice(0, 8) };
  }

  window.YantuData = { storageKey, taskCategories, researchTypes, statuses, moods, categories, localDate, asDate, shift, monday, shortDate,
    daysUntil, id, empty, demo, isDemoId, hasDemo, clearDemo, normalize, merge, read, write, clearStorage, task, weekSnapshot,
    localReflection, localReport, localMeeting };
})();

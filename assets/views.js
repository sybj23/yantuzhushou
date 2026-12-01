(function () {
  "use strict";

  const D = window.YantuData;
  const A = window.YantuAI;
  const labels = { today: "今日概览", planner: "日常规划", journal: "心情日记", research: "科研工作台", papers: "论文阅读", weekly: "每周复盘", settings: "数据与设置" };
  const iconPaths = {
    brand: '<path d="m2 19 7-12 5 8 3-4 5 8M5 19h14M17.5 5h.01"/>',
    home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-7h6v7"/>',
    list: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2m6 2V2M8 10l1 1 2-2m2 1h3m-8 5 1 1 2-2m2 1h3"/>',
    book: '<path d="M4 19V5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1 0-4h13M8 7h7m-7 4h5"/>',
    flask: '<path d="M9 3h6m-5 0v7l-5.8 8.8A1.4 1.4 0 0 0 5.4 21h13.2a1.4 1.4 0 0 0 1.2-2.2L14 10V3m-6 12h8m-6 3h.01m4 0h.01"/>',
    chart: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 15v-3m4 3V8m4 7v-5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M9.5 4.5 10 2h4l.5 2.5 2 .9 2.3-.9 2 3.5-1.8 1.6v2.8l1.8 1.6-2 3.5-2.3-.9-2 .9L14 20h-4l-.5-2.5-2-.9-2.3.9-2-3.5L5 12.4V9.6L3.2 8l2-3.5 2.3.9z" transform="translate(0 1)"/>',
    shield: '<path d="M12 22s7-3.3 7-9V5l-7-3-7 3v8c0 5.7 7 9 7 9z"/><path d="m9 12 2 2 4-4"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h.01m4 0h.01m4 0h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    pen: '<path d="m13.5 6.5 4 4M4 20l4.8-1 11-11a2.8 2.8 0 0 0-4-4l-11 11z"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
    apple: '<path d="M11.7 7c-3-2.5-7.7-.2-7.7 4.5 0 4 2.4 8.5 5.3 8.5 1.2 0 1.5-.6 2.7-.6 1.2 0 1.5.6 2.8.6 2.8 0 5.2-4.5 5.2-8.5 0-4.7-4.7-7-7.7-4.5M12 7c0-2 1.3-3.7 3.4-4"/>',
    activity: '<path d="M2 12h5l3-7 4 14 3-7h5"/>',
    leaf: '<path d="M20 4c-9 0-15 3-15 9a6 6 0 0 0 6 6c6 0 9-6 9-15ZM4 20l10-10"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
    upload: '<path d="M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4"/>',
    sparkle: '<path d="M10 2c.4 5.1 2.9 7.6 8 8-5.1.4-7.6 2.9-8 8-.4-5.1-2.9-7.6-8-8 5.1-.4 7.6-2.9 8-8Zm8 12v7m-3.5-3.5h7"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/>',
    play: '<path d="m8 5 11 7-11 7z"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    inbox: '<path d="m4 5-2 9v5h20v-5l-2-9zM2 14h6l2 3h4l2-3h6"/>',
    search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
    file: '<path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h6m-6 4h6"/>',
    graph: '<rect x="2" y="8" width="6" height="7" rx="1"/><rect x="16" y="2" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M8 11.5h4V5h4m-4 7v7h4"/>',
    grip: '<path d="M10 6h.01M14 6h.01M10 12h.01M14 12h.01M10 18h.01M14 18h.01" stroke-width="3"/>',
    link: '<path d="M14 10a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2m0-4a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2"/>',
    minus: '<path d="M5 12h14"/>',
    comment: '<path d="M4 4h16v12H9l-5 4zm4 5h8m-8 3h6"/>',
    network: '<circle cx="12" cy="6" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="m10.5 8.6-4 6.8m7-6.8 4 6.8M8 18h8"/>'
  };

  const e = (value) => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const icon = (name) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (iconPaths[name] || "") + '</svg>';
  const button = (action, text, symbol = "", style = "secondary", extra = "") => '<button type="button" class="button ' + style + '" data-action="' + action + '" ' + extra + '>' + (symbol ? icon(symbol) : "") + e(text) + '</button>';
  const rowButton = (action, title, symbol, record) => '<button type="button" class="icon-button row-action" data-action="' + action + '" data-id="' + e(record) + '" aria-label="' + e(title) + '" title="' + e(title) + '">' + icon(symbol) + '</button>';
  const tag = (text, tone = D.categories[text] || "neutral") => '<span class="tag ' + tone + '">' + e(text) + '</span>';
  const badge = (symbol, tone = "green") => '<span class="icon-tile ' + tone + '">' + icon(symbol) + '</span>';
  const empty = (message, symbol = "inbox") => '<div class="empty">' + icon(symbol) + '<p>' + e(message) + '</p></div>';
  const safeText = (text) => '<div class="plain-text">' + e(text) + '</div>';
  const actionId = (id) => 'data-id="' + e(id) + '"';
  const upperLink = (link, text) => '<a class="quiet-link" href="#' + link + '">' + text + icon("chevron") + '</a>';

  function header(title, subtitle, action = "") {
    return '<section class="page-heading"><div><h1>' + e(title) + '</h1><p>' + e(subtitle) + '</p></div>' + action + '</section>';
  }

  function panel(title, symbol, content, controls = "", tone = "green", description = "") {
    return '<section class="panel"><div class="panel-head"><div class="panel-title">' + badge(symbol, tone) + '<div><h2>' + title + '</h2>'
      + (description ? '<p>' + e(description) + '</p>' : '') + '</div></div>' + controls + '</div>' + content + '</section>';
  }

  function sortedTasks(tasks) {
    return [...tasks].sort((a, b) => Number(Boolean(a.completed)) - Number(Boolean(b.completed))
      || (a.dueDate || "9999").localeCompare(b.dueDate || "9999") || (a.time || "99").localeCompare(b.time || "99"));
  }

  function dueLabel(entry, today) {
    if (!entry.dueDate) return "未设截止";
    const date = entry.dueDate === today ? "今天" : D.shortDate(entry.dueDate);
    return date + (entry.time ? " " + entry.time : "");
  }

  function taskRow(entry, today, controls = false) {
    const context = controls ? dueLabel(entry, today) : entry.time || "全天";
    const classes = entry.completed ? " completed" : "";
    return '<div class="task-row' + classes + '"><button type="button" class="check-button" role="checkbox" aria-checked="' + Boolean(entry.completed)
      + '" aria-label="' + e(entry.title) + '" data-action="toggle-task" ' + actionId(entry.id) + '>' + icon("check") + '</button>'
      + '<button type="button" class="text-button task-title" data-action="edit-task" ' + actionId(entry.id) + '>' + e(entry.title) + '</button>'
      + '<div class="task-meta">' + tag(entry.category) + '<span class="task-time">' + icon("clock") + e(context) + '</span></div>'
      + (controls ? '<div class="row-tools">' + (!entry.completed ? rowButton("focus", "开始专注", "play", entry.id) : "") + rowButton("edit-task", "编辑任务", "pen", entry.id) + '</div>' : '')
      + '</div>';
  }

  function habitRow(entry, today, editing) {
    const checked = entry.checks.includes(today);
    const tone = { apple: "amber", activity: "rose", book: "blue", leaf: "green" }[entry.icon];
    return '<div class="habit-row">' + badge(entry.icon, tone) + '<div class="habit-name"><strong>' + e(entry.title) + '</strong>'
      + (editing ? '<small>累计打卡 ' + entry.checks.length + ' 天</small>' : '') + '</div>'
      + (editing ? rowButton("edit-habit", "编辑习惯", "pen", entry.id) : '')
      + '<button type="button" class="habit-check' + (checked ? ' checked' : '') + '" role="checkbox" aria-checked="' + checked
      + '" aria-label="' + e(entry.title) + '" data-action="toggle-habit" ' + actionId(entry.id) + '>' + icon(checked ? "check" : "plus") + '</button></div>';
  }

  function deadlineRows(tasks, today) {
    if (!tasks.length) return empty("暂无待处理的截止事项。", "calendar");
    return '<div class="deadline-list">' + tasks.map(entry => {
      const remaining = D.daysUntil(today, entry.dueDate);
      const date = D.asDate(entry.dueDate);
      const dayLabel = remaining < 0 ? "逾期 " + -remaining + " 天" : remaining === 0 ? "今天" : "还有 " + remaining + " 天";
      return '<button type="button" class="deadline-row" data-action="edit-task" ' + actionId(entry.id)
        + '><span class="date-block"><strong>' + date.getDate() + '</strong><small>' + (date.getMonth() + 1) + '月</small></span>'
        + '<span class="deadline-name"><strong>' + e(entry.title) + '</strong><small>' + e(entry.category + (entry.time ? " · " + entry.time : "")) + '</small></span>'
        + tag(dayLabel, remaining <= 0 ? "amber" : "neutral") + '</button>';
    }).join("") + '</div>';
  }

  function dayTasks(tasks, today) {
    return tasks.filter(entry => entry.dueDate === today || (!entry.dueDate && entry.created === today) || entry.completed === today);
  }

  function deadlines(tasks, today) {
    return sortedTasks(tasks.filter(entry => !entry.completed && entry.dueDate && entry.dueDate <= D.shift(today, 7)));
  }

  function stat(label, value, denominator, symbol, tone, foot, destination) {
    const fraction = denominator > 0 ? Math.min(100, value / denominator * 100) : 0;
    const ring = denominator === null ? '' : '<span class="stat-ring" style="--stat-ring-target:' + fraction + '%" aria-hidden="true"></span>';
    return '<a class="stat-card' + (ring ? ' with-ring' : '') + '" href="#' + destination + '">' + badge(symbol, tone) + '<div class="stat-label">' + e(label)
      + '</div><div class="stat-value">' + e(value) + (denominator === null ? "" : '<span> / ' + e(denominator) + '</span>')
      + '</div>' + ring + '<div class="stat-foot">' + e(foot) + '</div></a>';
  }

  function todayView(data, today, activity) {
    const daily = dayTasks(data.tasks, today);
    const completed = daily.filter(entry => entry.completed).length;
    const habits = data.habits.filter(entry => !entry.archived);
    const checked = habits.filter(entry => entry.checks.includes(today)).length;
    const openResearch = data.research.filter(entry => entry.status === "进行中").length;
    const weeklyEntries = D.weekSnapshot(data, D.monday(today)).journals.length;
    const fullDate = new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric", weekday: "long" }).format(D.asDate(today)).replace(/日(?=星期)/, "日 · ");
    const date = '<span class="date-pill">' + icon("calendar") + e(fullDate) + '</span>';
    const description = daily.length || habits.length
      ? '今天还有 <b>' + (daily.length - completed) + '</b> 项待办和 <b>' + (habits.length - checked) + '</b> 项习惯待完成。'
      : "从一条待办或一篇日记开始记录今天。";
    const hero = '<section class="hero"><div class="hero-copy">'
      + '<h2>你好，研究者<span>。</span></h2><p>' + description + '</p><div class="button-row">'
      + button("new-task", "添加任务", "plus", "hero-primary") + button("new-journal", "写日记", "pen", "hero-secondary")
      + '</div></div></section>';
    const stats = '<section class="stats-grid" aria-label="今日统计">'
      + stat("今日任务", completed, daily.length, "list", "green", "已完成 / 总任务", "planner")
      + stat("习惯打卡", checked, habits.length, "target", "amber", "已打卡 / 每日习惯", "planner")
      + stat("科研事项", openResearch, null, "flask", "lavender", "进行中的科研事项", "research")
      + stat("日记记录", weeklyEntries, null, "book", "blue", "本周写下的日记", "journal") + '</section>';
    const due = deadlines(data.tasks, today).filter(entry => entry.dueDate !== today);
    const taskContent = daily.length ? '<div class="progress-line"><div class="progress-track"><span style="width:'
      + (completed / daily.length * 100) + '%"></span></div><span>' + completed + ' / ' + daily.length + ' 项已完成</span></div>'
      + '<div class="task-list">' + sortedTasks(daily).slice(0, 6).map(entry => taskRow(entry, today)).join("") + '</div>'
      : empty("今天还没有安排任务。", "list");
    const habitContent = habits.length ? '<div class="habit-list">' + habits.slice(0, 5).map(entry => habitRow(entry, today, false)).join("") + '</div>'
      : empty("添加一个习惯，开始每天打卡。", "target");
    const chart = window.YantuAnalytics;
    const start = D.shift(today, -6);
    return header("今日概览", "把待办、习惯与科研进展放在一个地方。", date) + hero + stats
      + '<div class="analytics-grid">' + chart.trend(data, start, today, { title: "近 7 天活动", ...activity })
      + chart.habitCalendar(data.habits, start, today) + '</div>'
      + '<div class="dashboard-grid"><div class="dashboard-column">' + panel("今日任务", "list", taskContent, upperLink("planner", "查看全部"))
      + panel("临近截止", "calendar", deadlineRows(due.slice(0, 4), today), upperLink("planner", "查看规划"), "blue", "未来 7 天及已逾期事项")
      + '</div><div class="dashboard-column">' + panel("每日习惯", "target", habitContent, button("new-habit", "添加", "plus", "compact"), "amber", "分日记录你的打卡")
      + panel("最新科研记录", "flask", researchMini(data.research), upperLink("research", "查看科研"), "lavender") + '</div></div>';
  }

  function researchMini(records) {
    const latest = [...records].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2);
    if (!latest.length) return empty("还没有科研记录。", "flask");
    return '<div class="research-mini">' + latest.map(entry => '<button type="button" class="mini-row" data-action="edit-research" '
      + actionId(entry.id) + '><span><strong>' + e(entry.title) + '</strong><small>' + e(entry.next || entry.type) + '</small></span>' + tag(entry.type) + '</button>').join("") + '</div>';
  }

  function chips(values, chosen, action) {
    return '<div class="chips" aria-label="筛选">' + values.map(value => '<button type="button" class="chip' + (chosen === value ? " active" : "")
      + '" aria-pressed="' + (chosen === value) + '" data-action="' + action + '" data-value="' + e(value) + '">' + e(value) + '</button>').join("") + '</div>';
  }

  function plannerView(data, today, filter) {
    const options = ["全部任务", "今日", "待完成", "已完成"];
    const tasks = sortedTasks(filter === "今日" ? dayTasks(data.tasks, today) : data.tasks.filter(entry =>
      filter === "待完成" ? !entry.completed : filter === "已完成" ? entry.completed : true));
    const allDated = data.tasks.filter(entry => entry.dueDate && !entry.completed);
    const habits = data.habits.filter(entry => !entry.archived);
    const focus = data.focus ? data.tasks.find(entry => entry.id === data.focus.taskId) : null;
    const focusCard = focus
      ? '<div class="focus-strip">' + badge("clock") + '<div><strong>正在专注 · ' + e(focus.title) + '</strong><small data-focus-clock>00:00</small></div>'
        + button("focus", "查看计时", "clock", "secondary", actionId(focus.id)) + '</div>' : '';
    const habitsContent = (habits.length ? '<div class="habit-list">' + habits.map(entry => habitRow(entry, today, true)).join("") + '</div>' : empty("还没有设置每日习惯。", "target"))
      + (data.habits.length ? '<div class="panel-bottom">' + button("habit-history", "查看打卡历史", "calendar", "compact") + '</div>' : '');
    return header("日常规划", "安排一次性待办，给想坚持的事情设置每日打卡。", button("new-task", "添加任务", "plus", "primary"))
      + focusCard + '<div class="dashboard-grid"><div class="dashboard-column">'
      + panel("我的任务", "list", chips(options, filter, "filter-tasks") + (tasks.length
        ? '<div class="task-list">' + tasks.map(entry => taskRow(entry, today, true)).join("") + '</div>' : empty("此筛选下没有任务。")), tag(tasks.length + " 项"))
      + '</div><div class="dashboard-column">' + panel("每日习惯", "target", habitsContent, button("new-habit", "添加", "plus", "compact"), "amber")
      + panel("截止日历", "calendar", deadlineRows(deadlines(data.tasks, today), today), allDated.length
        ? button("export-calendar", "导出日历", "download", "compact") : "", "blue", "未来 7 天及已逾期事项") + '</div></div>';
  }

  function journalView(data, journalId) {
    const list = [...data.journals].sort((a, b) => b.date.localeCompare(a.date));
    const entry = list.find(row => row.id === journalId) || list[0];
    let content = empty("还没有日记。点击「写日记」记录今天。", "book");
    if (entry) {
      content = '<article class="journal-detail"><div class="detail-head"><div><div class="meta-line">' + icon("calendar") + e(D.shortDate(entry.date))
        + (entry.mood ? tag(entry.mood, "green") : '') + '</div><h2>' + e(entry.title) + '</h2></div>'
        + rowButton("edit-journal", "编辑日记", "pen", entry.id) + '</div>' + safeText(entry.body)
        + '<div class="journal-actions button-row">' + button("reflect", "情绪分析", "sparkle", "soft", actionId(entry.id))
        + button("export-txt", "导出 TXT", "download", "secondary", actionId(entry.id))
        + button("export-docx", "导出 Word", "download", "secondary", actionId(entry.id)) + '</div>'
        + (entry.analysis ? '<div class="insight"><div class="insight-title">' + icon("sparkle") + '<strong>情绪反思</strong>'
          + tag(entry.analysis.source, "green") + '</div>' + safeText(entry.analysis.summary) + '</div>' : '') + '</article>';
    }
    const selector = list.length ? '<div class="journal-list">' + list.map(row => '<button type="button" class="journal-choice' + (row.id === entry.id ? " selected" : "")
      + '" data-action="select-journal" ' + actionId(row.id) + ' aria-pressed="' + (row.id === entry.id) + '"><span>' + e(D.shortDate(row.date)) + '</span>'
      + '<strong>' + e(row.title) + '</strong><small>' + e(row.body) + '</small></button>').join("") + '</div>' : empty("暂无记录", "book");
    return header("心情日记", "记录今天发生的事，回顾文字里的情绪线索。", button("new-journal", "写日记", "pen", "primary"))
      + '<div class="journal-grid">' + panel("日记列表", "book", selector, tag(list.length + " 篇"), "blue") + '<section class="panel journal-panel">' + content + '</section></div>';
  }

  function researchView(data, filter) {
    const items = data.research.filter(entry => filter === "全部记录" || entry.type === filter).sort((a, b) => b.date.localeCompare(a.date));
    const card = (entry) => '<article class="panel research-card"><div class="research-meta">' + tag(entry.type) + tag(entry.status)
      + rowButton("edit-research", "编辑科研记录", "pen", entry.id) + '</div><h2>' + e(entry.title) + '</h2><div class="meta-line">'
      + icon("calendar") + e(D.shortDate(entry.date)) + '</div><dl><div><dt>当前进度</dt><dd>' + e(entry.progress || "待记录") + '</dd></div>'
      + '<div><dt>遇到的卡点</dt><dd>' + e(entry.blocker || "待记录") + '</dd></div><div><dt>下一步</dt><dd>' + e(entry.next || "待记录")
      + '</dd></div></dl>' + (entry.type === "组会记录" ? '<div class="panel-bottom">'
        + button("meeting", "提取行动项", "sparkle", "compact", actionId(entry.id)) + '</div>' : '') + '</article>';
    const actions = '<div class="button-row"><a class="button secondary" href="#papers">' + icon("file") + '论文阅读</a>'
      + button("meeting", "组会速记", "sparkle", "secondary") + button("new-research", "添加科研记录", "plus", "primary") + '</div>';
    return header("科研工作台", "留住读过的论文、跑过的实验和组会上确定的下一步。", actions)
      + '<div class="filter-line">' + chips(["全部记录", ...D.researchTypes], filter, "filter-research") + '</div>'
      + (items.length ? '<div class="research-grid">' + items.map(card).join("") + '</div>'
        : '<div class="panel">' + empty("此类别还没有科研记录。", "flask") + '</div>');
  }

  function weeklyView(data, week, today, draft, activity) {
    const snapshot = D.weekSnapshot(data, week);
    const report = data.reports.find(entry => entry.week === week);
    const habitCount = snapshot.habits.reduce((sum, entry) => sum + entry.dates.length, 0);
    const label = D.shortDate(week) + " – " + D.shortDate(snapshot.end) + (D.monday(today) === week ? " · 本周" : "");
    const selection = '<div class="week-switch">' + rowButton("previous-week", "上一周", "left", week)
      + '<strong>' + e(label) + '</strong>' + rowButton("next-week", "下一周", "chevron", week) + '</div>';
    const summary = report ? '<div class="report-content"><form id="report-form"><label class="field"><span class="sr-only">周报正文</span>'
      + '<textarea name="body" rows="10" maxlength="20000" required>\n' + e(draft ?? report.body) + '</textarea></label><div class="button-row">'
      + '<button type="submit" class="button primary">' + icon("check") + '保存修改</button>'
      + button("export-report", "导出 TXT", "download", "secondary") + tag(report.source, "green") + '</div></form>'
      + (report.suggestions.length ? '<h3>下周行动建议</h3><div class="suggestions">' + report.suggestions.map((title, i) =>
        '<div class="suggestion"><span>' + e(title) + '</span>' + button("add-suggestion", "加入规划", "plus", "compact", 'data-value="' + i + '"') + '</div>').join("") + '</div>' : '') + '</div>'
      : empty("生成周报后，可以在这里编辑总结并把建议加入规划。", "sparkle");
    return header("每周复盘", "查看本周的安排和进展，给下周留下可执行的计划。", selection)
      + '<div class="stats-grid" aria-label="本周统计">' + stat("完成任务", snapshot.completed, snapshot.tasks.length, "list", "green", "本周完成 / 计入任务", "planner")
      + stat("习惯打卡", habitCount, null, "target", "amber", "本周累计次数", "planner")
      + stat("科研记录", snapshot.research.length, null, "flask", "lavender", "本周记录数", "research")
      + stat("专注时长", Math.floor(snapshot.focus / 60) + " 分钟", null, "clock", "blue", "来自专注计时", "planner") + '</div>'
      + '<div class="dashboard-grid weekly-grid"><div class="dashboard-column">' + panel("可编辑周报", "sparkle", summary, button("generate-report", report ? "重新生成" : "生成周报", "sparkle", "soft"))
      + '</div><div class="dashboard-column">' + window.YantuAnalytics.trend(data, week, today, { title: "每周活动", compact: true, ...activity })
      + panel("本周日记", "book", snapshot.journals.length ? '<div class="simple-list">' + snapshot.journals.map(entry => '<div><span>' + e(entry.title)
        + '</span><small>' + e(D.shortDate(entry.date)) + '</small></div>').join("") + '</div>' : empty("本周没有日记记录。", "book"), "", "blue") + '</div></div>';
  }

  function settingsView(data, ai, storageError) {
    const count = data.tasks.length + data.habits.length + data.journals.length + data.research.length + data.reports.length;
    const demo = D.hasDemo(data);
    const demoContent = '<div class="settings-body"><p>' + (demo ? "已加载样例。清除时会保留你自己创建的记录。"
      : "加载一组示例任务、习惯、专注记录、日记和科研条目，体验仪表盘与周报。") + '</p>'
      + '<div class="button-row sample-actions">' + button("add-demo", "添加样例数据", "plus", "primary", demo ? "disabled" : "")
      + (demo ? button("clear-demo", "清除样例数据", "trash", "danger") : "") + '</div></div>';
    const control = '<div class="settings-body"><p>完整备份包含工作台记录、导入的论文 PDF、阅读笔记和图谱。导入时可合并新记录，也可从备份恢复整个工作台。</p>'
      + '<div class="button-row">' + button("export-backup", "导出 JSON", "download", "primary") + button("import-backup", "导入 JSON", "upload")
      + '</div><div class="meta-line">' + icon("shield") + (storageError ? e(storageError) : '浏览器本地存储 · 当前 ' + count + ' 条主要记录') + '</div></div>';
    const reset = '<div class="settings-body"><p>删除此浏览器里的工作台记录、论文库和模型设置。</p>'
      + button("clear-local-data", "清除本地数据", "trash", "danger") + '</div>';
    const preset = A.presets[ai.provider];
    const choices = Object.entries(A.presets).map(([id, value]) => '<option value="' + id + '"'
      + (id === ai.provider ? ' selected' : '') + '>' + e(value.label) + '</option>').join("");
    const configuration = '<div class="settings-body"><p>选择大模型，填入对应平台的 API Key。分析前可以预览并确认本次发送的内容。</p>'
      + '<form id="ai-settings" class="stack"><label class="field"><span>选择模型</span><select name="provider" aria-describedby="ai-default-model">'
      + choices + '</select><small id="ai-default-model">' + e("默认模型 · " + preset.model) + '</small></label>'
      + '<label class="field"><span>API Key</span><input name="key" type="password" maxlength="500" autocomplete="off" autocapitalize="off" spellcheck="false" '
      + 'placeholder="' + e(ai.remember ? "此浏览器已记住 API Key" : ai.key ? "已为当前页面设置 API Key" : "输入 " + preset.account + "的 API Key") + '">'
      + '<small>测试连接只发送固定测试文本。</small></label>'
      + '<label class="checkbox-row"><input type="checkbox" name="remember-key"' + (ai.remember ? ' checked' : '')
      + '><span><strong>在此浏览器记住 API Key</strong><small>勾选后刷新仍可使用。JSON 备份不包含密钥。</small></span></label>'
      + '<details class="connection-details"' + (ai.endpoint || ai.model ? ' open' : '') + '><summary>高级设置</summary><div class="stack">'
      + '<label class="field"><span>自定义模型 ID（可选）</span><input name="model" maxlength="160" autocomplete="off" value="' + e(ai.model)
      + '" placeholder="' + e(preset.model) + '"></label>'
      + '<label class="field"><span>自定义 API 地址（可选）</span><input name="endpoint" inputmode="url" maxlength="650" autocomplete="off" spellcheck="false" value="'
      + e(ai.endpoint) + '" placeholder="' + e(preset.endpoint) + '"><small>留空使用预设接口。使用自定义地址时，密钥会发送到该地址。</small></label>'
      + (ai.legacy ? '<div>' + button("load-legacy-ai", "填入旧版配置", "settings", "compact") + '</div>' : '') + '</div></details>'
      + '<div class="button-row"><button class="button primary" type="submit">' + icon("check") + '保存配置</button>'
      + '<button class="button secondary" type="submit" name="operation" value="test">' + icon("network") + '测试连接</button>'
      + button("clear-key", "清除密钥", "x", "secondary", ai.key ? "" : "hidden") + tag(ai.key ? "当前启用 " + preset.label : "本地模式", "green")
      + '</div><p id="ai-connection-result" class="connection-result" role="status" hidden></p></form></div>';
    return header("数据与设置", "备份工作台中的记录，也可以为需要的分析接入大模型。")
      + '<div class="dashboard-grid"><div class="dashboard-column">' + panel("数据备份", "shield", control)
      + panel("样例数据", "book", demoContent, "", "amber") + panel("重置工作台", "trash", reset, "", "rose") + '</div><div class="dashboard-column">'
      + panel("大模型连接", "sparkle", configuration, "", "lavender", "兼容 Chat Completions 接口") + '</div></div>';
  }

  window.YantuView = { labels, e, icon, button, rowButton, tag, badge, empty, safeText, actionId, dueLabel, deadlines, deadlineRows,
    todayView, plannerView, journalView, researchView, weeklyView, settingsView };
})();

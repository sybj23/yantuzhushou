(function () {
  "use strict";

  const D = window.YantuData;
  const V = window.YantuView;
  const metrics = {
    habits: { label: "习惯打卡", total: "累计打卡", unit: "次" },
    tasks: { label: "完成任务", total: "累计完成", unit: "项" },
    focus: { label: "专注时长", total: "累计专注", unit: "分钟" }
  };

  const minutes = seconds => Math.round(seconds / 6) / 10;
  const weekdays = ["日", "一", "二", "三", "四", "五", "六"];

  function timeline(start, today) {
    return Array.from({ length: 7 }, (_, i) => {
      const date = D.shift(start, i);
      const parsed = D.asDate(date);
      return { date, day: parsed.getDate(), month: parsed.getMonth() + 1,
        weekday: "周" + weekdays[parsed.getDay()], future: date > today, today: date === today,
        habits: 0, tasks: 0, focus: 0 };
    });
  }

  function outcomes(data, days) {
    const byDate = new Map(days.filter(day => !day.future).map(day => [day.date, day]));
    for (const habit of data.habits) {
      for (const date of habit.checks) {
        const day = byDate.get(date);
        if (day) day.habits++;
      }
    }
    for (const task of data.tasks) {
      const day = byDate.get(task.completed);
      if (day) day.tasks++;
    }
    for (const session of data.sessions) {
      const day = byDate.get(session.date);
      if (day) day.focus += session.seconds;
    }
  }

  function stepSize(values, focus) {
    const wanted = Math.max(focus ? 5 : 1, Math.max(...values) / 4);
    const power = Math.pow(10, Math.floor(Math.log10(wanted)));
    return [1, 2, 5, 10].find(factor => factor * power >= wanted) * power;
  }

  function trend(data, start, today, { title, metric = "habits", selected = "", compact = false }) {
    const days = timeline(start, today);
    outcomes(data, days);
    const definition = metrics[metric];
    const focus = metric === "focus";
    const values = days.map(day => focus ? minutes(day.focus) : day[metric]);
    const total = focus ? minutes(days.reduce((sum, day) => sum + day.focus, 0)) : values.reduce((sum, value) => sum + value, 0);
    const step = stepSize(values, focus);
    const selectedDay = days.find(day => !day.future && day.date === selected) || days.findLast(day => !day.future);
    const readouts = days.map((day, index) => D.shortDate(day.date) + " · "
      + (day.future ? "尚未到来" : definition.label + " " + values[index] + " " + definition.unit));
    const range = D.shortDate(start) + " – " + D.shortDate(days[6].date);
    const switches = '<div class="activity-switch" aria-label="统计指标">' + Object.entries(metrics).map(([name, item]) =>
      '<button type="button" class="activity-switch-button" data-action="activity-metric" data-value="' + name
      + '" aria-pressed="' + (name === metric) + '">' + item.label + '</button>').join("") + '</div>';
    const columns = days.map((day, i) => {
      const value = values[i];
      const height = value / (4 * step) * 100;
      const label = compact ? day.weekday : day.month + "/" + day.day;
      return '<button type="button" class="activity-day' + (day.today ? ' is-today' : '')
        + '" data-action="activity-day" data-value="' + day.date + '" data-reading="' + V.e(readouts[i])
        + '" aria-pressed="' + (day === selectedDay) + '" aria-label="' + V.e(readouts[i])
        + '" title="' + V.e(readouts[i]) + '"' + (day.future ? ' disabled' : '') + '>'
        + '<span class="activity-bar-space" aria-hidden="true">'
        + (value > 0 ? '<span class="activity-bar" style="--activity-height:' + height + '%;--activity-delay:' + (i * 42)
          + 'ms"><span class="activity-bar-count">' + value + '</span></span>' : '<span class="activity-bar-zero"></span>')
        + '</span><span class="activity-date" aria-hidden="true">' + label + '</span></button>';
    }).join("");
    return '<section class="panel activity-chart' + (compact ? ' activity-compact' : '') + '" data-metric="' + metric
      + '" aria-label="' + V.e(title) + '"><div class="activity-heading"><div class="panel-title">'
      + V.badge("chart", "green") + '<div><h2>' + V.e(title) + '</h2><p>' + V.e(range) + '</p></div></div>'
      + switches + '</div><div class="activity-summary"><div class="activity-total"><span>' + definition.total + '</span><strong>'
      + total + '</strong><span>' + definition.unit + '</span></div><p class="activity-reading" aria-live="polite">'
      + V.e(selectedDay ? readouts[days.indexOf(selectedDay)] : "这一周尚未开始") + '</p></div>'
      + '<div class="activity-plot"><div class="activity-axis" aria-hidden="true">'
      + [4, 3, 2, 1, 0].map(level => '<span>' + level * step + '</span>').join("")
      + '</div><div class="activity-bounds"><div class="activity-guides" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>'
      + '<div class="activity-days">' + columns + '</div></div></div></section>';
  }

  function selectDay(chart, day) {
    for (const button of chart.querySelectorAll('[data-action="activity-day"]')) {
      button.setAttribute("aria-pressed", String(button.dataset.value === day));
    }
    const selected = chart.querySelector('[data-action="activity-day"][aria-pressed="true"]');
    if (selected) chart.querySelector(".activity-reading").textContent = selected.dataset.reading;
  }

  function habitCalendar(habits, start, today) {
    const days = timeline(start, today);
    const entries = habits.filter(habit => !habit.archived || days.some(day => habit.checks.includes(day.date)));
    const body = entries.length ? '<div class="habit-table-wrap"><table class="habit-table" aria-label="最近七天每日习惯打卡">'
      + '<thead><tr><th scope="col">习惯</th>' + days.map(day => '<th scope="col"' + (day.today ? ' class="is-today"' : '')
        + '><span aria-label="' + V.e(D.shortDate(day.date)) + '">' + day.day + '</span></th>').join("") + '<th scope="col">天数</th></tr></thead>'
      + '<tbody>' + entries.map(habit => {
        let total = 0;
        const cells = days.map(day => {
          const checked = habit.checks.includes(day.date);
          total += Number(checked);
          const status = checked ? "已打卡" : "暂无记录";
          return '<td title="' + V.e(D.shortDate(day.date) + " · " + status) + '"><span class="habit-cell'
            + (checked ? ' checked' : '') + '" aria-hidden="true">' + (checked ? V.icon("check") : '') + '</span><span class="sr-only">' + status + '</span></td>';
        }).join("");
        return '<tr><th scope="row" title="' + V.e(habit.title) + '">' + V.e(habit.title) + '</th>' + cells + '<td class="habit-days-count">'
          + total + '</td></tr>';
      }).join("") + '</tbody></table></div>'
      + '<div class="habit-legend"><span><i></i>已打卡</span><span><i></i>暂无记录</span></div>'
      : '<div class="habit-chart-empty">' + V.empty("添加每日习惯后，这里会记录打卡情况。", "target")
        + V.button("new-habit", "新建习惯", "plus", "compact") + '</div>';
    return '<section class="panel habit-calendar"><div class="activity-heading"><div class="panel-title">' + V.badge("target", "amber")
      + '<div><h2>习惯日历</h2><p>最近 7 天的逐项打卡</p></div></div></div>' + body + '</section>';
  }

  window.YantuAnalytics = { metrics, trend, selectDay, habitCalendar };
})();

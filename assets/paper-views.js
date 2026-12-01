(function () {
  "use strict";

  const V = window.YantuView;
  const { kinds } = window.YantuPaperStore;
  const N = { width: 210, height: 110 };
  const tones = { annotation: "amber", reflection: "lavender", summary: "green" };
  const button = (action, label, icon = "", style = "secondary", id = "") => '<button type="button" class="button '
    + style + '" data-paper-action="' + action + '"' + (id ? ' data-id="' + V.e(id) + '"' : '') + '>'
    + (icon ? V.icon(icon) : "") + V.e(label) + '</button>';
  const iconButton = (action, label, icon, extra = "") => '<button type="button" class="icon-button paper-icon-button" data-paper-action="'
    + action + '" title="' + label + '" aria-label="' + label + '" ' + extra + '>' + V.icon(icon) + '</button>';
  const typeTag = note => V.tag(kinds[note.kind], tones[note.kind]);
  const meta = paper => [paper.authors, paper.year, paper.pageCount + " 页"].filter(Boolean).map(V.e).join(" · ");
  const preview = (text, length = 140) => text.length > length ? text.slice(0, length - 1) + "…" : text;
  const noteLabel = note => note.title || preview(note.body.trim().replace(/\s+/g, " "), 40);

  function library(records, busy, error, fileProtocol) {
    const message = busy ? '<p class="paper-notice" role="status">正在读取并保存 PDF…</p>' : "";
    const grid = records.length ? '<div class="paper-library-grid">' + records.map(paper => '<article class="panel paper-library-card">'
      + '<div class="paper-library-meta">' + V.badge("file", "green") + '<span class="tag neutral">PDF</span></div>'
      + '<h2><button class="text-button" type="button" data-paper-action="open" data-id="' + V.e(paper.id) + '">' + V.e(paper.title) + '</button></h2>'
      + '<p>' + meta(paper) + '</p><footer><span>读至第 ' + paper.lastPage + ' 页 · ' + paper.notes.length + ' 条笔记</span>'
      + button("open", "继续阅读", "book", "compact", paper.id) + '</footer></article>').join("") + '</div>'
      : '<div class="panel paper-drop" data-pdf-drop><div class="paper-drop-icon">' + V.icon("file")
      + '</div><h2>导入第一篇论文</h2><p>打开 PDF 阅读，选中段落做批注，再把笔记连成图谱。</p>'
      + button("import", "选择 PDF", "upload", "primary") + '<small>也可以将 PDF 拖到这里</small></div>';
    return '<section class="page-heading"><div><h1>论文阅读</h1><p>在浏览器里阅读论文、保存批注和整理研究思路。</p></div>'
      + (records.length ? button("import", "导入 PDF", "upload", "primary") : '') + '</section>'
      + '<input type="file" id="paper-import" accept="application/pdf,.pdf" hidden>'
      + (fileProtocol ? '<p class="paper-notice">请通过 README 中的本地预览地址或 GitHub Pages 打开网页以使用 PDF 阅读器。</p>' : '')
      + message + (error ? '<p class="paper-notice error" role="alert">' + V.e(error) + '</p>' : grid);
  }

  function header(paper, tab) {
    const tabs = { read: ["阅读批注", "book"], card: ["阅读卡", "file"], graph: ["笔记图谱", "graph"] };
    return '<div class="paper-title-area"><div>' + button("library", "返回论文库", "left", "compact") + '<h1>' + V.e(paper.title)
      + '</h1><p>' + meta(paper) + '</p></div>' + button("export-notes", "导出笔记", "download", "secondary") + '</div>'
      + '<div class="paper-tabs" aria-label="论文工作区">' + Object.entries(tabs).map(([id, [label, icon]]) => '<button type="button" class="paper-tab'
      + (id === tab ? " active" : "") + '" aria-pressed="' + (id === tab) + '" data-paper-action="tab" data-id="' + id + '">'
      + V.icon(icon) + V.e(label) + '</button>').join("") + '</div>';
  }

  function notes(paper, state) {
    const sorted = [...paper.notes].sort((a, b) => Number(b.anchor?.page === state.page) - Number(a.anchor?.page === state.page)
      || b.createdAt - a.createdAt);
    return '<div class="panel-head"><div class="panel-title">' + V.badge("comment", "amber")
      + '<div><h2>阅读笔记</h2><p>共 ' + sorted.length + ' 条</p></div></div>' + button("new-note", "新建笔记", "plus", "compact")
      + '</div><div class="reading-note-list">' + (sorted.length ? sorted.map(note => '<article class="reading-note'
        + (note.id === state.active ? " active" : "") + '"><div class="reading-note-meta">' + typeTag(note)
        + (note.anchor ? '<span>第 ' + note.anchor.page + ' 页</span>' : '') + iconButton("edit-note", "编辑笔记", "pen", 'data-id="' + V.e(note.id) + '"')
        + '</div>' + (note.title ? '<h3>' + V.e(note.title) + '</h3>' : '') + '<p>' + V.e(preview(note.body)) + '</p>'
        + (note.anchor?.quote ? '<blockquote>' + V.e(preview(note.anchor.quote, 105)) + '</blockquote>' : '')
        + '<div class="button-row">' + (note.anchor ? button("source", "定位原文", "file", "compact", note.id) : '')
        + button("in-graph", "图谱中查看", "graph", "compact", note.id) + '</div></article>').join("")
        : V.empty("选中 PDF 文字后点击「批注所选文字」，也可以直接写感悟或总结。", "comment")) + '</div>';
  }

  function reader(paper, state) {
    const zoom = Math.round(state.zoom * 100);
    return '<div class="paper-reader-grid"><section class="panel pdf-viewer" aria-label="PDF 阅读器"><div class="pdf-toolbar">'
      + '<div class="pdf-tool-group">' + iconButton("prev-page", "上一页", "left", state.page === 1 ? "disabled" : "")
      + '<label class="pdf-page-input"><span class="sr-only">页码</span><input type="number" min="1" max="' + paper.pageCount
      + '" value="' + state.page + '" data-pdf-page aria-label="页码"><span>/ ' + paper.pageCount + '</span></label>'
      + iconButton("next-page", "下一页", "chevron", state.page === paper.pageCount ? "disabled" : "") + '</div>'
      + '<div class="pdf-tool-group">' + iconButton("pdf-smaller", "缩小 PDF", "minus", state.zoom <= .75 ? "disabled" : "")
      + '<span class="pdf-zoom">' + zoom + '%</span>' + iconButton("pdf-bigger", "放大 PDF", "plus", state.zoom >= 3 ? "disabled" : "") + '</div>'
      + '<button class="button compact pdf-annotate" data-paper-action="annotate" type="button" disabled>'
      + V.icon("comment") + '批注所选文字</button></div>'
      + '<div class="pdf-scroll" data-pdf-scroll aria-busy="true"><div class="pdf-stage" data-pdf-stage></div>'
      + '<p class="pdf-feedback" data-pdf-feedback role="status">正在渲染 PDF…</p></div>'
      + '<p class="pdf-caption" data-pdf-caption>拖选片段后可添加批注。</p></section>'
      + '<aside class="panel paper-notes-panel" data-paper-notes>' + notes(paper, state) + '</aside></div>';
  }

  function card(paper) {
    const link = /^(https?):\/\//i.test(paper.link) ? '<a class="paper-external" href="' + V.e(paper.link) + '" target="_blank" rel="noopener noreferrer">'
      + V.e(paper.link) + '</a>' : "待补充";
    const detail = [
      ["作者", V.e(paper.authors || "待补充")], ["发表年份", V.e(paper.year || "待补充")], ["论文链接", link],
      ["原始文件", V.e(paper.filename) + " · " + paper.pageCount + " 页"]
    ].map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join("");
    return '<section class="panel paper-card-view"><div class="panel-head"><div class="panel-title">'
      + V.badge("file") + '<h2>论文阅读卡</h2></div>' + button("edit-card", "编辑阅读卡", "pen", "primary") + '</div>'
      + '<div class="paper-card-content"><dl class="paper-bibliography">' + detail + '</dl><div class="paper-card-fields">'
      + [["关键结论", paper.conclusion], ["证据位置", paper.evidence], ["读后疑问", paper.questions]].map(([label, value]) =>
        '<section><h3>' + label + '</h3><p>' + V.e(value || "待补充") + '</p></section>').join("") + '</div><div class="button-row">'
      + button("download-pdf", "下载原始 PDF", "download") + button("remove-paper", "移除论文", "trash", "danger")
      + '</div></div></section>';
  }

  function extent(notes) {
    return notes.reduce((size, note) => ({
      width: Math.max(size.width, note.x + N.width + 70),
      height: Math.max(size.height, note.y + N.height + 70)
    }), { width: 740, height: 475 });
  }

  function edgeMarkup(paper, active, positions) {
    const byId = new Map(paper.notes.map(note => [note.id, positions?.get(note.id) || note]));
    return paper.links.map(({ from, to }) => {
      const source = byId.get(from);
      const target = byId.get(to);
      if (!source || !target) return "";
      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const ratio = Math.max(Math.abs(dx) / (N.width / 2 + 5), Math.abs(dy) / (N.height / 2 + 5));
      if (ratio <= 2) return "";
      const x1 = source.x + N.width / 2 + dx / ratio;
      const y1 = source.y + N.height / 2 + dy / ratio;
      const x2 = target.x + N.width / 2 - dx / ratio;
      const y2 = target.y + N.height / 2 - dy / ratio;
      return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2
        + '" class="' + (active === from || active === to ? "active" : "") + '" marker-end="url(#paper-edge-arrow)"/>';
    }).join("");
  }

  function position(paper, parent) {
    const spacingX = N.width + 66;
    const spacingY = N.height + 43;
    const clear = (x, y) => !paper.notes.some(note =>
      Math.abs(note.x - x) < N.width + 22 && Math.abs(note.y - y) < N.height + 20);
    if (parent) {
      const x = parent.x + spacingX;
      for (let row = 0; row <= paper.notes.length; row++) {
        for (const direction of [1, -1]) {
          const y = parent.y + row * spacingY * direction;
          if (y >= 24 && clear(x, y)) return { x, y };
        }
      }
    }
    for (let i = 0; i <= paper.notes.length * 3; i++) {
      const x = 44 + (i % 3) * spacingX;
      const y = 45 + Math.floor(i / 3) * spacingY;
      if (clear(x, y)) return { x, y };
    }
    return { x: 44, y: extent(paper.notes).height };
  }

  function graph(paper, state) {
    const size = extent(paper.notes);
    const selected = paper.notes.find(note => note.id === state.active);
    const nodes = paper.notes.map(note => '<article class="paper-node ' + tones[note.kind] + (selected?.id === note.id ? ' active' : '')
      + '" data-node="' + V.e(note.id) + '" style="left:' + note.x + 'px;top:' + note.y + 'px;"><div class="node-meta">'
      + typeTag(note) + (note.anchor ? '<small>第 ' + note.anchor.page + ' 页</small>' : '')
      + '<span class="node-grip" data-node-grip aria-hidden="true" title="拖动卡片">' + V.icon("grip") + '</span></div>'
      + '<button type="button" data-paper-action="select-node" data-id="' + V.e(note.id) + '" aria-pressed="' + (selected?.id === note.id)
      + '">' + (note.title ? '<strong>' + V.e(note.title) + '</strong><span>' : '<span class="node-body">')
      + V.e(preview(note.body, 104)) + '</span></button></article>').join("");
    const board = paper.notes.length ? '<div class="graph-scroll" data-graph-scroll><div class="graph-frame" style="width:' + Math.ceil(size.width * state.graphZoom)
      + 'px;height:' + Math.ceil(size.height * state.graphZoom) + 'px"><div class="graph-layer" style="width:' + size.width
      + 'px;height:' + size.height + 'px;transform:scale(' + state.graphZoom + ')"><svg class="graph-edges" viewBox="0 0 ' + size.width
      + ' ' + size.height + '" aria-hidden="true"><defs><marker id="paper-edge-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto-start-reverse">'
      + '<path d="M0 0L7 3.5L0 7z"/></marker></defs><g data-graph-edges>' + edgeMarkup(paper, state.active) + '</g></svg>' + nodes + '</div></div></div>'
      : '<div class="graph-empty">' + V.empty("图谱会显示这篇论文的批注、感悟和总结。", "graph") + button("new-note", "创建第一张卡片", "plus", "primary") + '</div>';
    const detail = selected ? graphDetail(paper, selected) : V.empty("选中方块可查看完整笔记并新建连接卡片。", "graph");
    return '<div class="paper-graph-grid"><section class="panel graph-panel"><div class="panel-head"><div class="panel-title">'
      + V.badge("graph", "lavender") + '<div><h2>笔记图谱</h2><p>' + paper.notes.length + ' 个方块 · ' + paper.links.length + ' 条连接</p></div></div>'
      + button("new-note", "新建方块", "plus", "primary") + '</div>'
      + (paper.notes.length ? '<div class="graph-toolbar' + (selected ? ' has-selection' : '') + '"><span class="graph-drag-hint">拖动卡片把手调整位置</span>'
        + (selected ? '<div class="graph-mobile-link">' + button("new-child", "新建连接方块", "plus", "compact", selected.id) + '</div>' : '')
        + '<div class="pdf-tool-group">'
        + iconButton("graph-smaller", "缩小图谱", "minus", state.graphZoom <= .5 ? "disabled" : "") + '<span>' + Math.round(state.graphZoom * 100)
        + '%</span>' + iconButton("graph-bigger", "放大图谱", "plus", state.graphZoom >= 1.5 ? "disabled" : "") + '</div></div>' : '')
      + board + '</section><aside class="panel graph-inspector"><div class="panel-head"><div class="panel-title">' + V.badge("comment", "green")
      + '<h2>方块详情</h2></div></div>' + detail + '</aside></div>';
  }

  function graphDetail(paper, note) {
    const labels = new Map(paper.notes.map(node => [node.id, noteLabel(node)]));
    const connected = paper.links.filter(link => link.to === note.id || link.from === note.id);
    return '<div class="graph-detail">' + typeTag(note) + (note.title ? '<h3>' + V.e(note.title) + '</h3>' : '')
      + '<p class="plain-text">' + V.e(note.body) + '</p>'
      + (note.anchor?.quote ? '<blockquote>' + V.e(note.anchor.quote) + '</blockquote>' : '')
      + (note.anchor ? '<div class="button-row">' + button("source", "回到原文第 " + note.anchor.page + " 页", "file", "compact", note.id) + '</div>' : '')
      + '<div class="graph-detail-buttons button-row">' + button("new-child", "新建连接方块", "plus", "primary", note.id)
      + button("link-existing", "连接已有方块", "link", "secondary", note.id) + button("edit-note", "编辑", "pen", "secondary", note.id) + '</div>'
      + (connected.length ? '<h4>已连接方块</h4><ul class="graph-relations">' + connected.map(link => {
        const outgoing = link.from === note.id;
        const other = outgoing ? link.to : link.from;
        return '<li><span>' + (outgoing ? "指向" : "来自") + '</span><button class="text-button" type="button" data-paper-action="jump-node" data-id="'
          + V.e(other) + '">' + V.e(labels.get(other)) + '</button>' + iconButton("unlink", "移除这条连接", "x",
          'data-from="' + V.e(link.from) + '" data-to="' + V.e(link.to) + '"') + '</li>';
      }).join("") + '</ul>' : '') + '</div>';
  }

  window.YantuPaperViews = { N, button, library, header, notes, reader, card, graph, extent, edgeMarkup, position, noteLabel };
})();

(function () {
  "use strict";

  const D = window.YantuData;
  const V = window.YantuView;
  const X = window.YantuExport;
  const P = window.YantuPaperViews;
  const Store = window.YantuPaperStore;
  const Pdf = window.YantuPdf;
  const state = { paper: null, tab: "read", page: 1, zoom: 1, graphZoom: 1, active: "" };
  let api;
  let root;
  let records = [];
  let libraryError = "";
  let libraryVersion = 0;
  let importing = false;
  let browserSession;
  let painter;
  let painting = 0;
  let activeSelection;
  let jumpToHighlight = false;
  let resizeTimer;
  let drag;

  function message(error, fallback) {
    return error?.name === "QuotaExceededError" ? "浏览器的本地存储空间不足。"
      : error?.name === "UnknownError" ? fallback : error?.message || fallback;
  }

  function connect(handlers) {
    api = handlers;
    document.addEventListener("click", event => {
      const trigger = event.target.closest("[data-paper-action]");
      const action = trigger?.dataset.paperAction;
      if (!action || !Object.hasOwn(actions, action) || trigger.disabled || (!root?.contains(trigger) && !trigger.closest("dialog"))) return;
      event.preventDefault();
      actions[action](trigger);
    });
    document.addEventListener("change", event => {
      if (!root?.contains(event.target)) return;
      if (event.target.id === "paper-import" && event.target.files[0]) importFile(event.target.files[0]);
      if (event.target.matches("[data-pdf-page]")) changePage(Number(event.target.value));
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Enter" && event.target.matches("[data-pdf-page]") && root?.contains(event.target)) {
        event.preventDefault();
        changePage(Number(event.target.value));
      }
    });
    document.addEventListener("selectionchange", updateSelection);
    document.addEventListener("pointerdown", pointerDown);
    document.addEventListener("pointermove", pointerMove);
    document.addEventListener("pointerup", finishDrag);
    document.addEventListener("pointercancel", cancelDrag);
    document.addEventListener("dragover", event => {
      const drop = event.target.closest("[data-pdf-drop]");
      if (!drop || !root?.contains(drop) || !event.dataTransfer.types.includes("Files")) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    });
    document.addEventListener("drop", event => {
      if (!root?.contains(event.target.closest("[data-pdf-drop]"))) return;
      event.preventDefault();
      if (event.dataTransfer.files[0]) importFile(event.dataTransfer.files[0]);
    });
    window.addEventListener("resize", () => {
      if (!root || state.tab !== "read" || !state.paper) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { if (root && state.tab === "read") paintPage(true); }, 150);
    });
  }

  function mount(element) {
    if (root === element) return;
    root = element;
    render();
    if (!state.paper) refreshLibrary();
    else {
      const id = state.paper.id;
      Store.read(id).then(paper => {
        if (state.paper?.id !== id || !root) return;
        if (paper) { state.paper = paper; render(); }
        else backToLibrary();
      }).catch(error => api.toast(message(error, "无法读取本地论文。")));
    }
  }

  function stopPainting() {
    painting++;
    painter?.cancel();
    painter = null;
    activeSelection = null;
  }

  function releasePdf() {
    stopPainting();
    if (!browserSession) return;
    browserSession.promise.then(reader => reader.close()).catch(() => {});
    browserSession = null;
  }

  function unmount() {
    if (!root) return;
    root = null;
    drag = null;
    clearTimeout(resizeTimer);
    releasePdf();
  }

  async function refreshLibrary() {
    const version = libraryVersion;
    try {
      const current = await Store.list();
      if (version !== libraryVersion) return;
      records = current.sort((a, b) => b.updatedAt - a.updatedAt);
      libraryError = "";
    } catch (error) {
      if (version !== libraryVersion) return;
      libraryError = message(error, "无法读取本地论文库。");
    }
    if (root && !state.paper) render();
  }

  function refreshAfterBackup() {
    libraryVersion++;
    releasePdf();
    state.paper = null;
    records = [];
    libraryError = "";
    if (root) {
      render();
      refreshLibrary();
    }
  }

  function render(keepPdfPosition = true) {
    if (!root) return;
    const pdf = root.querySelector("[data-pdf-scroll]");
    const graph = root.querySelector("[data-graph-scroll]");
    const pdfPosition = pdf && keepPdfPosition ? [pdf.scrollLeft, pdf.scrollTop] : null;
    const graphPosition = graph ? [graph.scrollLeft, graph.scrollTop] : null;
    const oldFocus = root.contains(document.activeElement) ? document.activeElement : null;
    if (!state.paper) {
      root.innerHTML = P.library(records, importing, libraryError, location.protocol === "file:");
      return;
    }
    root.innerHTML = P.header(state.paper, state.tab) + (state.tab === "read" ? P.reader(state.paper, state)
      : state.tab === "card" ? P.card(state.paper) : P.graph(state.paper, state));
    if (state.tab === "read") paintPage(false, pdfPosition);
    if (graphPosition) root.querySelector("[data-graph-scroll]")?.scrollTo(...graphPosition);
    if (oldFocus?.dataset.paperAction) {
      [...root.querySelectorAll("[data-paper-action]")].find(control => control.dataset.paperAction === oldFocus.dataset.paperAction
        && control.dataset.id === oldFocus.dataset.id)?.focus({ preventScroll: true });
    }
  }

  function startPaper(paper) {
    releasePdf();
    Object.assign(state, { paper, tab: "read", page: paper.lastPage, zoom: 1, graphZoom: 1, active: "" });
    jumpToHighlight = false;
    render();
  }

  function backToLibrary() {
    releasePdf();
    state.paper = null;
    render();
    refreshLibrary();
  }

  async function openPaper(id) {
    const version = libraryVersion;
    try {
      const paper = await Store.read(id);
      if (version !== libraryVersion) return;
      if (!paper) throw new Error("找不到这篇论文。");
      if (root) startPaper(paper);
    } catch (error) {
      api.toast(message(error, "无法打开论文。"));
    }
  }

  async function importFile(file) {
    if (importing) return;
    const version = libraryVersion;
    importing = true;
    render();
    try {
      if (!(await Store.isPdf(file))) throw new Error("请选择一个有效的 PDF 文件。");
      const metadata = await Pdf.inspect(file);
      if (version !== libraryVersion) return;
      const fallback = file.name.replace(/\.pdf$/i, "").trim() || "未命名论文";
      const paper = {
        id: D.id(), title: String(metadata.title).trim().slice(0, 200) || fallback.slice(0, 200),
        authors: String(metadata.authors).trim().slice(0, 500), filename: file.name.slice(0, 255),
        year: "", link: "", conclusion: "", evidence: "", questions: "", pageCount: metadata.count, lastPage: 1,
        createdAt: Date.now(), updatedAt: Date.now(), notes: [], links: []
      };
      await Store.add(paper, file);
      if (version !== libraryVersion) return;
      if (root) startPaper(paper);
      api.toast("PDF 已保存在本地论文库");
    } catch (error) {
      if (version === libraryVersion) api.toast(message(error, "无法导入 PDF。"));
    } finally {
      importing = false;
      if (root && !state.paper) render();
    }
  }

  async function paintPage(keepPosition = false, oldPosition = null) {
    const stage = root?.querySelector("[data-pdf-stage]");
    if (!stage || !state.paper) return;
    stopPainting();
    const marker = painting;
    const id = state.paper.id;
    const page = state.page;
    const scroll = root.querySelector("[data-pdf-scroll]");
    const feedback = root.querySelector("[data-pdf-feedback]");
    const caption = root.querySelector("[data-pdf-caption]");
    const annotate = root.querySelector('[data-paper-action="annotate"]');
    const position = oldPosition || (keepPosition ? [scroll.scrollLeft, scroll.scrollTop] : [0, 0]);
    delete stage.dataset.renderedPage;
    annotate.disabled = true;
    feedback.hidden = false;
    feedback.classList.remove("error");
    feedback.textContent = "正在渲染 PDF…";
    scroll.setAttribute("aria-busy", "true");
    if (browserSession?.id !== id) {
      const stale = browserSession;
      if (stale) stale.promise.then(reader => reader.close()).catch(() => {});
      browserSession = { id, promise: Store.file(id).then(Pdf.open) };
    }
    const session = browserSession;
    const live = () => painting === marker && stage.isConnected;
    try {
      const reader = await session.promise;
      if (!live()) return;
      painter = Pdf.paint(reader, page, stage, Math.max(200, scroll.clientWidth - 34), state.zoom);
      const painted = await painter.ready;
      if (!painted || !live()) return;
      stage.dataset.renderedPage = String(page);
      feedback.hidden = true;
      caption.textContent = stage.querySelector(".textLayer span") ? "拖选片段后可添加批注。" : "这页没有可选文字，可新建一条关联本页的笔记。";
      paintHighlights();
      scroll.scrollTo(...position);
      if (jumpToHighlight) {
        jumpToHighlight = false;
        const highlight = stage.querySelector(".pdf-highlight.active");
        if (highlight) scroll.scrollTop = Math.max(0, highlight.offsetTop - scroll.clientHeight * .32);
      }
    } catch (error) {
      if (browserSession === session && live()) {
        releasePdf();
        stage.replaceChildren();
        stage.style.height = "0";
        feedback.textContent = message(error, "无法显示此 PDF 页。");
        feedback.classList.add("error");
      }
    } finally {
      if (stage.isConnected && (live() || !browserSession)) scroll.removeAttribute("aria-busy");
    }
  }

  function paintHighlights() {
    const stage = root?.querySelector("[data-pdf-stage]");
    const highlights = stage?.querySelector(".pdf-highlights");
    if (!highlights || Number(stage.dataset.renderedPage) !== state.page) return;
    const fragment = document.createDocumentFragment();
    for (const note of state.paper.notes) {
      if (note.anchor?.page !== state.page) continue;
      for (const rect of note.anchor.rects) {
        const mark = document.createElement("span");
        mark.className = "pdf-highlight" + (state.active === note.id ? " active" : "");
        mark.style.left = rect.x * 100 + "%";
        mark.style.top = rect.y * 100 + "%";
        mark.style.width = rect.w * 100 + "%";
        mark.style.height = rect.h * 100 + "%";
        fragment.append(mark);
      }
    }
    highlights.replaceChildren(fragment);
  }

  function updateSelection() {
    const stage = root?.querySelector("[data-pdf-stage]");
    if (!stage || Number(stage.dataset.renderedPage) !== state.page) return;
    activeSelection = Pdf.selectedText(stage, state.page);
    root.querySelector('[data-paper-action="annotate"]').disabled = !activeSelection;
  }

  function updateNotes() {
    if (!root) return;
    if (state.tab !== "read") return render();
    const panel = root.querySelector("[data-paper-notes]");
    if (panel) panel.innerHTML = P.notes(state.paper, state);
    paintHighlights();
  }

  function changePage(page, source = false) {
    if (!state.paper || !Number.isFinite(page)) return;
    const number = Math.max(1, Math.min(state.paper.pageCount, Math.round(page)));
    if (number === state.page && !source) {
      const field = root?.querySelector("[data-pdf-page]");
      if (field) field.value = state.page;
      return;
    }
    const id = state.paper.id;
    state.page = number;
    jumpToHighlight = source;
    state.paper.lastPage = number;
    render(false);
    Store.update(id, paper => { paper.lastPage = number; }).catch(() => api.toast("未能保存阅读进度。"));
  }

  function changeTab(next) {
    if (next === state.tab || !["read", "card", "graph"].includes(next)) return;
    if (next !== "read") releasePdf();
    state.tab = next;
    render();
  }

  function mutate(change, success, after = updateNotes, failure = error => api.toast(message(error, "无法保存论文记录。"))) {
    if (!state.paper) return Promise.resolve();
    const id = state.paper.id;
    return Store.update(id, change).then(paper => {
      if (state.paper?.id === id) {
        state.paper = paper;
        after(paper);
      }
      if (success) api.toast(success);
    }).catch(failure);
  }

  function readField(form, name) {
    return String(form.get(name) || "").trim();
  }

  function submitPaper(change, feedback, after) {
    const submit = document.querySelector("#modal-form button[type=submit]");
    if (!submit || submit.disabled) return;
    submit.disabled = true;
    mutate(change, feedback, paper => {
      api.closeModal();
      (after || updateNotes)(paper);
    }, error => {
      submit.disabled = false;
      api.showFormError(message(error, "无法保存论文记录。"));
    });
  }

  function editCard() {
    const paper = state.paper;
    const fields = ["title", "authors", "year", "link", "conclusion", "evidence", "questions"];
    const { area, field, input, openModal } = api;
    openModal("编辑论文阅读卡", "可以记录关键结论、它在论文中的证据位置，以及留待以后追问的问题。",
      field("论文标题", input("title", paper.title, 'required maxlength="200" autofocus'))
      + '<div class="form-grid two">' + field("作者", input("authors", paper.authors, 'maxlength="500"'))
      + field("发表年份", input("year", paper.year, 'maxlength="20" inputmode="numeric"')) + '</div>'
      + field("论文链接（可选）", input("link", paper.link, 'maxlength="1000" placeholder="https://doi.org/…"'))
      + field("关键结论", area("conclusion", paper.conclusion, 'rows="3" maxlength="12000"'))
      + field("证据位置", area("evidence", paper.evidence, 'rows="3" maxlength="12000" placeholder="例如：第 5 页表 2，对照组指标"'))
      + field("读后疑问", area("questions", paper.questions, 'rows="3" maxlength="12000"')),
      {
        wide: true,
        submit: values => {
          const details = Object.fromEntries(fields.map(name => [name, readField(values, name)]));
          if (!details.title) return api.showFormError("请填写论文标题。");
          if (details.link) {
            try {
              const url = new URL(details.link);
              if (!["http:", "https:"].includes(url.protocol)) throw new Error();
              details.link = url.href;
            } catch {
              return api.showFormError("请输入有效的论文链接，例如 https://doi.org/…");
            }
          }
          submitPaper(latest => Object.assign(latest, details), "阅读卡已保存");
        }
      });
  }

  function editNote({ existing = null, parentId = "", anchor = null } = {}) {
    const note = existing || { id: D.id(), body: "",
      kind: anchor?.quote ? "annotation" : parentId ? "summary" : "reflection", anchor, createdAt: Date.now() };
    const selected = note.anchor;
    const { area, field, input, select, openModal } = api;
    const excerpt = selected ? '<div class="note-quote"><strong>关联原文 · 第 ' + selected.page + ' 页</strong>'
      + (selected.quote ? '<blockquote>' + V.e(selected.quote) + '</blockquote>' : '') + '</div>' : '';
    openModal(existing ? "编辑阅读笔记" : parentId ? "新建连接方块" : anchor?.quote ? "批注所选文字" : "新建阅读笔记",
      parentId ? "保存后，新方块会和当前方块相连。" : "所有阅读笔记都会出现在这篇论文的图谱中。",
      excerpt + (note.title ? field("标题（可选）", input("title", note.title, 'maxlength="160"')) : '')
      + field("类型", select("kind", Object.entries(Store.kinds), note.kind))
      + field("笔记内容", area("body", note.body, 'rows="6" maxlength="20000" required autofocus placeholder="写下你的理解、感悟或总结…"'))
      + (!existing && !selected && state.tab === "read" ? '<label class="checkbox-row"><input type="checkbox" name="attach" value="yes"><span>关联 PDF 第 '
        + state.page + ' 页</span></label>' : ''),
      {
        wide: true,
        footer: existing ? P.button("remove-note", "删除笔记", "trash", "danger", existing.id) : "",
        submit: values => {
          const body = readField(values, "body");
          const kind = readField(values, "kind");
          if (!body) return api.showFormError("请填写笔记内容。");
          const updated = { ...note, body, kind, anchor: selected || (values.get("attach") ? { page: state.page, quote: "", rects: [] } : null) };
          submitPaper(paper => {
            if (existing) {
              const previous = paper.notes.find(row => row.id === existing.id);
              if (!previous) throw new Error("这条笔记已移除。");
              Object.assign(previous, { body, kind });
              if (values.has("title")) {
                const title = readField(values, "title");
                if (title) previous.title = title;
                else delete previous.title;
              }
              return;
            }
            const parent = parentId ? paper.notes.find(row => row.id === parentId) : null;
            if (parentId && !parent) throw new Error("原方块已移除，请重新选择。");
            paper.notes.push({ ...updated, ...P.position(paper, parent) });
            if (parent) paper.links.push({ from: parent.id, to: updated.id });
          }, existing ? "笔记已保存" : parentId ? "已添加连接方块" : "笔记已保存到论文与图谱", () => {
            state.active = note.id;
            updateNotes();
            if (state.tab === "graph") revealNode(note.id);
          });
        }
      });
  }

  function linkExisting(id) {
    const paper = state.paper;
    const linked = new Set(paper.links.filter(edge => edge.from === id).map(edge => edge.to));
    const choices = paper.notes.filter(note => note.id !== id && !linked.has(note.id));
    if (!choices.length) return api.toast("没有可连接的已有方块，可以先新建一个。");
    api.openModal("连接已有方块", "选择从当前方块指向哪一个已有方块。",
      api.field("目标方块", api.select("target", choices.map(note => [note.id, P.noteLabel(note)]), choices[0].id)), {
        submitLabel: "添加连接",
        submit: values => {
          const target = readField(values, "target");
          submitPaper(latest => {
            if (target === id || !latest.notes.some(note => note.id === target) || !latest.notes.some(note => note.id === id)) {
              throw new Error("方块已移除，请重新选择。");
            }
            if (!latest.links.some(edge => edge.from === id && edge.to === target)) latest.links.push({ from: id, to: target });
          }, "已连接已有方块");
        }
      });
  }

  function removeNote(id) {
    const note = state.paper?.notes.find(row => row.id === id);
    if (!note) return;
    api.confirm("删除阅读笔记", "将移除「" + P.noteLabel(note) + "」及它的批注标记和图谱连接。", "删除笔记", () => {
      mutate(paper => {
        paper.notes = paper.notes.filter(row => row.id !== id);
        paper.links = paper.links.filter(link => link.from !== id && link.to !== id);
      }, "已删除阅读笔记", () => {
        if (state.active === id) state.active = "";
        updateNotes();
      });
    });
  }

  function removePaper() {
    const paper = state.paper;
    api.confirm("移除论文", "将从本浏览器中删除此论文的 PDF、阅读卡、批注及图谱。", "移除论文", () => {
      Store.remove(paper.id).then(() => {
        if (state.paper?.id === paper.id) backToLibrary();
        api.toast("论文已移除");
      }).catch(error => api.toast(message(error, "无法移除论文。")));
    });
  }

  function revealNode(id) {
    const board = root?.querySelector("[data-graph-scroll]");
    const elem = root?.querySelector('[data-node="' + CSS.escape(id) + '"]');
    if (!board || !elem) return;
    const a = board.getBoundingClientRect();
    const b = elem.getBoundingClientRect();
    const horizontal = b.right > a.right ? b.right - a.right + 20 : b.left < a.left ? b.left - a.left - 20 : 0;
    const vertical = b.bottom > a.bottom ? b.bottom - a.bottom + 20 : b.top < a.top ? b.top - a.top - 20 : 0;
    if (horizontal || vertical) board.scrollBy(horizontal, vertical);
  }

  function selectNode(id, reveal = false, focus = false) {
    const fromReader = state.tab !== "graph";
    state.active = id;
    if (fromReader) changeTab("graph");
    else render();
    if (fromReader) root?.querySelector(".graph-panel")?.scrollIntoView({ block: "nearest" });
    if (reveal) revealNode(id);
    if (focus) root?.querySelector('[data-node="' + CSS.escape(id) + '"] button')?.focus({ preventScroll: true });
  }

  function locateSource(id) {
    const note = state.paper.notes.find(row => row.id === id);
    if (!note?.anchor) return;
    state.active = id;
    state.tab = "read";
    changePage(note.anchor.page, true);
    root?.querySelector(".pdf-toolbar")?.scrollIntoView({ block: "nearest" });
  }

  function updateZoom(kind, delta) {
    const previous = state[kind];
    state[kind] = Math.min(kind === "zoom" ? 3 : 1.5, Math.max(kind === "zoom" ? .75 : .5, previous + delta));
    if (state[kind] !== previous) render();
  }

  function noteMarkdown(paper) {
    const labels = new Map(paper.notes.map(note => [note.id, P.noteLabel(note)]));
    const lines = ["# " + paper.title, "",
      [paper.authors, paper.year, paper.link].filter(Boolean).join(" · "), "",
      "## 关键结论", paper.conclusion, "", "## 证据位置", paper.evidence, "", "## 读后疑问", paper.questions, "", "## 阅读笔记", ""];
    for (const note of paper.notes) {
      const context = Store.kinds[note.kind] + (note.anchor ? " · 第 " + note.anchor.page + " 页" : "");
      lines.push(...(note.title ? ["### " + note.title, context] : ["### " + context]), "");
      if (note.anchor?.quote) lines.push(...note.anchor.quote.split(/\r?\n/).map(line => "> " + line), "");
      lines.push(note.body, "");
    }
    lines.push("## 图谱连接", ...paper.links.map(edge => "- " + labels.get(edge.from) + " → " + labels.get(edge.to)));
    return lines.join("\n");
  }

  function pointerDown(event) {
    if (!root?.contains(event.target)) return;
    if (event.target.closest('[data-paper-action="annotate"]') && activeSelection) event.preventDefault();
    const grip = event.target.closest("[data-node-grip]");
    if (!grip || event.button !== 0 || !state.paper) return;
    const card = grip.closest("[data-node]");
    const note = state.paper.notes.find(row => row.id === card.dataset.node);
    const size = P.extent(state.paper.notes);
    drag = { pointer: event.pointerId, grip, card, note, x: note.x, y: note.y, startX: event.clientX, startY: event.clientY, moved: false,
      maxX: size.width - P.N.width - 20, maxY: size.height - P.N.height - 20 };
    grip.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  function pointerMove(event) {
    if (!drag || drag.pointer !== event.pointerId || !state.paper || !root) return;
    const dx = (event.clientX - drag.startX) / state.graphZoom;
    const dy = (event.clientY - drag.startY) / state.graphZoom;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    drag.x = Math.min(drag.maxX, Math.max(12, drag.note.x + dx));
    drag.y = Math.min(drag.maxY, Math.max(12, drag.note.y + dy));
    drag.moved = true;
    drag.card.classList.add("dragging");
    drag.card.style.left = drag.x + "px";
    drag.card.style.top = drag.y + "px";
    root.querySelector("[data-graph-edges]").innerHTML = P.edgeMarkup(state.paper, state.active, new Map([[drag.note.id, drag]]));
  }

  function finishDrag(event) {
    if (drag?.pointer !== event.pointerId) return;
    const current = drag;
    drag = null;
    current.card.classList.remove("dragging");
    if (!current.moved) return;
    mutate(paper => {
      const note = paper.notes.find(row => row.id === current.note.id);
      if (note) Object.assign(note, { x: Math.round(current.x), y: Math.round(current.y) });
    }, "", updateNotes, error => {
      render();
      api.toast(message(error, "未能保存方块位置。"));
    });
  }

  function cancelDrag(event) {
    if (drag?.pointer !== event.pointerId) return;
    drag = null;
    render();
  }

  const actions = {
    import: () => { if (!importing) root.querySelector("#paper-import").click(); },
    open: trigger => openPaper(trigger.dataset.id),
    library: backToLibrary,
    tab: trigger => changeTab(trigger.dataset.id),
    "prev-page": () => changePage(state.page - 1),
    "next-page": () => changePage(state.page + 1),
    "pdf-smaller": () => updateZoom("zoom", -.25),
    "pdf-bigger": () => updateZoom("zoom", .25),
    "graph-smaller": () => updateZoom("graphZoom", -.25),
    "graph-bigger": () => updateZoom("graphZoom", .25),
    "edit-card": editCard,
    "new-note": () => editNote(),
    annotate: () => {
      const anchor = activeSelection;
      if (!anchor) return;
      editNote({ anchor });
      document.getSelection()?.removeAllRanges();
    },
    "edit-note": trigger => {
      const existing = state.paper.notes.find(note => note.id === trigger.dataset.id);
      if (existing) editNote({ existing });
    },
    "remove-note": trigger => removeNote(trigger.dataset.id),
    "remove-paper": removePaper,
    "in-graph": trigger => selectNode(trigger.dataset.id, true, true),
    "select-node": trigger => selectNode(trigger.dataset.id, false, true),
    "jump-node": trigger => selectNode(trigger.dataset.id, true, true),
    "new-child": trigger => editNote({ parentId: trigger.dataset.id }),
    "link-existing": trigger => linkExisting(trigger.dataset.id),
    unlink: trigger => mutate(paper => {
      const { from, to } = trigger.dataset;
      paper.links = paper.links.filter(edge => edge.from !== from || edge.to !== to);
    }, "已移除连接"),
    source: trigger => locateSource(trigger.dataset.id),
    "export-notes": () => {
      const paper = state.paper;
      X.download(paper.title.slice(0, 50) + "-阅读笔记.md", [noteMarkdown(paper)], "text/markdown;charset=utf-8");
    },
    "download-pdf": () => {
      const paper = state.paper;
      Store.file(paper.id).then(file => {
        if (!file) throw new Error("找不到原始 PDF。");
        X.download(paper.filename, [file], "application/pdf");
      }).catch(error => api.toast(message(error, "无法下载原始 PDF。")));
    }
  };

  window.YantuPapers = { connect, mount, unmount, refreshAfterBackup };
})();

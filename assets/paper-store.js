(function () {
  "use strict";

  let database;
  const paperFields = ["title", "authors", "year", "link", "conclusion", "evidence", "questions"];
  const kinds = { annotation: "批注", reflection: "感悟", summary: "总结" };

  function open() {
    if (database) return database;
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open("yantu.papers.v1", 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("papers", { keyPath: "id" });
        request.result.createObjectStore("files");
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close();
          database = null;
        };
        resolve(request.result);
      };
    }).catch(error => {
      database = null;
      throw error;
    });
    return database;
  }

  async function transaction(names, mode, operation) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(names, mode);
      const stores = Object.fromEntries(names.map(name => [name, tx.objectStore(name)]));
      let result;
      let failure;
      const set = value => { result = value; };
      const run = callback => {
        try { callback(); }
        catch (error) {
          failure = error;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(failure || tx.error || new Error("论文资料写入失败。"));
      run(() => operation(stores, set, run));
    });
  }

  const list = () => transaction(["papers"], "readonly", ({ papers }, set) => {
    const request = papers.getAll();
    request.onsuccess = () => set(request.result);
  });
  const read = id => transaction(["papers"], "readonly", ({ papers }, set) => {
    const request = papers.get(id);
    request.onsuccess = () => set(request.result);
  });
  const file = id => transaction(["files"], "readonly", ({ files }, set) => {
    const request = files.get(id);
    request.onsuccess = () => set(request.result);
  });
  const add = (paper, pdf) => transaction(["papers", "files"], "readwrite", ({ papers, files }) => {
    papers.add(paper);
    files.add(pdf, paper.id);
  });
  const remove = id => transaction(["papers", "files"], "readwrite", ({ papers, files }) => {
    papers.delete(id);
    files.delete(id);
  });

  function update(id, change) {
    return transaction(["papers"], "readwrite", ({ papers }, set, run) => {
      const request = papers.get(id);
      request.onsuccess = () => run(() => {
        const paper = request.result;
        if (!paper) throw new Error("这篇论文已移除。");
        change(paper);
        paper.updatedAt = Date.now();
        papers.put(paper);
        set(paper);
      });
    });
  }

  async function isPdf(blob) {
    return blob instanceof Blob && new TextDecoder().decode(await blob.slice(0, 1024).arrayBuffer()).includes("%PDF-");
  }

  function readBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",", 2)[1]);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  async function exportBackup() {
    const rows = await transaction(["papers", "files"], "readonly", ({ papers, files }, set) => {
      const request = papers.getAll();
      const result = [];
      request.onsuccess = () => {
        for (const paper of request.result) {
          const pdf = files.get(paper.id);
          pdf.onsuccess = () => result.push({ paper, pdf: pdf.result });
        }
        set(result);
      };
    });
    const items = [];
    for (const entry of rows) {
      if (!entry.pdf) throw new Error("有论文缺少原始 PDF，无法生成完整备份。");
      items.push({ paper: entry.paper, pdf: await readBase64(entry.pdf) });
    }
    return items;
  }

  const usableId = value => typeof value === "string" && /^[\w-]{1,150}$/.test(value);
  const str = (value, length = 20000) => typeof value === "string" ? value.slice(0, length) : "";
  const positive = (value, fallback = 0) => Number.isFinite(value) && value >= 0 ? value : fallback;
  const unit = value => Math.min(1, positive(value));
  const position = value => Math.min(100000, positive(value, 42));

  function normalizePaper(value) {
    if (!value || !usableId(value.id) || typeof value.title !== "string" || !value.title.trim()
      || !Array.isArray(value.notes) || !Array.isArray(value.links) || !Number.isInteger(value.pageCount)
      || value.pageCount < 1 || value.pageCount > 50000) throw new Error("备份含有无法识别的论文记录。");
    const ids = new Set();
    const notes = value.notes.map(note => {
      if (!note || !usableId(note.id) || ids.has(note.id) || !Object.hasOwn(kinds, note.kind)
        || !str(note.body).trim()) throw new Error("备份含有无法识别的论文笔记。");
      ids.add(note.id);
      const item = { id: note.id, body: str(note.body), kind: note.kind,
        x: position(note.x), y: position(note.y), createdAt: positive(note.createdAt), anchor: null };
      const title = str(note.title, 160);
      if (title.trim()) item.title = title;
      const anchor = note.anchor;
      if (Number.isInteger(anchor?.page) && anchor.page >= 1 && anchor.page <= value.pageCount) {
        item.anchor = { page: anchor.page, quote: str(anchor.quote), rects: Array.isArray(anchor.rects)
          ? anchor.rects.filter(rect => rect && typeof rect === "object").slice(0, 350).map(rect => ({
            x: unit(rect.x), y: unit(rect.y), w: Math.min(unit(rect.w), 1 - unit(rect.x)), h: Math.min(unit(rect.h), 1 - unit(rect.y))
          })) : [] };
      }
      return item;
    });
    const edgeKeys = new Set();
    const links = value.links.filter(edge => {
      if (!edge || edge.from === edge.to || !ids.has(edge.from) || !ids.has(edge.to)) return false;
      const key = edge.from + "/" + edge.to;
      if (edgeKeys.has(key)) return false;
      edgeKeys.add(key);
      return true;
    }).map(edge => ({ from: edge.from, to: edge.to }));
    const fields = Object.fromEntries(paperFields.map(key => [key, str(value[key],
      { title: 200, authors: 500, year: 20, link: 1000 }[key] || 12000)]));
    return { ...fields, id: value.id, filename: str(value.filename, 255) || "论文.pdf",
      pageCount: value.pageCount, lastPage: Math.min(value.pageCount, Math.max(1, Math.round(positive(value.lastPage, 1)))),
      createdAt: positive(value.createdAt), updatedAt: positive(value.updatedAt), notes, links };
  }

  async function decodeBackup(entries) {
    if (entries === undefined) return null;
    if (!Array.isArray(entries)) throw new Error("备份里的论文数据格式不正确。");
    const rows = [];
    const ids = new Set();
    for (const row of entries) {
      const paper = normalizePaper(row?.paper);
      if (ids.has(paper.id) || typeof row.pdf !== "string") throw new Error("备份里的论文编号重复或 PDF 缺失。");
      ids.add(paper.id);
      let bytes;
      try { bytes = typeof Uint8Array.fromBase64 === "function" ? Uint8Array.fromBase64(row.pdf) : Uint8Array.from(atob(row.pdf), char => char.charCodeAt(0)); }
      catch { throw new Error("备份里的 PDF 文件数据损坏。"); }
      const pdf = new Blob([bytes], { type: "application/pdf" });
      if (!(await isPdf(pdf))) throw new Error("备份里含有无效的 PDF。");
      rows.push({ paper, pdf });
    }
    return rows;
  }

  function importBackup(rows, replace) {
    if (!rows) return Promise.resolve();
    return transaction(["papers", "files"], "readwrite", ({ papers, files }, _, run) => {
      if (replace) {
        papers.clear();
        files.clear();
      }
      const request = papers.getAllKeys();
      request.onsuccess = () => run(() => {
        const existing = new Set(request.result);
        for (const { paper, pdf } of rows) {
          if (existing.has(paper.id)) continue;
          papers.add(paper);
          files.add(pdf, paper.id);
        }
      });
    });
  }

  window.YantuPaperStore = { kinds, list, read, file, add, remove, update, isPdf, exportBackup, decodeBackup, importBackup };
})();

(function () {
  "use strict";

  const vendor = new URL("./vendor/pdfjs/", document.currentScript.src);
  let library;

  function loadLibrary() {
    if (location.protocol === "file:") throw new Error("请通过 README 中的本地预览地址或 GitHub Pages 打开网页后读取 PDF。");
    if (!library) {
      library = import(new URL("build/pdf.min.mjs", vendor).href).then(pdf => {
        pdf.GlobalWorkerOptions.workerSrc = new URL("build/pdf.worker.min.mjs", vendor).href;
        return pdf;
      }).catch(() => {
        library = null;
        throw new Error("无法加载 PDF 阅读器。请确认网页与 PDF.js 资源由同一站点提供。");
      });
    }
    return library;
  }

  async function open(blob) {
    if (!blob) throw new Error("找不到这篇论文的 PDF 文件。");
    const pdf = await loadLibrary();
    const data = new Uint8Array(await blob.arrayBuffer());
    const task = pdf.getDocument({
      data,
      cMapUrl: new URL("cmaps/", vendor).href,
      cMapPacked: true,
      standardFontDataUrl: new URL("standard_fonts/", vendor).href,
      wasmUrl: new URL("wasm/", vendor).href,
      iccUrl: new URL("iccs/", vendor).href,
      enableXfa: false
    });
    try {
      return { pdf, document: await task.promise, close: () => task.destroy() };
    } catch (error) {
      await task.destroy().catch(() => {});
      if (error.name === "PasswordException") throw new Error("此 PDF 有密码保护。请先用密码打开并另存副本，再导入阅读。");
      throw new Error("无法读取 PDF，请确认文件可正常打开。");
    }
  }

  async function inspect(blob) {
    const reader = await open(blob);
    try {
      const info = await reader.document.getMetadata().catch(() => null);
      return { count: reader.document.numPages, title: info?.info?.Title || "", authors: info?.info?.Author || "" };
    } finally {
      await reader.close();
    }
  }

  function paint(reader, number, stage, width, zoom) {
    let stopped = false;
    let drawing;
    let text;
    const ready = (async () => {
      const page = await reader.document.getPage(number);
      if (stopped) return false;
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(width / base.width, 1.55) * zoom });
      const resolution = Math.min(devicePixelRatio || 1, 2.5, Math.sqrt(16000000 / (viewport.width * viewport.height)));
      const canvas = document.createElement("canvas");
      const annotations = document.createElement("div");
      const textLayer = document.createElement("div");
      canvas.width = Math.max(1, Math.ceil(viewport.width * resolution));
      canvas.height = Math.max(1, Math.ceil(viewport.height * resolution));
      canvas.setAttribute("aria-label", "PDF 第 " + number + " 页");
      annotations.className = "pdf-highlights";
      annotations.setAttribute("aria-hidden", "true");
      textLayer.className = "textLayer";
      stage.style.width = viewport.width + "px";
      stage.style.height = viewport.height + "px";
      stage.style.setProperty("--total-scale-factor", String(viewport.scale * viewport.userUnit));
      stage.replaceChildren(canvas, annotations, textLayer);
      drawing = page.render({
        canvas, viewport, transform: [resolution, 0, 0, resolution, 0, 0],
        annotationMode: reader.pdf.AnnotationMode.DISABLE
      });
      text = new reader.pdf.TextLayer({ textContentSource: page.streamTextContent(), container: textLayer, viewport });
      await Promise.all([drawing.promise, text.render()]);
      return !stopped;
    })().catch(error => {
      if (!stopped) throw error;
      return false;
    });
    return {
      ready,
      cancel() {
        stopped = true;
        drawing?.cancel();
        text?.cancel();
      }
    };
  }

  function selectedText(stage, page) {
    const selection = document.getSelection();
    const layer = stage.querySelector(".textLayer");
    if (!layer || !selection || selection.isCollapsed || !selection.rangeCount
      || !layer.contains(selection.anchorNode) || !layer.contains(selection.focusNode)) return null;
    const quote = selection.toString().trim().slice(0, 20000);
    if (!quote) return null;
    const area = stage.getBoundingClientRect();
    const rects = Array.from(selection.getRangeAt(0).getClientRects()).map(rect => {
      const left = Math.max(rect.left, area.left);
      const top = Math.max(rect.top, area.top);
      return {
        x: (left - area.left) / area.width, y: (top - area.top) / area.height,
        w: (Math.min(rect.right, area.right) - left) / area.width,
        h: (Math.min(rect.bottom, area.bottom) - top) / area.height
      };
    }).filter(rect => rect.w > 0 && rect.h > 0).slice(0, 350);
    return rects.length ? { page, quote, rects } : null;
  }

  window.YantuPdf = { open, inspect, paint, selectedText };
})();

(function () {
  "use strict";

  const bytes = new TextEncoder();
  const xml = (value) => String(value).toWellFormed()
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]);

  function download(name, parts, type) {
    const url = URL.createObjectURL(new Blob(parts, { type }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_");
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function zip(files) {
    const chunks = [];
    const directory = [];
    let offset = 0;
    let directorySize = 0;
    const table = Array.from({ length: 256 }, (_, index) => {
      let value = index;
      for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
      return value >>> 0;
    });
    for (const [filename, text] of Object.entries(files)) {
      const name = bytes.encode(filename);
      const data = bytes.encode(text);
      let crc = 0xffffffff;
      for (const byte of data) crc = (crc >>> 8) ^ table[(crc ^ byte) & 0xff];
      crc ^= 0xffffffff;
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(12, 33, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, data.length, true);
      local.setUint32(22, data.length, true);
      local.setUint16(26, name.length, true);
      chunks.push(local.buffer, name, data);
      const central = new DataView(new ArrayBuffer(46));
      central.setUint32(0, 0x02014b50, true);
      central.setUint16(4, 20, true);
      central.setUint16(6, 20, true);
      central.setUint16(14, 33, true);
      central.setUint32(16, crc, true);
      central.setUint32(20, data.length, true);
      central.setUint32(24, data.length, true);
      central.setUint16(28, name.length, true);
      central.setUint32(42, offset, true);
      directory.push(central.buffer, name);
      directorySize += 46 + name.length;
      offset += 30 + name.length + data.length;
    }
    const footer = new DataView(new ArrayBuffer(22));
    footer.setUint32(0, 0x06054b50, true);
    footer.setUint16(8, directory.length / 2, true);
    footer.setUint16(10, directory.length / 2, true);
    footer.setUint32(12, directorySize, true);
    footer.setUint32(16, offset, true);
    return [...chunks, ...directory, footer.buffer];
  }

  function journal(entry, format) {
    const lines = [entry.title, entry.date + (entry.mood ? " · " + entry.mood : ""), "", ...entry.body.split(/\r?\n/)];
    if (entry.analysis) lines.push("", entry.analysis.source + "情绪反思", ...entry.analysis.summary.split(/\r?\n/));
    const name = entry.date + "-" + entry.title.slice(0, 50);
    if (format === "txt") {
      download(name + ".txt", ["\uFEFF", lines.join("\r\n")], "text/plain;charset=utf-8");
      return;
    }
    const paragraphs = lines.map((line, index) => {
      const title = index === 0 ? "<w:rPr><w:b/><w:sz w:val=\"36\"/></w:rPr>" : "";
      return '<w:p><w:r>' + title + '<w:t xml:space="preserve">' + xml(line) + '</w:t></w:r></w:p>';
    }).join("");
    const content = zip({
      "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      "_rels/.rels": '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      "word/document.xml": '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + paragraphs + '</w:body></w:document>'
    });
    download(name + ".docx", content, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  }

  const escapeCalendar = (value) => String(value).replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n")
    .replace(/[;,]/g, match => "\\" + match);

  function foldCalendar(line) {
    let length = 0;
    let result = "";
    for (const char of line) {
      const width = bytes.encode(char).length;
      if (length + width > 75) {
        result += "\r\n ";
        length = 1;
      }
      result += char;
      length += width;
    }
    return result;
  }

  function calendar(tasks) {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Yantu//Planner//ZH", "CALSCALE:GREGORIAN"];
    for (const entry of tasks) {
      const day = entry.dueDate.replace(/-/g, "");
      lines.push("BEGIN:VEVENT", "UID:" + escapeCalendar(entry.id) + "@yantu.local", "DTSTAMP:" + stamp,
        entry.time ? "DTSTART:" + day + "T" + entry.time.replace(":", "") + "00" : "DTSTART;VALUE=DATE:" + day,
        "SUMMARY:" + escapeCalendar(entry.title));
      if (entry.notes) lines.push("DESCRIPTION:" + escapeCalendar(entry.notes));
      if (entry.time) lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + escapeCalendar(entry.title), "TRIGGER:-PT10M", "END:VALARM");
      lines.push("END:VEVENT");
    }
    lines.push("END:VCALENDAR", "");
    download("研途助手-任务日历.ics", [lines.map(foldCalendar).join("\r\n")], "text/calendar;charset=utf-8");
  }

  window.YantuExport = { download, journal, calendar };
})();

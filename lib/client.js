window.__ModuleLoader__.load({
  id: "dsh-event-schedule",
  factory: function (require) {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    var react = require("react");
    var h = react.createElement;
    var useState = react.useState;
    var useEffect = react.useEffect;
    var useMemo = react.useMemo;
    var Component = react.Component;

    var NAME = "dsh-event-schedule";
    var PANEL_ID = "event-schedule";
    var STORAGE_KEY = "dsh-event-schedule:store:v1";
    var SEED_VERSION = 1;
    var WEEK_NAMES = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
    var PERIOD_START = ["", "08:00", "08:50", "09:55", "10:45", "11:35", "13:30", "14:20", "15:15", "16:05", "18:30", "19:20", "20:10"];
    var PERIOD_END = ["", "08:45", "09:35", "10:40", "11:30", "12:20", "14:15", "15:05", "16:00", "16:50", "19:15", "20:05", "20:55"];
    var WEEK1_DATE = new Date(2026, 8, 14);   // 第 1 周的周一（2026-09-14），本周=第 8 周
    var COURSE_END = "2027-01-01";            // 课程表 1 月 1 日截止
    var TL_START = 8 * 60, TL_END = 21 * 60, TL_HOUR_PX = 44;
    var TL_HOURS = (TL_END - TL_START) / 60;
    var PALETTE = ["#fff1c2", "#e3ecf4", "#f8ecd2", "#fbdcdc", "#e5eaf1", "#dff1d7", "#ece2f8", "#d8ecf9"];
    var PALETTE_BORDER = ["#d9b646", "#7f9cb6", "#cfae73", "#e07c7c", "#7b90a8", "#78b063", "#a184cc", "#5f9fc8"];

    var BUILTIN = [];

    function pad2(n) { return n < 10 ? "0" + n : "" + n; }
    function ymd(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
    function parseYmd(s) { var p = String(s || "").split("-"); if (p.length < 3) return new Date(); return new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10)); }
    function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
    function startOfWeek(d) { var dow = (d.getDay() + 6) % 7; return addDays(d, -dow); }
    function weekdayOf(d) { return ((d.getDay() + 6) % 7) + 1; }
    function paletteIndex(s) { var hsh = 0; for (var i = 0; i < s.length; i++) hsh = (hsh * 31 + s.charCodeAt(i)) | 0; return Math.abs(hsh) % PALETTE.length; }
    function colorFor(s) { return PALETTE[paletteIndex(s)]; }
    function borderFor(s) { return PALETTE_BORDER[paletteIndex(s)]; }
    function toMin(s) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(s || "")); return m ? (parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) : null; }
    function fmtHM(m) { return pad2(Math.floor(m / 60)) + ":" + pad2(m % 60); }

    var _weekCache = {};
    function parseWeeks(s) {
      var key = String(s || "");
      if (_weekCache[key] !== undefined) return _weekCache[key];
      var out = {};
      var str = key.replace(/周/g, "").replace(/[()（）\s]/g, "");
      var parts = str.split(",");
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i]; if (!p) continue;
        var odd = p.indexOf("单") >= 0, even = p.indexOf("双") >= 0;
        p = p.replace(/[单双]/g, "");
        var mm = /^(\d+)\s*-\s*(\d+)$/.exec(p);
        if (mm) { var a = parseInt(mm[1], 10), b = parseInt(mm[2], 10); for (var k = a; k <= b; k++) { if (odd && k % 2 === 0) continue; if (even && k % 2 === 1) continue; out[k] = true; } }
        else if (/^\d+$/.test(p)) out[parseInt(p, 10)] = true;
      }
      _weekCache[key] = out;
      return out;
    }
    function weekNo(d) { var m = startOfWeek(d); var diff = Math.round((m.getTime() - WEEK1_DATE.getTime()) / 86400000); return Math.floor(diff / 7) + 1; }
    function classOccurs(ev, d) {
      if (ymd(d) > COURSE_END) return false;
      if (weekdayOf(d) !== ev.weekday) return false;
      return !!parseWeeks(ev.weeks)[weekNo(d)];
    }
    function recurs(ev, d) {
      var ds = ymd(d);
      if (ev.from && ds < ev.from) return false;
      if (ev.until && ds > ev.until) return false;
      if (ev.skip && ev.skip.indexOf(ds) >= 0) return false;
      var wds = ev.weekdays || [];
      for (var i = 0; i < wds.length; i++) if (wds[i] === weekdayOf(d)) return true;
      return false;
    }
    function occurs(ev, d) {
      if (ev.kind === "class") return classOccurs(ev, d);
      if (ev.kind === "recurring") return recurs(ev, d);
      var ds = ymd(d);
      if (ev.dates && ev.dates.length) return ev.dates.indexOf(ds) >= 0;
      return ev.date === ds;
    }
    function startMinOf(ev) { if (ev.kind === "class") return toMin(PERIOD_START[ev.periodStart]) || 0; var t = toMin(ev.start); return t === null ? 0 : t; }
    function endMinOf(ev) { if (ev.kind === "class") return toMin(PERIOD_END[ev.periodEnd]) || 0; var t = toMin(ev.end); return t === null ? startMinOf(ev) + 60 : t; }
    function kindOf(ev) { if (ev.kind === "class") return "class"; if (ev.type === "work") return "work"; return ev.kind === "recurring" ? "recurring" : ev.kind; }
    function isWork(ev) { return ev.type === "work"; }
    function checkable(ev) { return ev.kind === "custom" || ev.kind === "recurring"; }
    function labelOf(ev) { return ev.kind === "class" ? (ev.short || ev.title) : ev.title; }
    function chipTime(ev) { if (ev.kind === "class") return PERIOD_START[ev.periodStart] || ""; if (isAllDay(ev)) return "全天"; return ev.start || ""; }
    function isDone(ev, ds) { if (ev.done === true) return true; return !!(ev.doneMap && ev.doneMap[ds]); }
    function isAllDay(ev) { return ev.kind !== "class" && !ev.start; }
    function toggleDone(list, id, ds) {
      return list.map(function (e) {
        if (e.id !== id) return e;
        var c = {}; for (var k in e) c[k] = e[k];
        var dm = {}; for (var k2 in (e.doneMap || {})) dm[k2] = e.doneMap[k2];
        dm[ds] = !dm[ds];
        c.doneMap = dm;
        return c;
      });
    }
    function dayItems(events, d) {
      var out = [];
      for (var i = 0; i < events.length; i++) { var e = events[i]; if (occurs(e, d)) out.push({ ev: e, kind: kindOf(e), label: labelOf(e) }); }
      out.sort(function (a, b) { var aa = isAllDay(a.ev) ? -1 : startMinOf(a.ev), bb = isAllDay(b.ev) ? -1 : startMinOf(b.ev); return aa - bb; });
      return out;
    }
    function cloneBuiltin() { return JSON.parse(JSON.stringify(BUILTIN)); }
    function loadEvents() {
      try { var raw = window.localStorage.getItem(STORAGE_KEY); if (raw) { var parsed = JSON.parse(raw); if (parsed && parsed.v === SEED_VERSION && Array.isArray(parsed.events)) return parsed.events; } } catch (e) {}
      var seed = cloneBuiltin(); saveEvents(seed); return seed;
    }
    function saveEvents(list) { try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: SEED_VERSION, events: list })); } catch (e) {} }
    var NOTES_KEY = "dsh-event-schedule:notes:v1";
    var BACKUP_KEY = "dsh-event-schedule:backups:v1";
    function loadJson(key, fallback) { try { var raw = window.localStorage.getItem(key); if (raw) { var v = JSON.parse(raw); if (v !== null && v !== undefined) return v; } } catch (e) {} return fallback; }
    function saveJson(key, val) { try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
    function stamp(iso) { var d = new Date(iso); return (d.getMonth() + 1) + "月" + d.getDate() + "日 " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()); }
    function dayLabel(v) { var str = String(v || ""); return parseInt(str.slice(5, 7), 10) + "月" + parseInt(str.slice(8, 10), 10) + "日"; }
    function nextSeq(events) { var m = 0; for (var i = 0; i < events.length; i++) { var s = events[i].seq || 0; if (s > m) m = s; } return m + 1; }
    var ICS_DAY = { SU: 7, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

    function icsUnescape(s) {
      return String(s || "").replace(/\\[nN]/g, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\");
    }
    function parseIcsStamp(v) {
      var m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?)?(Z)?$/.exec(String(v || "").trim().toUpperCase());
      if (!m) return null;
      var y = parseInt(m[1], 10), mo = parseInt(m[2], 10), da = parseInt(m[3], 10), hasT = !!m[4];
      if (m[7]) {
        var dt = new Date(Date.UTC(y, mo - 1, da, hasT ? parseInt(m[4], 10) : 0, m[5] ? parseInt(m[5], 10) : 0, 0));
        return { date: ymd(dt), time: hasT ? (pad2(dt.getHours()) + ":" + pad2(dt.getMinutes())) : "" };
      }
      return { date: y + "-" + pad2(mo) + "-" + pad2(da), time: hasT ? (pad2(parseInt(m[4], 10)) + ":" + pad2(m[5] ? parseInt(m[5], 10) : 0)) : "" };
    }
    function icsToRecord(vev) {
      var title = icsUnescape(vev.SUMMARY || "").split("\n")[0].trim();
      if (!title) title = icsUnescape(vev.DESCRIPTION || "").split("\n")[0].trim() || "工作安排";
      var st = parseIcsStamp(vev.DTSTART);
      if (!st) return null;
      var en = parseIcsStamp(vev.DTEND);
      var note = "";
      if (vev.LOCATION) note += icsUnescape(vev.LOCATION).split("\n")[0].trim();
      if (vev.DESCRIPTION) { var dsc = icsUnescape(vev.DESCRIPTION).split("\n")[0].trim(); if (dsc && dsc !== title && note.indexOf(dsc) < 0) note += (note ? " · " : "") + dsc; }
      var start = st.time || "", end = (en && en.time) || "";
      if (start && end && toMin(end) !== null && toMin(start) !== null && toMin(end) <= toMin(start)) end = "";
      var rrule = String(vev.RRULE || "").toUpperCase();
      var skip = [];
      if (vev.EXDATE) {
        String(vev.EXDATE).split(/[,\n]/).forEach(function (x) { var p = parseIcsStamp(x.trim()); if (p && skip.indexOf(p.date) < 0) skip.push(p.date); });
      }
      var rec = { title: title, note: note, start: start, end: end, date: st.date, skip: skip };
      if (/FREQ=WEEKLY/.test(rrule)) {
        var bm = /BYDAY=([^;]+)/.exec(rrule);
        var wds = [];
        if (bm) String(bm[1]).split(",").forEach(function (tok) { var k = tok.replace(/^[+-]?\d+/, "").trim(); if (ICS_DAY[k]) wds.push(ICS_DAY[k]); });
        if (!wds.length) wds = [weekdayOf(parseYmd(st.date))];
        rec.weekly = true; rec.weekdays = wds; rec.from = st.date;
        delete rec.date;
        var um = /UNTIL=([^;]+)/.exec(rrule);
        if (um) { var up = parseIcsStamp(um[1]); if (up) rec.until = up.date; }
        if (!rec.until) { var cm = /COUNT=(\d+)/.exec(rrule); if (cm) { try { rec.until = ymd(addDays(parseYmd(st.date), Math.min(370, (parseInt(cm[1], 10) - 1) * 7))); } catch (e0) {} } }
        return rec;
      }
      if (/FREQ=DAILY/.test(rrule)) {
        var um2 = /UNTIL=([^;]+)/.exec(rrule), cm2 = /COUNT=(\d+)/.exec(rrule);
        var maxN = cm2 ? Math.min(120, parseInt(cm2[1], 10)) : 120;
        var untilDs = um2 ? (parseIcsStamp(um2[1]) || {}).date || "" : "";
        var days = [], cur = parseYmd(st.date);
        for (var di = 0; di < maxN; di++) {
          var dds = ymd(cur);
          if (untilDs && dds > untilDs) break;
          days.push(dds); cur = addDays(cur, 1);
        }
        if (days.length > 1) { delete rec.date; rec.dates = days; }
      }
      return rec;
    }
    function parseIcs(text) {
      var raw = String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\n[ \t]/g, "");
      var lines = raw.split("\n");
      var blocks = [], cur = null;
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i], tr = line.trim();
        if (/^BEGIN:VEVENT$/i.test(tr)) { cur = {}; continue; }
        if (/^END:VEVENT$/i.test(tr)) { if (cur) blocks.push(cur); cur = null; continue; }
        if (!cur) continue;
        var idx = line.indexOf(":");
        if (idx < 0) continue;
        var keyRaw = line.slice(0, idx), val = line.slice(idx + 1);
        var semi = keyRaw.indexOf(";");
        var key = (semi > 0 ? keyRaw.slice(0, semi) : keyRaw).toUpperCase();
        if (!key) continue;
        cur[key] = cur[key] ? (cur[key] + "\n" + val) : val;
      }
      var out = [], seen = {};
      for (var j = 0; j < blocks.length; j++) {
        var rec = icsToRecord(blocks[j]);
        if (!rec) continue;
        var sig = rec.title + "|" + (rec.date || (rec.from || "") + (rec.weekdays || []).join(",")) + "|" + (rec.start || "");
        if (seen[sig]) continue;
        seen[sig] = true;
        out.push(rec);
      }
      return out;
    }
    function splitDelimited(line, d) {
      var out = [], cur = "", q = false;
      for (var i = 0; i < line.length; i++) {
        var ch = line.charAt(i);
        if (q) {
          if (ch === '"') { if (line.charAt(i + 1) === '"') { cur += '"'; i++; } else q = false; }
          else cur += ch;
        } else if (ch === '"') q = true;
        else if (ch === d) { out.push(cur); cur = ""; }
        else cur += ch;
      }
      out.push(cur);
      return out;
    }
    function detectDelim(line) {
      var cand = ["\t", ",", ";", "|"], best = ",", bestN = -1;
      for (var i = 0; i < cand.length; i++) {
        var n = line.split(cand[i]).length - 1;
        if (n > bestN) { bestN = n; best = cand[i]; }
      }
      return best;
    }
    function guessColumns(headers) {
      var cols = { title: -1, date: -1, start: -1, end: -1, note: -1, imp: -1 };
      for (var i = 0; i < headers.length; i++) {
        var s = String(headers[i] || "").replace(/[\s"（）()【】\[\]]/g, "").toLowerCase();
        if (!s) continue;
        if (cols.date < 0 && /日期|date|哪天|当日/.test(s)) { cols.date = i; continue; }
        if (cols.start < 0 && /开始|起始|start|from/.test(s) && !/日期|date/.test(s)) { cols.start = i; continue; }
        if (cols.end < 0 && /结束|终止|end|until|结束时间/.test(s) && !/日期|date/.test(s)) { cols.end = i; continue; }
        if (cols.imp < 0 && /重要|优先|priority|importance/.test(s)) { cols.imp = i; continue; }
        if (cols.note < 0 && /备注|说明|标注|地点|note|desc|remark|location|where/.test(s)) { cols.note = i; continue; }
        if (cols.title < 0 && /标题|事件|事项|名称|内容|安排|工作|title|summary|subject|event|name|task|what/.test(s)) { cols.title = i; continue; }
      }
      return cols;
    }
    function parseFlexDate(v) {
      var s = String(v || "").trim();
      if (!s) return "";
      var m = /(\d{4})[-/年.](\d{1,2})[-/月.](\d{1,2})/.exec(s);
      if (m) return m[1] + "-" + pad2(parseInt(m[2], 10)) + "-" + pad2(parseInt(m[3], 10));
      if (/^\d{8}$/.test(s)) return s.slice(0, 4) + "-" + s.slice(4, 6) + "-" + s.slice(6, 8);
      m = /(\d{1,2})[-/月.](\d{1,2})日?/.exec(s);
      if (m) return String(new Date().getFullYear()) + "-" + pad2(parseInt(m[1], 10)) + "-" + pad2(parseInt(m[2], 10));
      return "";
    }
    function parseFlexTime(v) {
      var m = /(\d{1,2})[:：](\d{2})/.exec(String(v || ""));
      return m ? (pad2(parseInt(m[1], 10)) + ":" + m[2]) : "";
    }
    function parseTimeRange(v) {
      var s = String(v || "");
      var m = /(\d{1,2})[:：](\d{2})\s*(?:[-–—~～至到]|to)\s*(\d{1,2})[:：](\d{2})/i.exec(s);
      if (m) return { start: pad2(parseInt(m[1], 10)) + ":" + m[2], end: pad2(parseInt(m[3], 10)) + ":" + m[4] };
      return { start: parseFlexTime(s), end: "" };
    }
    function normImp(v) {
      var s = String(v || "").trim().toLowerCase();
      if (/high|高|重要紧急|1/.test(s) && s.indexOf("低") < 0) return "high";
      if (/low|低/.test(s)) return "low";
      return "medium";
    }
    function parseCsvSchedule(text) {
      var lines = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
      var rows = [];
      for (var i = 0; i < lines.length; i++) if (lines[i].trim()) rows.push(lines[i]);
      if (!rows.length) return [];
      var delim = detectDelim(rows[0]);
      var header = splitDelimited(rows[0], delim);
      var cols = guessColumns(header);
      var first = 0;
      if (cols.title < 0) {
        cols.title = 0;
        if (cols.date >= 0 || cols.start >= 0) first = 0;
      } else if (cols.date >= 0 || cols.start >= 0 || cols.note >= 0) {
        first = 1;
      }
      var headIsHeader = !!(cols.date >= 0 || cols.start >= 0 || cols.note >= 0 || /标题|事件|事项|title|summary|name/i.test(header[0]));
      var out = [];
      for (var r = headIsHeader ? 1 : first; r < rows.length; r++) {
        var cells = splitDelimited(rows[r], delim);
        var title = String(cells[cols.title] || "").trim();
        if (!title) continue;
        var dateRaw = cols.date >= 0 ? String(cells[cols.date] || "") : "";
        var startRaw = cols.start >= 0 ? String(cells[cols.start] || "") : "";
        var endRaw = cols.end >= 0 ? String(cells[cols.end] || "") : "";
        var ds = parseFlexDate(dateRaw);
        if (!ds) ds = parseFlexDate(startRaw);
        if (!ds) continue;
        var range = parseTimeRange(startRaw);
        var start = range.start, end = range.end || parseFlexTime(endRaw);
        if (start && end && toMin(end) !== null && toMin(start) !== null && toMin(end) <= toMin(start)) end = "";
        var note = cols.note >= 0 ? String(cells[cols.note] || "").trim() : "";
        out.push({ title: title, date: ds, start: start, end: end, note: note, importance: cols.imp >= 0 ? normImp(cells[cols.imp]) : "medium" });
      }
      return out;
    }
    function parseJsonSchedule(text) {
      var data = JSON.parse(String(text || ""));
      var arr = Array.isArray(data) ? data : (data && (data.events || data.items || data.list)) || [];
      var out = [];
      for (var i = 0; i < arr.length; i++) {
        var o = arr[i] || {};
        var title = String(o.title || o.summary || o.name || o.subject || o["标题"] || o["事件"] || o["事项"] || "").trim();
        if (!title) continue;
        var start = parseFlexTime(o.start || o.startTime || o["开始"] || o["开始时间"] || "");
        var end = parseFlexTime(o.end || o.endTime || o["结束"] || o["结束时间"] || "");
        var note = String(o.note || o.desc || o.description || o.location || o["备注"] || o["标注"] || "").trim();
        var rec = { title: title, note: note, start: start, end: end, importance: normImp(o.importance || o["重要性"]) };
        if (o.weekdays && o.weekdays.length) {
          rec.weekly = true; rec.weekdays = o.weekdays.slice(); rec.from = parseFlexDate(o.from) || ""; rec.until = parseFlexDate(o.until) || "";
        } else if (o.dates && o.dates.length) {
          rec.dates = [];
          for (var k = 0; k < o.dates.length; k++) { var ds2 = parseFlexDate(o.dates[k]); if (ds2) rec.dates.push(ds2); }
          if (!rec.dates.length) continue;
        } else {
          rec.date = parseFlexDate(o.date || o.day || o["日期"] || o.startDate || "");
          if (!rec.date) continue;
        }
        out.push(rec);
      }
      return out;
    }
    function parseScheduleFile(text, filename) {
      var name = String(filename || "").toLowerCase();
      var body = String(text || "").replace(/^\uFEFF/, "");
      if (/\.json$/i.test(name) || /^\s*[\[{]/.test(body)) return parseJsonSchedule(body);
      if (/\.ics$/i.test(name) || /BEGIN:VCALENDAR/i.test(body)) return parseIcs(body);
      return parseCsvSchedule(body);
    }



    var _dark = null;
    function darkMode() {
      if (_dark !== null) return _dark;
      try {
        var c = ""; try { c = getComputedStyle(document.body).color || ""; } catch (e0) {} if (!c) c = getComputedStyle(document.documentElement).color || "";
        var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c);
        if (m) { _dark = ((+m[1]) * 0.299 + (+m[2]) * 0.587 + (+m[3]) * 0.114) > 140; return _dark; }
      } catch (e) {}
      _dark = false; return _dark;
    }

    var STYLE_ID = "dsh-event-schedule-styles";
    var CSS = ".esh-root{display:flex;flex-direction:column;height:100%;min-height:0;overflow:hidden;color:var(--dsw-alias-label-primary,inherit);font-size:13px;line-height:1.5;font-family:inherit}.esh-top{display:flex;align-items:center;gap:12px;padding:16px 20px 8px;flex-wrap:wrap}.esh-title{font-size:19px;font-weight:700;letter-spacing:.2px}.esh-pills{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.esh-pill{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;padding:2px 9px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.24));opacity:.9}.esh-pill i{width:7px;height:7px;border-radius:50%;display:block;flex:none}.esh-top .grow{flex:1}.esh-toolbar{display:flex;align-items:center;gap:10px;padding:0 20px 10px;flex-wrap:wrap}.esh-seg{display:inline-flex;gap:2px;padding:3px;border-radius:10px;background:var(--dsw-alias-interactive-bg-hover,rgba(110,118,129,.14))}.esh-seg button{border:none;background:transparent;color:inherit;font-family:inherit;font-size:12px;padding:4px 13px;border-radius:8px;cursor:pointer;opacity:.75}.esh-seg button.on{background:var(--dsw-alias-bg-base,#1e1f22);opacity:1;font-weight:600;box-shadow:0 1px 4px rgba(0,0,0,.18)}.esh-nav{display:inline-flex;align-items:center;gap:6px}.esh-icobtn{width:28px;height:28px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.28));background:transparent;color:inherit;cursor:pointer;font-size:14px;line-height:1;display:inline-flex;align-items:center;justify-content:center;padding:0}.esh-icobtn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(110,118,129,.18))}.esh-navlabel{font-size:13px;font-weight:650;min-width:118px;text-align:center}.esh-today{border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.28));background:transparent;color:inherit;border-radius:8px;padding:4px 11px;cursor:pointer;font-size:12px;font-family:inherit}.esh-today:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(110,118,129,.16))}.esh-btn{border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.28));background:transparent;color:inherit;border-radius:8px;padding:5px 12px;cursor:pointer;font-size:12px;font-family:inherit}.esh-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(110,118,129,.16))}.esh-btn-primary{background:#3b7ddd;border-color:#3b7ddd;color:#fff;font-weight:600}.esh-btn-primary:hover{background:#2f6cc6;border-color:#2f6cc6}.esh-btn-danger{color:#e5484d;border-color:rgba(229,72,77,.45)}.esh-btn-danger:hover{background:rgba(229,72,77,.12);border-color:#e5484d}.esh-btn-sm{padding:2px 8px;font-size:11px;border-radius:6px}.esh-scroll{flex:1;min-height:0;overflow-y:auto;padding:0 20px 22px}.esh-month{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:1px;background:var(--dsw-alias-border-l1,rgba(128,128,128,.2));border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.2));border-radius:14px;overflow:hidden}.esh-mhead{background:var(--dsw-alias-bg-layer-1,rgba(127,127,127,.06));text-align:center;font-size:12px;font-weight:650;padding:7px 0;opacity:.72}.esh-cell{background:var(--dsw-alias-bg-layer-1,#fff);padding:5px 5px 6px;min-height:104px;display:flex;flex-direction:column;gap:3px;cursor:pointer;overflow:hidden;position:relative}.esh-cell:hover{box-shadow:inset 0 0 0 1px rgba(59,125,221,.35)}.esh-cell.other{opacity:.4}.esh-cell.sel{box-shadow:inset 0 0 0 2px #3b7ddd}.esh-cell-top{display:flex;align-items:center;gap:4px;min-height:20px}.esh-cnum{font-size:12px;opacity:.85;width:21px;height:21px;display:flex;align-items:center;justify-content:center;border-radius:999px;flex:none}.esh-cnum.today{background:#3b7ddd;color:#fff;font-weight:700;opacity:1}.esh-cnt{margin-left:auto;font-size:10px;opacity:.5}.esh-chip{font-size:10.5px;line-height:1.6;padding:0 5px;border-radius:5px;flex:none;border-left:3px solid transparent;display:flex;align-items:center;gap:4px;min-width:0;overflow:hidden}.esh-chip-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.esh-chip-time{flex:none;font-size:9.5px;opacity:.65;white-space:nowrap;font-variant-numeric:tabular-nums}.esh-chip[data-k=class]{background:rgba(59,125,221,.14);border-left-color:rgba(59,125,221,.85)}.esh-chip[data-k=training]{background:rgba(47,158,111,.16);border-left-color:rgba(47,158,111,.9)}.esh-chip[data-k=custom]{background:rgba(233,150,20,.18);border-left-color:rgba(233,150,20,.95)}.esh-chip[data-k=recurring]{background:rgba(160,110,220,.16);border-left-color:rgba(160,110,220,.9)}.esh-chip.done{opacity:.45;text-decoration:line-through}.esh-more{font-size:10px;opacity:.5;padding-left:3px}.esh-tlwrap{border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.22));border-radius:14px;overflow:hidden;overflow-x:auto}.esh-tl{min-width:640px}.esh-tlhead{display:grid;grid-template-columns:60px repeat(7,minmax(0,1fr));border-bottom:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.22))}.esh-tlhd{text-align:center;font-size:12px;font-weight:650;padding:6px 2px;border-left:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.14))}.esh-tlhd small{display:block;font-weight:400;opacity:.55;font-size:10px}.esh-tlhd.today{color:#3b7ddd}.esh-tlallday{display:grid;grid-template-columns:60px repeat(7,minmax(0,1fr));border-bottom:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.18))}.esh-tlad{font-size:10px;opacity:.6;display:flex;align-items:center;justify-content:center;padding:3px 0}.esh-tladcell{padding:3px 4px;display:flex;flex-direction:column;gap:2px;border-left:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.12))}.esh-adchip{font-size:10px;padding:1px 5px;border-radius:4px;background:rgba(233,150,20,.18);border-left:3px solid rgba(233,150,20,.9);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}.esh-tlbody{position:relative;display:grid;grid-template-columns:60px repeat(7,minmax(0,1fr));height:572px}.esh-tlgrid{position:absolute;left:60px;right:0;top:0;bottom:0;background-image:repeating-linear-gradient(to bottom,transparent,transparent 43px,var(--dsw-alias-border-l1,rgba(128,128,128,.14)) 43px,var(--dsw-alias-border-l1,rgba(128,128,128,.14)) 44px);pointer-events:none}.esh-tlhour{position:absolute;left:0;width:60px;font-size:10px;opacity:.55;text-align:right;padding-right:6px;transform:translateY(-7px)}.esh-tlcol{position:relative;border-left:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.14))}.esh-tlblock{position:absolute;box-sizing:border-box;border-radius:7px;padding:3px 6px;font-size:10.5px;line-height:1.32;overflow:hidden;cursor:pointer;z-index:2;color:#26282d;box-shadow:0 1px 3px rgba(0,0,0,.12)}.esh-tlblock{display:flex;flex-direction:column;justify-content:center}.esh-tlblock-row{display:flex;align-items:baseline;gap:5px;min-width:0}.esh-tlblock-row b{flex:1;min-width:0;font-size:11.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.esh-tlblock-row span{flex:none;opacity:.72;font-size:9.5px;white-space:nowrap}.esh-tlblock-sub{font-size:9.5px;opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}.esh-tlnow{position:absolute;left:54px;right:0;height:2px;background:#e5484d;z-index:3;pointer-events:none}.esh-tlnow{position:absolute;left:60px;right:0;height:0;border-top:2px solid #e5484d;z-index:5;pointer-events:none}.esh-tlnow::before{content:'';position:absolute;left:-4px;top:-4px;width:6px;height:6px;border-radius:50%;background:#e5484d}.esh-foot{margin-top:10px;font-size:11.5px;opacity:.6;line-height:1.8}.esh-daily{display:flex;flex-direction:column;gap:12px}.esh-daybar{display:flex;align-items:center;gap:10px}.esh-daytitle{font-size:16px;font-weight:700}.esh-daytitle small{font-weight:400;font-size:12px;opacity:.6;margin-left:6px}.esh-card{border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.2));border-radius:14px;overflow:hidden;background:var(--dsw-alias-bg-layer-1,rgba(127,127,127,.03))}.esh-card-h{display:flex;align-items:center;gap:8px;padding:9px 14px;font-size:12.5px;font-weight:650;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.14))}.esh-card-h .p{margin-left:auto;font-weight:400;opacity:.6;font-size:11.5px}.esh-row{display:flex;align-items:flex-start;gap:10px;padding:9px 14px;border-top:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.1))}.esh-row:first-of-type{border-top:none}.esh-row .tm{width:100px;flex:none;font-size:11px;opacity:.62;line-height:1.4;padding-top:1px}.esh-row .main{flex:1;min-width:0}.esh-row .tt{font-size:13px;font-weight:650;display:flex;align-items:center;gap:6px;flex-wrap:wrap}.esh-row .nt{font-size:11.5px;opacity:.6;margin-top:1px;word-break:break-word}.esh-row .ac{display:flex;gap:6px;flex:none;align-items:center}.esh-row.done .tt{text-decoration:line-through;opacity:.5}.esh-imp{font-size:10.5px;font-weight:700;padding:0 7px;border-radius:999px;flex:none}.esh-imp[data-i=high]{color:#e5484d;background:rgba(229,72,77,.14)}.esh-imp[data-i=medium]{color:#c77d09;background:rgba(199,125,9,.15)}.esh-imp[data-i=low]{color:#7a8390;background:rgba(122,131,144,.16)}.esh-check{width:19px;height:19px;border-radius:6px;border:1.5px solid var(--dsw-alias-border-l2,rgba(128,128,128,.5));background:transparent;color:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:12px;flex:none;padding:0;line-height:1;margin-top:1px}.esh-check.on{background:#2f9e6f;border-color:#2f9e6f;color:#fff}.esh-empty{padding:26px 0;text-align:center;opacity:.5;font-size:12.5px}.esh-mask{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:1000;padding:20px}.esh-modal{width:min(560px,100%);max-height:90vh;overflow:auto;border-radius:16px;padding:20px 22px;box-shadow:0 24px 70px rgba(0,0,0,.45);border:1px solid rgba(128,128,128,.28);background:#fff;color:#1b1c1f}.esh-modal[data-dark=true]{background:#23252b;color:#eceef2}.esh-mtitle{font-size:17px;font-weight:700;margin-bottom:4px}.esh-mhint{font-size:11.5px;opacity:.6;margin-bottom:14px}.esh-flabel{font-size:12px;font-weight:600;opacity:.75;margin:0 0 6px}.esh-fblock{margin-bottom:14px}.esh-modal input[type=text],.esh-modal input[type=date],.esh-modal input[type=time],.esh-modal textarea{width:100%;box-sizing:border-box;font-family:inherit;font-size:13px;padding:8px 10px;border-radius:10px;border:1px solid rgba(128,128,128,.35);background:rgba(127,127,127,.06);color:inherit;outline:none}.esh-modal[data-dark=true] input[type=text],.esh-modal[data-dark=true] input[type=date],.esh-modal[data-dark=true] input[type=time],.esh-modal[data-dark=true] textarea{background:rgba(255,255,255,.06)}.esh-modal textarea{resize:vertical;min-height:56px}.esh-times{display:flex;gap:10px;align-items:center}.esh-times .sep{opacity:.5}.esh-seg2{display:inline-flex;gap:2px;padding:3px;border-radius:10px;background:rgba(127,127,127,.12)}.esh-seg2 button{border:none;background:transparent;color:inherit;font-family:inherit;font-size:12px;padding:5px 14px;border-radius:8px;cursor:pointer;opacity:.7}.esh-seg2 button.on{background:rgba(127,127,127,.2);opacity:1;font-weight:650}.esh-days{display:flex;gap:6px;flex-wrap:wrap}.esh-daychip{padding:5px 10px;border-radius:8px;border:1px solid rgba(128,128,128,.3);background:transparent;color:inherit;font-family:inherit;font-size:12px;cursor:pointer}.esh-daychip.on{background:rgba(59,125,221,.16);border-color:#3b7ddd;color:#3b7ddd;font-weight:650}.esh-mini{border:1px solid rgba(128,128,128,.24);border-radius:12px;padding:8px}.esh-mini-h{display:flex;align-items:center;gap:8px;margin-bottom:6px;font-size:12px;font-weight:650}.esh-mini-h .grow{flex:1}.esh-mini-g{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}.esh-mini-w{text-align:center;font-size:10px;opacity:.55;padding:2px 0}.esh-mini-d{text-align:center;font-size:11.5px;padding:4px 0;border-radius:7px;cursor:pointer;border:1px solid transparent}.esh-mini-d:hover{background:rgba(127,127,127,.12)}.esh-mini-d.out{opacity:.3}.esh-mini-d.on{background:#3b7ddd;color:#fff;font-weight:700}.esh-mini-d.today{box-shadow:inset 0 0 0 1.5px #3b7ddd}.esh-impchips{display:flex;gap:6px}.esh-impchip{padding:5px 12px;border-radius:9px;border:1px solid rgba(128,128,128,.3);background:transparent;color:inherit;font-family:inherit;font-size:12px;cursor:pointer}.esh-impchip.on[data-i=high]{background:rgba(229,72,77,.16);border-color:#e5484d;color:#e5484d;font-weight:650}.esh-impchip.on[data-i=medium]{background:rgba(199,125,9,.16);border-color:#c77d09;color:#c77d09;font-weight:650}.esh-impchip.on[data-i=low]{background:rgba(122,131,144,.16);border-color:#7a8390;color:#7a8390;font-weight:650}.esh-preview{font-size:12px;padding:9px 12px;border-radius:10px;background:rgba(59,125,221,.1);border:1px solid rgba(59,125,221,.25);line-height:1.6}.esh-mactions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}.esh-dprompt{display:flex;flex-direction:column;gap:8px;margin-top:10px}.esh-dprompt .esh-btn{width:100%;padding:10px 14px;font-size:13px}.esh-note-card{border:1px dashed rgba(128,128,128,.45);border-radius:12px;padding:10px 14px;cursor:pointer;background:rgba(250,220,120,.12)}\n.esh-note-card:hover{border-color:rgba(233,180,20,.8);background:rgba(250,220,120,.18)}\n.esh-note-card.has{border-style:solid;border-color:rgba(233,180,20,.55)}\n.esh-note-head{font-size:12px;font-weight:650;opacity:.85;display:flex;align-items:center;gap:6px;margin-bottom:4px}\n.esh-note-text{font-size:12.5px;line-height:1.65;white-space:pre-wrap;word-break:break-word}\n.esh-note-empty{font-size:12px;opacity:.5}\n.esh-note-mark{font-size:10px;opacity:.75;margin-left:auto;color:#d9a30b}\n.esh-note-input{width:100%;box-sizing:border-box;font-family:inherit;font-size:13px;padding:10px;border-radius:10px;border:1px solid rgba(128,128,128,.35);background:rgba(127,127,127,.06);color:inherit;outline:none;resize:vertical;min-height:130px;line-height:1.6}\n.esh-bk-list{display:flex;flex-direction:column;gap:8px;margin:10px 0;max-height:300px;overflow:auto}\n.esh-bk-row{display:flex;align-items:center;gap:8px;border:1px solid rgba(128,128,128,.22);border-radius:10px;padding:8px 10px}\n.esh-bk-main{flex:1;min-width:0}\n.esh-bk-time{font-size:12.5px;font-weight:650}\n.esh-bk-sub{font-size:11px;opacity:.6}\n.esh-full{width:100%}\n.esh-detail-note{margin:8px 12px;padding:8px 10px;border-radius:9px;background:rgba(250,220,120,.14);font-size:12px;line-height:1.65;white-space:pre-wrap}\n.esh-tlhd{cursor:pointer}.esh-tlhd:hover{background:rgba(59,125,221,.12)}\n.esh-3col{display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap}\n.esh-c-course{flex:1.3 1 320px;min-width:300px}\n.esh-c-agenda{flex:1.1 1 280px;min-width:260px}\n.esh-c-note{flex:0.8 1 220px;min-width:220px;max-width:360px}\n.esh-c-note .esh-note-card{min-height:200px}\n.esh-dtl{border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.18));border-radius:10px;overflow:hidden}\n.esh-dtl-allday{padding:6px 8px;display:flex;flex-direction:column;gap:4px;border-bottom:1px solid rgba(128,128,128,.14)}\n.esh-dtl-adrow{display:flex;align-items:center;gap:6px;font-size:11.5px}\n.esh-dtl-body{position:relative;margin-left:46px}\n.esh-dtl-grid{position:absolute;inset:0;background-image:repeating-linear-gradient(to bottom,transparent,transparent 29px,rgba(128,128,128,.14) 29px,rgba(128,128,128,.14) 30px);pointer-events:none}\n.esh-dtl-hour{position:absolute;left:-46px;width:40px;font-size:9.5px;opacity:.5;text-align:right;transform:translateY(-6px)}\n.esh-dtl-col{position:absolute;inset:0}\n.esh-dtl-block{position:absolute;border-radius:6px;padding:2px 4px;box-sizing:border-box;overflow:hidden;cursor:pointer;color:#26282d;box-shadow:0 1px 3px rgba(0,0,0,.1);display:flex;flex-direction:column;justify-content:center}\n.esh-dtl-block.done{opacity:.55}\n.esh-dtl-row{display:flex;align-items:baseline;gap:4px;min-width:0}\n.esh-dtl-row b{flex:1;min-width:0;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.esh-dtl-row span{flex:none;font-size:9px;opacity:.7;white-space:nowrap}\n.esh-dtl-block .esh-check{width:13px;height:13px;font-size:9px;border-radius:4px;margin:0;flex:none}\n.esh-hintbar{display:flex;flex-direction:column;gap:3px;margin:0 0 12px;padding:11px 14px;border-radius:12px;border:1px dashed rgba(59,125,221,.4);background:rgba(59,125,221,.07);font-size:12.5px;line-height:1.65}.esh-hintbar b{font-size:13px}.esh-hintbar span{opacity:.75}.esh-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:rgba(20,22,26,.94);color:#fff;padding:9px 18px;border-radius:10px;font-size:12.5px;z-index:1100;box-shadow:0 8px 26px rgba(0,0,0,.4)}.esh-chip[data-k=work]{background:rgba(20,150,150,.16);border-left-color:rgba(20,150,150,.9)}.esh-tag{font-size:10px;font-weight:700;padding:0 6px;border-radius:999px;flex:none;line-height:1.5}.esh-tag-work{color:#0d8f8f;background:rgba(20,150,150,.16)}.esh-import{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.esh-import label.esh-btn{cursor:pointer}.esh-import-hint{font-size:11px;opacity:.6;line-height:1.5}.esh-import-msg{margin-top:8px;font-size:11.5px;padding:8px 10px;border-radius:9px;background:rgba(59,125,221,.1);border:1px solid rgba(59,125,221,.25);line-height:1.6}.esh-import-msg.err{background:rgba(229,72,77,.1);border-color:rgba(229,72,77,.35);color:#c93a3f}";
    function installStyles() {
      if (typeof document === "undefined") return;
      var prev = document.getElementById(STYLE_ID);
      if (prev) { if (prev.textContent !== CSS) prev.textContent = CSS; return; }
      var tag = document.createElement("style");
      tag.id = STYLE_ID; tag.textContent = CSS; document.head.appendChild(tag);
    }

    var ErrorBox = Component ? (function () {
      function EB(props) { Component.call(this, props); this.state = { error: null }; }
      EB.prototype = Object.create(Component.prototype);
      EB.prototype.constructor = EB;
      EB.getDerivedStateFromError = function (error) { return { error: error }; };
      EB.prototype.render = function () {
        if (this.state && this.state.error) return h("div", { className: "esh-empty" }, "面板渲染出错：" + ((this.state.error && this.state.error.message) || String(this.state.error)));
        return this.props.children;
      };
      return EB;
    })() : function (props) { return props.children; };

    function ScheduleIcon(props) {
      var size = (props && props.size) || 16;
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true },
        h("rect", { x: 3.2, y: 4.6, width: 17.6, height: 16, rx: 2.6, stroke: "currentColor", strokeWidth: 1.8 }),
        h("path", { d: "M3.2 9.2h17.6", stroke: "currentColor", strokeWidth: 1.8 }),
        h("path", { d: "M8 3.2v3.2M16 3.2v3.2", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" }),
        h("path", { d: "M7.6 13.2h3M7.6 16.8h7.2M13.8 13.2h2.6", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" }));
    }
    function CheckBox(props) {
      return h("button", { type: "button", className: "esh-check" + (props.done ? " on" : ""), title: props.done ? "标记未完成" : "标记完成", onClick: function (e) { e.stopPropagation(); props.onToggle(); } }, props.done ? "✓" : "");
    }

    function MonthCell(props) {
      var d = props.date, ds = ymd(d);
      var inMonth = d.getMonth() === props.cursor.getMonth();
      var items = dayItems(props.events, d);
      var today = ds === props.today;
      var maxChips = 4, chips = items.slice(0, maxChips), extra = items.length - chips.length;
      return h("div", { className: "esh-cell" + (inMonth ? "" : " other") + (ds === props.selected ? " sel" : ""), onClick: function () { props.onSelect(ds); }, onDoubleClick: function () { props.onPickDay(ds); }, title: "双击查看这一天的安排" },
        h("div", { className: "esh-cell-top" },
          h("span", { className: "esh-cnum" + (today ? " today" : "") }, String(d.getDate())),
          props.notes && props.notes[ds] ? h("span", { className: "esh-note-mark", title: "有小贴纸" }, "✦") : null,
          items.length > 0 ? h("span", { className: "esh-cnt" }, items.length + "项") : null),
        chips.map(function (it) {
          return h("div", { key: it.ev.id, className: "esh-chip" + (isDone(it.ev, ds) ? " done" : ""), "data-k": it.kind, title: it.ev.title },
            h("span", { className: "esh-chip-name" }, it.label),
            h("span", { className: "esh-chip-time" }, chipTime(it.ev)));
        }),
        extra > 0 ? h("div", { className: "esh-more" }, "+" + extra) : null);
    }

    function WeekTimeline(props) {
      var ws = startOfWeek(props.cursor);
      var days = [];
      for (var i = 0; i < 7; i++) days.push(addDays(ws, i));
      var cols = days.map(function (d) {
        var items = dayItems(props.events, d);
        var allDay = items.filter(function (it) { return isAllDay(it.ev); });
        var timed = items.filter(function (it) { return !isAllDay(it.ev); }).map(function (it) { return { ev: it.ev, kind: it.kind, start: startMinOf(it.ev), end: endMinOf(it.ev) }; });
        return { d: d, allDay: allDay, timed: timed };
      });

      var head = [h("div", { key: "c", className: "esh-tlhd", style: { borderLeft: "none" } }, "")];
      var allday = [h("div", { key: "a", className: "esh-tlad" }, "全天")];
      cols.forEach(function (c, idx) {
        var today = ymd(c.d) === props.today;
        head.push(h("div", { key: "h" + idx, className: "esh-tlhd" + (today ? " today" : ""), title: "双击查看这一天的安排", onDoubleClick: function () { props.onPickDay(ymd(c.d)); } }, WEEK_NAMES[idx], h("small", null, (c.d.getMonth() + 1) + "/" + c.d.getDate())));
        allday.push(h("div", { key: "ad" + idx, className: "esh-tladcell" },
          c.allDay.map(function (it) { return h("div", { key: it.ev.id, className: "esh-adchip", title: it.ev.title, onClick: function () { props.onEdit(it.ev); } }, it.label); })));
      });

      var hourLabels = [];
      for (var hh = 0; hh <= TL_HOURS; hh++) hourLabels.push(h("div", { key: "hh" + hh, className: "esh-tlhour", style: { top: (hh * TL_HOUR_PX) + "px" } }, fmtHM(TL_START + hh * 60)));

      var colEls = [];
      cols.forEach(function (c, idx) {
        // lane layout
        var items = c.timed.slice().sort(function (a, b) { return a.start - b.start || a.end - b.end; });
        var ends = [];
        for (var i2 = 0; i2 < items.length; i2++) {
          var it = items[i2], lane = 0;
          while (lane < ends.length && ends[lane] > it.start) lane++;
          if (lane === ends.length) ends.push(it.end); else ends[lane] = it.end;
          it.lane = lane;
        }
        var total = Math.max(1, ends.length);
        var blocks = items.map(function (it) {
          var top = Math.max(0, (Math.max(it.start, TL_START) - TL_START) / 60 * TL_HOUR_PX);
          var ht = Math.max(18, (Math.min(it.end, TL_END) - Math.max(it.start, TL_START)) / 60 * TL_HOUR_PX);
          var leftPct = (it.lane * 100) / total;
          var widthPct = 100 / total;
          return h("div", {
            key: it.ev.id,
            className: "esh-tlblock",
            style: { top: top + "px", height: ht + "px", left: "calc(" + leftPct + "% + 1px)", width: "calc(" + widthPct + "% - 3px)", background: colorFor(it.ev.title), borderLeft: "3px solid " + borderFor(it.ev.title), zIndex: 2 },
            title: it.ev.title,
            onClick: function () { props.onEdit(it.ev); }
          },
            h("div", { className: "esh-tlblock-row" },
              h("b", null, it.ev.kind === "class" ? (it.ev.short || it.ev.title) : it.ev.title),
              h("span", null, fmtHM(it.start) + "–" + fmtHM(it.end))),
            (ht >= 56 && it.ev.kind === "class" && it.ev.room) ? h("div", { className: "esh-tlblock-sub" }, it.ev.room) : null);
        });
        colEls.push(h("div", { key: "col" + idx, className: "esh-tlcol", style: { gridColumn: String(idx + 2) } }, blocks));
      });

      var hasAllDay = cols.some(function (c) { return c.allDay.length > 0; });
      var nowEl = null;
      var nowObj = new Date();
      var inWeek = days.some(function (d) { return ymd(d) === props.today; });
      if (inWeek) {
        var nowMin = nowObj.getHours() * 60 + nowObj.getMinutes();
        if (nowMin >= TL_START && nowMin <= TL_END) nowEl = h("div", { className: "esh-tlnow", style: { top: ((nowMin - TL_START) / 60 * TL_HOUR_PX) + "px" } });
      }
      return h("div", { className: "esh-tlwrap" },
        h("div", { className: "esh-tl" },
          h("div", { className: "esh-tlhead" }, head),
          hasAllDay ? h("div", { className: "esh-tlallday" }, allday) : null,
          h("div", { className: "esh-tlbody" },
            h("div", { className: "esh-tlgrid" }),
            hourLabels,
            colEls,
            nowEl)));
    }

    function NoteEditor(props) {
      var n = props.note;
      return h("div", { className: "esh-mask", onClick: function (e) { if (e.target === e.currentTarget) props.onCancel(); } },
        h("div", { className: "esh-modal", "data-dark": String(darkMode()) },
          h("div", { className: "esh-mtitle" }, "小贴纸 · " + dayLabel(n.date)),
          h("div", { className: "esh-mhint" }, "写点当天的日记 / 心情 / 备忘，之后在「每日」里随时翻看。"),
          h("textarea", { className: "esh-note-input", value: n.text || "", placeholder: "今天……", onChange: function (e) { props.onChange({ date: n.date, text: e.target.value }); } }),
          h("div", { className: "esh-mactions" },
            h("button", { type: "button", className: "esh-btn", onClick: props.onCancel }, "取消"),
            h("button", { type: "button", className: "esh-btn esh-btn-primary", onClick: props.onSave }, "保存"))));
    }

    function BackupsPanel(props) {
      return h("div", { className: "esh-mask", onClick: function (e) { if (e.target === e.currentTarget) props.onClose(); } },
        h("div", { className: "esh-modal", "data-dark": String(darkMode()) },
          h("div", { className: "esh-mtitle" }, "还原点"),
          h("div", { className: "esh-mhint" }, "给当前所有事项拍个快照，之后可以随时还原。最多保留 12 个。"),
          h("button", { type: "button", className: "esh-btn esh-btn-primary esh-full", onClick: props.onCreate }, "＋ 新建还原点（保存当前状态）"),
          h("div", { className: "esh-bk-list" }, (props.backups || []).length === 0
            ? h("div", { className: "esh-empty" }, "还没有还原点")
            : props.backups.map(function (b) {
                return h("div", { key: b.id, className: "esh-bk-row" },
                  h("div", { className: "esh-bk-main" },
                    h("div", { className: "esh-bk-time" }, stamp(b.at)),
                    h("div", { className: "esh-bk-sub" }, (b.count || 0) + " 条事项")),
                  h("button", { type: "button", className: "esh-btn esh-btn-sm", onClick: function () { props.onRestore(b); } }, "还原"),
                  h("button", { type: "button", className: "esh-btn esh-btn-sm esh-btn-danger", onClick: function () { props.onDelete(b.id); } }, "删除"));
              })),
          h("div", { className: "esh-mactions" }, h("button", { type: "button", className: "esh-btn", onClick: props.onClose }, "关闭"))));
    }

    function DelPrompt(props) {
      var ev = props.ev, ds = props.ds;
      var isRec = ev.kind === "recurring";
      var multi = !!(ev.dates && ev.dates.length > 1);
      function dayLabel(v) { var str = String(v || ""); return str.slice(0, 4) + "年" + parseInt(str.slice(5, 7), 10) + "月" + parseInt(str.slice(8, 10), 10) + "日"; }
      return h("div", { className: "esh-mask", onClick: function (e) { if (e.target === e.currentTarget) props.onCancel(); } },
        h("div", { className: "esh-modal", "data-dark": String(darkMode()) },
          h("div", { className: "esh-mtitle" }, "删除「" + ev.title + "」"),
          h("div", { className: "esh-mhint" }, isRec ? "这是每周重复的事项：可以只跳过这一天，也可以删掉整个每周安排。" : (multi ? "这是多日事项（共 " + ev.dates.length + " 天）：可以只删这一天，也可以全部删除。" : "确定要删除这条事项吗？")),
          h("div", { className: "esh-dprompt" },
            (isRec || multi) ? h("button", { type: "button", className: "esh-btn", onClick: function () { props.onPick("one"); } }, isRec ? ("只跳过 " + dayLabel(ds) + " 这一次") : ("只删 " + dayLabel(ds) + " 这一天")) : null,
            h("button", { type: "button", className: "esh-btn esh-btn-danger", onClick: function () { props.onPick("all"); } }, isRec ? "删除整个每周安排（全部）" : (multi ? ("删除全部 " + ev.dates.length + " 天") : "确认删除")),
            h("button", { type: "button", className: "esh-btn", onClick: props.onCancel }, "取消"))));
    }

    function DayDetail(props) {
      var d = parseYmd(props.dateStr), weekday = weekdayOf(d);
      var items = dayItems(props.events, d);
      var rows = items.map(function (it) {
        var e = it.ev, done = isDone(e, props.dateStr);
        var canCheck = checkable(it.ev);
        var tm = isAllDay(e) ? "全天" : (e.kind === "class" ? ("第" + e.periodStart + "-" + e.periodEnd + "节\n" + PERIOD_START[e.periodStart] + "–" + PERIOD_END[e.periodEnd]) : (e.start && e.end ? e.start + "–" + e.end : (e.timeText || "")));
        return h("div", { key: e.id + props.dateStr, className: "esh-row" + (done ? " done" : "") },
          canCheck ? h(CheckBox, { done: done, onToggle: function () { props.onToggle(e.id, props.dateStr); } }) : h("span", { className: "tm" }, ""),
          h("span", { className: "tm", style: { whiteSpace: "pre-line" } }, tm),
          h("div", { className: "main" },
            h("div", { className: "tt" }, isWork(e) ? h("span", { className: "esh-tag esh-tag-work" }, "工作") : null, it.label, h("span", { className: "esh-imp", "data-i": e.importance || "medium" }, ({ high: "高", medium: "中", low: "低" })[e.importance] || "中")),
            h("div", { className: "nt" }, e.kind === "class" ? (e.room + " · " + e.teacher + " · " + e.weeks) : (e.note || ""))),
          h("div", { className: "ac" },
            h("button", { className: "esh-btn esh-btn-sm", onClick: function () { props.onEdit(e); } }, "编辑"),
            h("button", { className: "esh-btn esh-btn-sm esh-btn-danger", onClick: function () { props.onAskDelete(e, props.dateStr || props.selected); } }, "删除")));
      });
      if (rows.length === 0) rows.push(h("div", { key: "e", className: "esh-empty" }, "这一天没有安排"));
      return h("div", { className: "esh-card", style: { marginTop: "12px" } },
        h("div", { className: "esh-card-h" }, props.dateStr, h("small", { style: { opacity: ".6", marginLeft: "6px", fontWeight: "400" } }, WEEK_NAMES[weekday - 1]), h("span", { className: "p" }, d.getFullYear() + "年 · 共 " + rows.length + " 项")),
        props.notes && props.notes[props.dateStr] ? h("div", { className: "esh-detail-note" }, props.notes[props.dateStr]) : null,
        rows);
    }

    function DayTimeline(props) {
      var items = props.items || [];
      var HOUR = 30;
      var hours = (TL_END - TL_START) / 60;
      var allDay = items.filter(function (it) { return isAllDay(it.ev); });
      var timed = items.filter(function (it) { return !isAllDay(it.ev); }).map(function (it) { return { ev: it.ev, kind: it.kind, start: startMinOf(it.ev), end: endMinOf(it.ev) }; });
      var sorted = timed.slice().sort(function (a, b) { return a.start - b.start || a.end - b.end; });
      var ends = [];
      sorted.forEach(function (it) {
        var lane = 0;
        while (lane < ends.length && ends[lane] > it.start) lane++;
        if (lane === ends.length) ends.push(it.end); else ends[lane] = it.end;
        it.lane = lane;
      });
      var lanes = Math.max(1, ends.length);
      var hourLabels = [];
      for (var hh = 0; hh <= hours; hh++) hourLabels.push(h("div", { key: "h" + hh, className: "esh-dtl-hour", style: { top: (hh * HOUR) + "px" } }, fmtHM(TL_START + hh * 60)));
      var blocks = sorted.map(function (it) {
        var top = Math.max(0, (Math.max(it.start, TL_START) - TL_START) / 60 * HOUR);
        var ht = Math.max(20, (Math.min(it.end, TL_END) - Math.max(it.start, TL_START)) / 60 * HOUR);
        var canCheck = checkable(it.ev);
        var done = isDone(it.ev, props.dateStr);
        return h("div", {
          key: it.ev.id,
          className: "esh-dtl-block" + (done ? " done" : ""),
          style: { top: top + "px", height: ht + "px", left: "calc(" + (it.lane * 100 / lanes) + "% + 1px)", width: "calc(" + (100 / lanes) + "% - 3px)", background: colorFor(it.ev.title), borderLeft: "3px solid " + borderFor(it.ev.title) },
          title: it.ev.title + " · " + fmtHM(it.start) + "–" + fmtHM(it.end),
          onClick: function () { props.onEdit(it.ev); }
        }, h("div", { className: "esh-dtl-row" },
          canCheck ? h(CheckBox, { done: done, onToggle: function () { props.onToggle(it.ev.id, props.dateStr); } }) : null,
          isWork(it.ev) ? h("span", { className: "esh-tag esh-tag-work", style: { fontSize: "9px", padding: "0 4px" } }, "工作") : null,
          h("b", null, it.ev.title),
          h("span", null, fmtHM(it.start) + "–" + fmtHM(it.end))));
      });
      return h("div", { className: "esh-dtl" },
        allDay.length ? h("div", { className: "esh-dtl-allday" }, allDay.map(function (it) {
          var canCheck = checkable(it.ev);
          var done = isDone(it.ev, props.dateStr);
          return h("div", { key: it.ev.id, className: "esh-dtl-adrow" },
            canCheck ? h(CheckBox, { done: done, onToggle: function () { props.onToggle(it.ev.id, props.dateStr); } }) : null,
            h("span", null, it.label));
        })) : null,
        h("div", { className: "esh-dtl-body", style: { height: (hours * HOUR) + "px" } },
          h("div", { className: "esh-dtl-grid" }),
          hourLabels,
          h("div", { className: "esh-dtl-col" }, blocks)));
    }

    function DailyView(props) {
      var d = parseYmd(props.selected), weekday = weekdayOf(d);
      var items = dayItems(props.events, d);
      var classes = items.filter(function (it) { return it.kind === "class"; });
      var others = items.filter(function (it) { return it.kind !== "class"; });
      var checks = others.filter(function (it) { return checkable(it.ev); });
      var doneN = checks.filter(function (it) { return isDone(it.ev, props.selected); }).length;

      function row(it) {
        var e = it.ev, done = isDone(e, props.selected);
        var tm = "第" + e.periodStart + "-" + e.periodEnd + "节" + "\n" + PERIOD_START[e.periodStart] + "–" + PERIOD_END[e.periodEnd];
        return h("div", { key: e.id + props.selected, className: "esh-row" + (done ? " done" : "") },
          h("span", { className: "tm", style: { whiteSpace: "pre-line" } }, tm),
          h("div", { className: "main" },
            h("div", { className: "tt" }, isWork(e) ? h("span", { className: "esh-tag esh-tag-work" }, "工作") : null, it.label, h("span", { className: "esh-imp", "data-i": e.importance || "medium" }, ({ high: "高", medium: "中", low: "低" })[e.importance] || "中")),
            h("div", { className: "nt" }, e.room + " · " + e.teacher + " · " + e.weeks)),
          h("div", { className: "ac" },
            h("button", { className: "esh-btn esh-btn-sm", onClick: function () { props.onEdit(e); } }, "编辑"),
            h("button", { className: "esh-btn esh-btn-sm esh-btn-danger", onClick: function () { props.onAskDelete(e, props.selected); } }, "删除")));
      }

      var noteVal = props.notes && props.notes[props.selected];
      return h("div", { className: "esh-daily" },
        h("div", { className: "esh-daybar" },
          h("button", { className: "esh-icobtn", onClick: function () { props.onShift(-1); } }, "‹"),
          h("div", { className: "esh-daytitle" }, (d.getMonth() + 1) + "月" + d.getDate() + "日", h("small", null, WEEK_NAMES[weekday - 1] + " · " + d.getFullYear() + "年")),
          h("button", { className: "esh-icobtn", onClick: function () { props.onShift(1); } }, "›"),
          h("button", { className: "esh-today", onClick: props.onToday }, "今天")),
        h("div", { className: "esh-3col" },
          classes.length ? h("div", { className: "esh-c-course" },
            h("div", { className: "esh-card" },
              h("div", { className: "esh-card-h" }, "今日课程", h("span", { className: "p" }, classes.length + " 节")),
              classes.map(row))) : null,
          h("div", { className: "esh-c-agenda" },
            h("div", { className: "esh-card" },
              h("div", { className: "esh-card-h" }, "今日安排", h("span", { className: "p" }, items.length + " 项" + (checks.length ? " · 已完成 " + doneN + "/" + checks.length : ""))),
              items.length
                ? h(DayTimeline, { items: items, dateStr: props.selected, onEdit: props.onEdit, onToggle: props.onToggle })
                : h("div", { className: "esh-empty" }, "今天没有安排"))),
          h("div", { className: "esh-c-note" },
            h("div", { className: "esh-note-card" + (noteVal ? " has" : ""), onClick: function () { props.onEditNote(props.selected); }, title: "点击编辑小贴纸" },
              h("div", { className: "esh-note-head" }, "小贴纸", noteVal ? h("span", { className: "p" }, "点击编辑") : null),
              noteVal ? h("div", { className: "esh-note-text" }, noteVal) : h("div", { className: "esh-note-empty" }, "＋ 写一张小贴纸：今天的心情 / 日记 / 备忘")))));
    }

    function EventForm(props) {
      var f = props.form;
      var mSt = useState(new Date()); var miniMonth = mSt[0]; var setMiniMonth = mSt[1];
      var dark = darkMode();
      function patch(k, v) { var p = {}; for (var kk in f) p[kk] = f[kk]; p[k] = v; props.onChange(p); }
      var isClass = f.kind === "class" && f.mode === "edit";
      var etype = f.etype === "work" ? "work" : "custom";
      var impSt = useState(null); var importMsg = impSt[0]; var setImportMsg = impSt[1];
      function handleFile(e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          var recs = null;
          try { recs = parseScheduleFile(String(reader.result || ""), file.name); }
          catch (err) { setImportMsg({ err: true, text: "解析失败：" + ((err && err.message) || String(err)) }); return; }
          if (!recs || !recs.length) { setImportMsg({ err: true, text: "没解析到可用事项。文本表格第一行建议写表头：标题,日期,开始,结束,备注" }); return; }
          props.onImport(recs, file.name);
        };
        reader.onerror = function () { setImportMsg({ err: true, text: "读取文件失败" }); };
        reader.readAsText(file, "utf-8");
        try { e.target.value = ""; } catch (e2) {}
      }

      var typeSeg = h("div", { className: "esh-fblock" },
        h("div", { className: "esh-flabel" }, "安排类型"),
        h("div", { className: "esh-seg2" },
          [["custom", "自定义安排"], ["work", "工作安排"]].map(function (x) {
            return h("button", { key: x[0], type: "button", className: etype === x[0] ? "on" : "", onClick: function () { patch("etype", x[0]); } }, x[1]);
          })),
        h("div", { style: { fontSize: "11.5px", opacity: ".6", marginTop: "6px", lineHeight: "1.6" } },
          etype === "work" ? "工作安排：可以手填，也可以直接从日程表文件导入（导入后即时加入日历）。" : "自定义安排：随手记的事项，如交作业、社团开会、晚自习。"));

      var importBlock = etype === "work" ? h("div", { className: "esh-fblock" },
        h("div", { className: "esh-flabel" }, "从日程表文件导入"),
        h("div", { className: "esh-import" },
          h("label", { className: "esh-btn" }, "选择文件…",
            h("input", { type: "file", accept: ".ics,.csv,.txt,.json,text/calendar,text/csv,application/json", style: { display: "none" }, onChange: handleFile })),
          h("span", { className: "esh-import-hint" }, "支持 .ics 日历文件、.csv / .txt 表格（可写表头：标题,日期,开始,结束,备注）、.json")),
        importMsg ? h("div", { className: "esh-import-msg" + (importMsg.err ? " err" : "") }, importMsg.text) : null) : null;

      function miniGrid() {
        var first = new Date(miniMonth.getFullYear(), miniMonth.getMonth(), 1);
        var start = startOfWeek(first);
        var last = new Date(miniMonth.getFullYear(), miniMonth.getMonth() + 1, 0);
        var weeks = Math.round((startOfWeek(last) - start) / (7 * 86400000)) + 1;
        var cells = [];
        for (var i = 0; i < 7; i++) cells.push(h("div", { key: "w" + i, className: "esh-mini-w" }, WEEK_NAMES[i]));
        for (var j = 0; j < weeks * 7; j++) {
          var dd = addDays(start, j), ds = ymd(dd);
          var sel = (f.dates || []).indexOf(ds) >= 0;
          cells.push(h("div", {
            key: "d" + j,
            className: "esh-mini-d" + (dd.getMonth() !== miniMonth.getMonth() ? " out" : "") + (sel ? " on" : "") + (ds === ymd(new Date()) ? " today" : ""),
            onClick: function () {
              var list = (f.dates || []).slice();
              var i2 = list.indexOf(ds);
              if (i2 >= 0) list.splice(i2, 1); else list.push(ds);
              list.sort();
              patch("dates", list);
            }
          }, String(dd.getDate())));
        }
        return h("div", { className: "esh-mini" },
          h("div", { className: "esh-mini-h" },
            h("button", { type: "button", className: "esh-icobtn", onClick: function () { setMiniMonth(new Date(miniMonth.getFullYear(), miniMonth.getMonth() - 1, 1)); } }, "‹"),
            h("span", { className: "grow", style: { textAlign: "center" } }, miniMonth.getFullYear() + "年" + (miniMonth.getMonth() + 1) + "月"),
            h("button", { type: "button", className: "esh-icobtn", onClick: function () { setMiniMonth(new Date(miniMonth.getFullYear(), miniMonth.getMonth() + 1, 1)); } }, "›")),
          h("div", { className: "esh-mini-g" }, cells));
      }

      var repeatSeg = h("div", { className: "esh-seg2" },
        ["single", "multiple", "weekly"].map(function (r) {
          return h("button", { key: r, type: "button", className: f.repeat === r ? "on" : "", onClick: function () { patch("repeat", r); } }, ({ single: "单日", multiple: "多日", weekly: "每周" })[r]);
        }));

      var repeatBody = null;
      if (f.repeat === "single") {
        repeatBody = h("input", { type: "date", value: f.date || "", onChange: function (e) { patch("date", e.target.value); } });
      } else if (f.repeat === "multiple") {
        repeatBody = h("div", null, miniGrid(), h("div", { style: { marginTop: "6px", fontSize: "11.5px", opacity: ".65" } }, "已选 " + (f.dates || []).length + " 天"));
      } else {
        repeatBody = h("div", null,
          h("div", { className: "esh-days" },
            WEEK_NAMES.map(function (w, idx) {
              var on = (f.weekdays || []).indexOf(idx + 1) >= 0;
              return h("button", { key: "wd" + idx, type: "button", className: "esh-daychip" + (on ? " on" : ""), onClick: function () {
                var list = (f.weekdays || []).slice(), k = idx + 1, i2 = list.indexOf(k);
                if (i2 >= 0) list.splice(i2, 1); else list.push(k);
                list.sort();
                patch("weekdays", list);
              } }, w);
            })),
          h("div", { className: "esh-times", style: { marginTop: "8px" } },
            h("span", { style: { fontSize: "12px", opacity: ".7" } }, "从"),
            h("input", { type: "date", style: { width: "150px" }, value: f.from || "", onChange: function (e) { patch("from", e.target.value); } }),
            h("span", { style: { fontSize: "12px", opacity: ".7" } }, "到"),
            h("input", { type: "date", style: { width: "150px" }, value: f.until || "", onChange: function (e) { patch("until", e.target.value); } })));
      }

      var whenTime = f.timeStart ? (f.timeEnd ? f.timeStart + "–" + f.timeEnd : f.timeStart) : "（全天）";
      var preview = "";
      if (f.repeat === "single") preview = "将在 " + (f.date || "（未选日期）") + " " + whenTime + " 显示";
      else if (f.repeat === "multiple") preview = "将在选中的 " + (f.dates || []).length + " 天 " + whenTime + " 显示";
      else preview = "每周 " + ((f.weekdays || []).map(function (k) { return WEEK_NAMES[k - 1]; }).join("、") || "（未选周几）") + " " + whenTime + "，从 " + (f.from || "不限") + (f.until ? " 到 " + f.until : "");

      return h("div", { className: "esh-mask", onClick: function (e) { if (e.target === e.currentTarget) props.onCancel(); } },
        h("div", { className: "esh-modal", "data-dark": String(dark) },
          h("div", { className: "esh-mtitle" }, f.mode === "add" ? "新增事项" : "编辑事项"),
          h("div", { className: "esh-mhint" }, f.mode === "add" ? "选好日期或每周规律，填好事件就能加进日历" : "修改内容后点保存"),
          isClass ? h("div", { className: "esh-fblock" }, h("div", { className: "esh-flabel" }, "时间"), h("div", { style: { fontSize: "12.5px", opacity: ".8" } }, WEEK_NAMES[f.weekday - 1] + " 第" + f.periodStart + "-" + f.periodEnd + "节 · " + (f.weeks || "")))
          : h("div", { className: "esh-fblock" }, h("div", { className: "esh-flabel" }, "重复方式"), repeatSeg, h("div", { style: { marginTop: "8px" } }, repeatBody)),
          isClass ? null : typeSeg,
          isClass ? null : importBlock,
          isClass ? null : h("div", { className: "esh-fblock" }, h("div", { className: "esh-flabel" }, "时间"),
            h("div", { className: "esh-times" },
              h("input", { type: "time", value: f.timeStart || "", onChange: function (e) { patch("timeStart", e.target.value); } }),
              h("span", { className: "sep" }, "–"),
              h("input", { type: "time", value: f.timeEnd || "", onChange: function (e) { patch("timeEnd", e.target.value); } }),
              h("span", { style: { fontSize: "11.5px", opacity: ".55" } }, "不填时间 = 全天事项"))),
          h("div", { className: "esh-fblock" }, h("div", { className: "esh-flabel" }, "事件"),
            h("input", { type: "text", value: f.title || "", placeholder: "如：交作业 / 社团开会 / 晚自习", onChange: function (e) { patch("title", e.target.value); } })),
          h("div", { className: "esh-fblock" }, h("div", { className: "esh-flabel" }, "标注"),
            h("textarea", { value: f.note || "", placeholder: "地点、备注等（可留空）", onChange: function (e) { patch("note", e.target.value); } })),
          h("div", { className: "esh-fblock" }, h("div", { className: "esh-flabel" }, "事件重要性"),
            h("div", { className: "esh-impchips" },
              [["high", "高"], ["medium", "中"], ["low", "低"]].map(function (x) {
                return h("button", { key: x[0], type: "button", className: "esh-impchip" + (f.importance === x[0] ? " on" : ""), "data-i": x[0], onClick: function () { patch("importance", x[0]); } }, x[1]);
              }))),
          isClass ? null : h("div", { className: "esh-preview", style: { marginBottom: "4px" } }, preview),
          h("div", { className: "esh-mactions" },
            f.mode === "edit" ? h("button", { type: "button", className: "esh-btn esh-btn-danger", style: { marginRight: "auto" }, onClick: function () { if (props.onDelete) props.onDelete(f.id); } }, "删除此事项") : null,
            h("button", { type: "button", className: "esh-btn", onClick: props.onCancel }, "取消"),
            h("button", { type: "button", className: "esh-btn esh-btn-primary", onClick: props.onSubmit }, "保存"))));
    }

    function SchedulePage() {
      var st = useState(loadEvents); var events = st[0]; var setEvents = st[1];
      var vt = useState("month"); var view = vt[0]; var setView = vt[1];
      var ct = useState(new Date()); var cursor = ct[0]; var setCursor = ct[1];
      var sdt = useState(ymd(new Date())); var selected = sdt[0]; var setSelected = sdt[1];
      var ft = useState(null); var form = ft[0]; var setForm = ft[1];
      var tt = useState(""); var toast = tt[0]; var setToast = tt[1];
      var dpt = useState(null); var delPrompt = dpt[0]; var setDelPrompt = dpt[1];
      var nt = useState(function () { return loadJson(NOTES_KEY, {}) || {}; }); var notes = nt[0]; var setNotes = nt[1];
      var bk = useState(function () { return loadJson(BACKUP_KEY, []) || []; }); var backups = bk[0]; var setBackups = bk[1];
      var np = useState(null); var notePrompt = np[0]; var setNotePrompt = np[1];
      var bp = useState(false); var showBackups = bp[0]; var setShowBackups = bp[1];

      useEffect(function () { saveEvents(events); }, [events]);
      useEffect(function () { saveJson(NOTES_KEY, notes); }, [notes]);
      useEffect(function () { saveJson(BACKUP_KEY, backups); }, [backups]);
      useEffect(function () { if (!toast) return; var t = setTimeout(function () { setToast(""); }, 1900); return function () { clearTimeout(t); }; }, [toast]);

      var today = ymd(new Date());
      var counts = useMemo(function () {
        var c = { training: 0, "class": 0, custom: 0, recurring: 0, work: 0, done: 0, total: 0 };
        events.forEach(function (e) {
          if (e.type === "work") c.work++;
          else if (c[e.kind] !== undefined) c[e.kind]++;
          if (e.kind === "custom" || e.kind === "recurring") { c.total++; var dm = e.doneMap || {}; for (var k in dm) if (dm[k]) { c.done++; break; } }
        });
        return c;
      }, [events]);

      function openAdd() {
        setForm({ mode: "add", id: null, kind: "custom", etype: "custom", repeat: "single", date: selected || today, dates: [], weekdays: [], from: today, until: "", timeStart: "09:00", timeEnd: "11:00", title: "", note: "", importance: "medium" });
      }
      function openEdit(ev) {
        var isRec = ev.kind === "recurring";
        setForm({
          mode: "edit", id: ev.id, kind: ev.kind, etype: ev.type === "work" ? "work" : "custom",
          repeat: isRec ? "weekly" : (ev.dates && ev.dates.length > 1 ? "multiple" : "single"),
          date: ev.date || (ev.dates && ev.dates[0]) || today,
          dates: ev.dates ? ev.dates.slice() : [],
          weekdays: ev.weekdays ? ev.weekdays.slice() : [],
          from: ev.from || today, until: ev.until || "",
          timeStart: ev.start || "", timeEnd: ev.end || "",
          title: ev.title || "", note: ev.note || "", importance: ev.importance || "medium",
          weekday: ev.weekday, periodStart: ev.periodStart, periodEnd: ev.periodEnd, weeks: ev.weeks
        });
      }
      function closeForm() { setForm(null); }
      function submit() {
        if (!form) return;
        var title = String(form.title || "").trim();
        if (!title) { setToast("请填写「事件」内容"); return; }
        var start = String(form.timeStart || "").trim(), end = String(form.timeEnd || "").trim();
        if (!start) end = "";
        var allDay = !start;
        var timeText = allDay ? "全天" : (end ? start + "–" + end : start);
        if (form.mode === "edit") {
          setEvents(function (l) { return l.map(function (e) { if (e.id !== form.id) return e; var c = {}; for (var k in e) c[k] = e[k]; c.title = title; c.note = String(form.note || "").trim(); c.importance = form.importance || "medium"; if (form.etype === "work") c.type = "work"; else delete c.type; if (e.kind !== "class") { c.start = start; c.end = end; c.allDay = allDay; c.timeText = timeText; if (e.kind === "recurring") { c.weekdays = form.weekdays; c.from = form.from; c.until = form.until; } else { if (form.repeat === "multiple" && (form.dates || []).length) { c.dates = form.dates.slice(); delete c.date; } else { c.date = form.date; delete c.dates; } } } return c; }); });
          setForm(null); setToast("已保存"); return;
        }
        var newEvents = [];
        var baseSeq = nextSeq(events);
        if (form.repeat === "single") {
          newEvents.push({ id: "u" + Date.now(), kind: "custom", seq: baseSeq, date: form.date, start: start, end: end, allDay: allDay, timeText: timeText, title: title, note: String(form.note || "").trim(), importance: form.importance || "medium", doneMap: {} });
        } else if (form.repeat === "multiple") {
          var ds = (form.dates || []).slice();
          if (ds.length === 0) { setToast("请先在日历里选日期"); return; }
          newEvents.push({ id: "u" + Date.now(), kind: "custom", seq: baseSeq, dates: ds, start: start, end: end, allDay: allDay, timeText: timeText, title: title, note: String(form.note || "").trim(), importance: form.importance || "medium", doneMap: {} });
        } else {
          if ((form.weekdays || []).length === 0) { setToast("请先选周几"); return; }
          newEvents.push({ id: "u" + Date.now(), kind: "recurring", seq: baseSeq, weekdays: form.weekdays.slice(), from: form.from || "", until: form.until || "", start: start, end: end, allDay: allDay, timeText: timeText, title: title, note: String(form.note || "").trim(), importance: form.importance || "medium", doneMap: {} });
        }
        if (form.etype === "work") { for (var zi = 0; zi < newEvents.length; zi++) newEvents[zi].type = "work"; }
        setEvents(function (l) { return l.concat(newEvents); });
        setForm(null); setToast("已添加");
      }
      function importWork(recs, fileName) {
        if (!recs || !recs.length) { setToast("没有可导入的事项"); return; }
        var baseSeq = nextSeq(events), out = [], n = 0;
        for (var i = 0; i < recs.length; i++) {
          var r = recs[i] || {};
          var title = String(r.title || "").trim();
          if (!title) continue;
          var start = String(r.start || "").trim(), end = String(r.end || "").trim();
          if (!start) end = "";
          var allDay = !start;
          var timeText = allDay ? "全天" : (end ? start + "–" + end : start);
          var ev = { id: "w" + Date.now() + "_" + n, type: "work", seq: baseSeq + n, start: start, end: end, allDay: allDay, timeText: timeText, title: title, note: String(r.note || "").trim(), importance: r.importance || "medium", doneMap: {} };
          if (r.weekly) {
            var wds = (r.weekdays || []).slice();
            if (!wds.length) continue;
            ev.kind = "recurring"; ev.weekdays = wds; ev.from = r.from || ""; ev.until = r.until || "";
            if (r.skip && r.skip.length) ev.skip = r.skip.slice();
          } else if (r.dates && r.dates.length > 1) {
            ev.kind = "custom"; ev.dates = r.dates.slice();
          } else {
            var one = r.date || (r.dates && r.dates[0]) || "";
            if (!one) continue;
            ev.kind = "custom"; ev.date = one;
          }
          out.push(ev); n++;
        }
        if (!out.length) { setToast("没有可导入的事项，请检查文件里的日期格式"); return; }
        setEvents(function (l) { return l.concat(out); });
        setForm(null);
        setToast("已从「" + (fileName || "文件") + "」导入 " + out.length + " 条工作安排");
      }
      function deleteById(id) {
        var target = null;
        for (var di = 0; di < events.length; di++) { if (events[di].id === id) { target = events[di]; break; } }
        setForm(null);
        if (!target) return;
        askDelete(target, selected);
      }
      function askDelete(ev, ds) {
        var isRec = ev.kind === "recurring";
        var multi = !!(ev.dates && ev.dates.length > 1);
        if (!isRec && !multi) { removeEvent(ev); return; }
        setDelPrompt({ ev: ev, ds: ds || (ev.dates && ev.dates[0]) || null });
      }
      function doDelete(scope) {
        var pr = delPrompt;
        setDelPrompt(null);
        if (!pr) return;
        var ev = pr.ev, ds = pr.ds;
        if (scope === "all") {
          setEvents(function (l) { return l.filter(function (x) { return x.id !== ev.id; }); });
          setToast("已删除"); return;
        }
        if (ev.kind === "recurring") {
          setEvents(function (l) { return l.map(function (x) { if (x.id !== ev.id) return x; var c = {}; for (var k in x) c[k] = x[k]; var sk = (x.skip || []).slice(); if (ds && sk.indexOf(ds) < 0) sk.push(ds); c.skip = sk; return c; }); });
          setToast("已跳过 " + ds); return;
        }
        if (ev.dates && ev.dates.length > 1) {
          setEvents(function (l) { return l.map(function (x) { if (x.id !== ev.id) return x; var c = {}; for (var k in x) c[k] = x[k]; var left = (x.dates || []).filter(function (v) { return v !== ds; }); if (left.length === 1) { c.date = left[0]; delete c.dates; } else { c.dates = left; } return c; }); });
          setToast("已删除 " + ds); return;
        }
        setEvents(function (l) { return l.filter(function (x) { return x.id !== ev.id; }); });
        setToast("已删除");
      }
      function removeEvent(ev) {
        if (typeof window !== "undefined" && window.confirm && !window.confirm("确定删除「" + ev.title + "」吗？")) return;
        setEvents(function (l) { return l.filter(function (x) { return x.id !== ev.id; }); });
        setToast("已删除");
      }
      function toggle(id, ds) { setEvents(function (l) { return toggleDone(l, id, ds); }); }
      function resetAll() {
        if (typeof window !== "undefined" && window.confirm && !window.confirm("清空全部事项？建议先点右上角「还原点」建一个快照。")) return;
        setEvents(cloneBuiltin()); setForm(null); setToast("已清空全部事项");
      }
      function makeBackup() {
        var b = { id: "bk" + Date.now(), at: new Date().toISOString(), count: events.length, events: JSON.parse(JSON.stringify(events)) };
        setBackups(function (l) { return [b].concat(l).slice(0, 12); });
        setToast("已创建还原点");
      }
      function restoreBackup(b) {
        if (typeof window !== "undefined" && window.confirm && !window.confirm("还原到 " + stamp(b.at) + " 的还原点？当前数据会被替换。")) return;
        setEvents(JSON.parse(JSON.stringify(b.events)));
        setShowBackups(false);
        setToast("已还原到 " + stamp(b.at));
      }
      function deleteBackup(id) { setBackups(function (l) { return l.filter(function (x) { return x.id !== id; }); }); }
      function openNote(dateStr) { setNotePrompt({ date: dateStr, text: (notes && notes[dateStr]) || "" }); }
      function saveNote() {
        if (!notePrompt) return;
        var t = String(notePrompt.text || "").trim(); var dstr = notePrompt.date;
        setNotes(function (m) { var c = {}; for (var k in m) c[k] = m[k]; if (t) c[dstr] = t; else delete c[dstr]; return c; });
        setNotePrompt(null); setToast(t ? "小贴纸已保存" : "已清除");
      }
      function shiftMonth(delta) { setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1)); }
      function shiftWeek(delta) { setCursor(addDays(cursor, delta * 7)); }
      function goToday() { var n = new Date(); setCursor(n); setSelected(ymd(n)); }
      function pickDay(ds) { setView("daily"); setSelected(ds); setCursor(parseYmd(ds)); }
      function shiftDay(delta) { setSelected(ymd(addDays(parseYmd(selected), delta))); }

      var monthLabel = cursor.getFullYear() + "年" + (cursor.getMonth() + 1) + "月";
      var ws = startOfWeek(cursor), we = addDays(ws, 6);
      var weekYear = ws.getFullYear() === we.getFullYear() ? (ws.getFullYear() + "年") : (ws.getFullYear() + " – " + we.getFullYear() + "年");
      var weekLabel = weekYear + " · " + (ws.getMonth() + 1) + "月" + ws.getDate() + "日 – " + (we.getMonth() + 1) + "月" + we.getDate() + "日";

      var pillDefs = [["课表", counts["class"], "rgba(59,125,221,.9)"], ["培训", counts.training, "rgba(47,158,111,.9)"], ["规律", counts.recurring, "rgba(160,110,220,.9)"], ["工作", counts.work, "rgba(20,150,150,.9)"], ["自定义", counts.custom, "rgba(233,150,20,.95)"]];
      var visiblePills = pillDefs.filter(function (p) { return p[1] > 0; });
      var pills = h("div", { className: "esh-pills" },
        visiblePills.map(function (p) { return h("span", { key: p[0], className: "esh-pill" }, h("i", { style: { background: p[2] } }), p[0] + " " + p[1]); }));

      var header = h("div", { className: "esh-top" },
        h("div", { className: "esh-title" }, "事件安排"),
        view === "month" && visiblePills.length ? pills : null,
        h("span", { className: "grow" }),
        h("button", { type: "button", className: "esh-btn", onClick: function () { setShowBackups(true); } }, "还原点"),
        h("button", { type: "button", className: "esh-btn", onClick: resetAll }, "清空全部"),
        h("button", { type: "button", className: "esh-btn esh-btn-primary", onClick: openAdd }, "＋ 新增事项"));

      var navLabel = view === "month" ? monthLabel : (view === "week" ? weekLabel : "");
      var toolbar = h("div", { className: "esh-toolbar" },
        h("div", { className: "esh-seg" },
          [["month", "月历"], ["week", "时间线"], ["daily", "每日"]].map(function (t) {
            return h("button", { key: t[0], type: "button", className: view === t[0] ? "on" : "", onClick: function () { setView(t[0]); } }, t[1]);
          })),
        h("span", { style: { flex: 1 } }),
        view === "daily" ? null : h("div", { className: "esh-nav" },
          h("button", { type: "button", className: "esh-icobtn", onClick: function () { if (view === "month") shiftMonth(-1); else shiftWeek(-1); } }, "‹"),
          h("span", { className: "esh-navlabel" }, navLabel),
          h("button", { type: "button", className: "esh-icobtn", onClick: function () { if (view === "month") shiftMonth(1); else shiftWeek(1); } }, "›")),
        h("button", { type: "button", className: "esh-today", onClick: goToday }, "今天"));

      var content;
      if (view === "month") {
        var first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
        var start = startOfWeek(first);
        var last = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
        var weeksN = Math.round((startOfWeek(last) - start) / (7 * 86400000)) + 1;
        var cells = [];
        for (var i = 0; i < 7; i++) cells.push(h("div", { key: "mh" + i, className: "esh-mhead" }, WEEK_NAMES[i]));
        for (var j = 0; j < weeksN * 7; j++) cells.push(h(MonthCell, { key: "mc" + j, date: addDays(start, j), cursor: cursor, selected: selected, today: today, events: events, notes: notes, onSelect: setSelected, onPickDay: pickDay }));
        content = h("div", null, h("div", { className: "esh-month" }, cells), h(DayDetail, { dateStr: selected, events: events, onEdit: openEdit, onToggle: toggle, onAskDelete: askDelete, notes: notes }));
      } else if (view === "week") {
        content = h(WeekTimeline, { cursor: cursor, events: events, today: today, onEdit: openEdit, onPickDay: pickDay });
      } else {
        content = h(DailyView, { selected: selected, events: events, today: today, onEdit: openEdit, onAskDelete: askDelete, onToggle: toggle, onShift: shiftDay, onToday: goToday, notes: notes, onEditNote: openNote });
      }

      var emptyHint = events.length === 0
        ? h("div", { className: "esh-hintbar" },
            h("b", null, "还没有任何事项。"),
            h("span", null, "点右上角「＋ 新增事项」手动添加；也可以在里面选「工作安排」，从 .ics / .csv / .json 日程表文件一次性导入。"))
        : null;
      return h("div", { className: "esh-root" },
        header, toolbar,
        h("div", { className: "esh-scroll" }, emptyHint, h(ErrorBox, null, content)),
        form ? h(EventForm, { form: form, onChange: setForm, onCancel: closeForm, onSubmit: submit, onDelete: deleteById, onImport: importWork }) : null,
        delPrompt ? h(DelPrompt, { ev: delPrompt.ev, ds: delPrompt.ds, onPick: doDelete, onCancel: function () { setDelPrompt(null); } }) : null,
        showBackups ? h(BackupsPanel, { backups: backups, onCreate: makeBackup, onRestore: restoreBackup, onDelete: deleteBackup, onClose: function () { setShowBackups(false); } }) : null,
        notePrompt ? h(NoteEditor, { note: notePrompt, onChange: setNotePrompt, onSave: saveNote, onCancel: function () { setNotePrompt(null); } }) : null,
        toast ? h("div", { className: "esh-toast" }, toast) : null);
    }

    function PageShell() { return h(ErrorBox, null, h(SchedulePage)); }

    function apply(ctx) {
      try {
        installStyles();
        var ctxInject = ctx.inject;
        if (typeof ctxInject !== "function") return;
        ctxInject.call(ctx, ["layout"], function (pageCtx) {
          try {
            var pageSlots = pageCtx && pageCtx.slots;
            if (!pageSlots) return undefined;
            var stopMain = pageSlots.inject("main", function () { return pageSlots.register({ name: "main", key: PANEL_ID }, PageShell); });
            var stopSidebar = pageSlots.inject("sidebar.panellist", function () { return pageSlots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 5, label: "事件安排" }, ScheduleIcon); });
            return function () { stopSidebar(); stopMain(); };
          } catch (e) { console.error("[dsh-event-schedule] sidebar registration failed:", e); return undefined; }
        });
      } catch (e) { console.error("[dsh-event-schedule] mount failed:", e); }
    }

    exports.name = NAME;
    exports.inject = ["slots"];
    exports.apply = apply;
    return module.exports;

  }
});

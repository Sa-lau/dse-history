// chapter_quiz.js — per-chapter random test + DSE links for DSE History vol pages
// Loaded by each vol/index.html. Reads chapter_questions.json from the same folder.
(function () {
  "use strict";

  function esc(s) {
    if (s == null) return "";
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function findChapter(d, anchor) {
    for (var i = 0; i < d.chapters.length; i++) {
      if (d.chapters[i].anchor === anchor) return d.chapters[i];
    }
    return null;
  }

  function pick5(pool) {
    var a = pool.slice(), o = [];
    while (a.length && o.length < 5) {
      o.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]);
    }
    return o;
  }

  function chapRandom(anchor) {
    var box = document.getElementById("cq_" + anchor);
    if (!box) return;
    box.innerHTML = '<div class="cqLoading">⏳ 載入中…</div>';
    fetch("chapter_questions.json")
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var ch = findChapter(d, anchor);
        if (!ch) { box.innerHTML = "無資料"; return; }
        var pool = ch.quiz.slice();
        if (pool.length < 5 && d.quiz_all && d.quiz_all.length) {
          pool = pool.concat(d.quiz_all);
        }
        // dedupe by question text
        var seen = {}, uniq = [];
        pool.forEach(function (q) {
          var k = q.q || "";
          if (!seen[k]) { seen[k] = 1; uniq.push(q); }
        });
        pool = uniq;
        var picks = pick5(pool);
        if (picks.length === 0) {
          box.innerHTML = '<div class="cqEmpty">本章暫無題目（可用頁底「全卷隨機題」）</div>';
          return;
        }
        var h = '<div class="cqHead">🎲 本章隨機題（' + picks.length + '題）</div>';
        picks.forEach(function (q, idx) {
          h += '<div class="cqCard">';
          h += '<div class="cqQ"><b>Q' + (idx + 1) + '</b> [' + esc(q.type || "");
          if (q.topic) h += " · " + esc(q.topic);
          h += "] " + esc(q.q) + "</div>";
          if (q.parts && q.parts.length) {
            h += '<ul class="cqParts">';
            q.parts.forEach(function (p) { h += "<li>" + esc(p) + "</li>"; });
            h += "</ul>";
          }
          h += '<button class="cqShow" onclick="cqToggle(this)">顯示答案</button>';
          h += '<div class="cqA" style="display:none">' + esc(q.a || "（暫無答案）") + "</div>";
          h += "</div>";
        });
        box.innerHTML = h;
        box.scrollIntoView({ behavior: "smooth", block: "center" });
      })
      .catch(function () {
        box.innerHTML = '<div class="cqErr">載入失敗，請重新整理頁面</div>';
      });
  }

  function chapDSE(anchor) {
    var box = document.getElementById("cq_" + anchor);
    if (!box) return;
    box.innerHTML = '<div class="cqLoading">⏳ 載入中…</div>';
    fetch("chapter_questions.json")
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var ch = findChapter(d, anchor);
        if (!ch) { box.innerHTML = "無資料"; return; }
        if (!ch.dse || !ch.dse.length) {
          box.innerHTML = '<div class="cqEmpty">本章暫無相關 DSE 歷年題目</div>';
          return;
        }
        var h = '<div class="cqHead">📋 本章相關 DSE 歷年題目（' + ch.dse.length + "份）</div>";
        h += '<ul class="cqDse">';
        ch.dse.forEach(function (x) {
          h += '<li><a href="' + esc(x.link) + '" target="_blank" rel="noopener">' + esc(x.label) + " ↗</a></li>";
        });
        h += "</ul>";
        box.innerHTML = h;
        box.scrollIntoView({ behavior: "smooth", block: "center" });
      })
      .catch(function () {
        box.innerHTML = '<div class="cqErr">載入失敗，請重新整理頁面</div>';
      });
  }

  // toggle answer visibility (global, called from inline onclick)
  window.cqToggle = function (btn) {
    var ans = btn.nextElementSibling;
    if (!ans) return;
    var hidden = ans.style.display === "none";
    ans.style.display = hidden ? "block" : "none";
    btn.textContent = hidden ? "隱藏答案" : "顯示答案";
  };

  window.chapRandom = chapRandom;
  window.chapDSE = chapDSE;
})();

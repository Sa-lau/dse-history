// DSE History Homepage App.js
// Handles: global search, past paper browser, 2027 quiz, image zoom

function esc(s) {
  return (s || '').replace(/[&<>]/g, function(c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c];
  });
}

function bindZoom() {
  var ov = document.getElementById('lightbox');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'lightbox';
    ov.className = 'lightbox';
    document.body.appendChild(ov);
    ov.addEventListener('click', function(e) {
      if (e.target === ov) ov.style.display = 'none';
    });
  }
  document.querySelectorAll('.zoomable:not([data-zb])').forEach(function(img) {
    img.setAttribute('data-zb', '1');
    img.addEventListener('click', function() {
      var b = document.createElement('img');
      b.src = img.src;
      ov.innerHTML = '';
      ov.appendChild(b);
      ov.style.display = 'flex';
    });
  });
}

// ===== GLOBAL SEARCH (cross-volume) =====
(function() {
  var box = document.getElementById('gSearch');
  var res = document.getElementById('gResults');
  if (!box) return;

  var data = null;
  var loadStatus = 'loading';

  res.innerHTML = '<p class="sr-empty" style="color:#888">Loading index...</p>';

  fetch('search_index.json')
    .then(function(r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function(d) {
      data = (d && d.pages) ? d.pages : d;
      loadStatus = 'ready';
      res.innerHTML = '<p class="sr-empty" style="color:#5aa86a">OK — ' + data.length + ' pages indexed. Type to search.</p>';
    })
    .catch(function(e) {
      loadStatus = 'error';
      res.innerHTML = '<p class="sr-empty" style="color:#e94560">Index load failed: ' + e.message + '</p>';
      console.error('search_index.json error', e);
    });

  function doSearch() {
    var q = box.value.trim().toLowerCase();
    if (!q) {
      if (loadStatus === 'ready') res.innerHTML = '<p class="sr-empty" style="color:#5aa86a">OK — ' + data.length + ' pages indexed. Type to search.</p>';
      else if (loadStatus === 'loading') res.innerHTML = '<p class="sr-empty">Loading index...</p>';
      else res.innerHTML = '<p class="sr-empty" style="color:#e94560">Index failed. Refresh page.</p>';
      return;
    }
    if (!data) { res.innerHTML = '<p class="sr-empty">Loading index...</p>'; return; }

    var out = [];
    for (var i = 0; i < data.length; i++) {
      var t = (data[i].text || '').toLowerCase();
      if (t.indexOf(q) >= 0) {
        out.push(data[i]);
        if (out.length > 60) break;
      }
    }
    if (!out.length) {
      res.innerHTML = '<p class="sr-empty">No results for "' + esc(q) + '". Try other keywords.</p>';
      return;
    }
    res.innerHTML = '<p class="sr-count">' + out.length + ' results (7 volumes)</p>' +
      out.map(function(o) {
        var txt = o.text || '';
        var lowerTxt = txt.toLowerCase();
        var idx = lowerTxt.indexOf(q);
        var snip = txt.substr(Math.max(0, idx - 25), 90);
        var safeQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        var re = new RegExp('(' + safeQ + ')', 'gi');
        var href = o.vol + '/' + (o.target === 'index.html' ? 'index.html' : o.target) + '#' + o.page_id;
        return '<a class="sr-item" href="' + href + '"><b>' + esc(o.vol_title) + '</b> · ' + esc(snip).replace(re, '<mark>$1</mark>') + '</a>';
      }).join('');
  }

  box.addEventListener('input', doSearch);
})();

// ===== DSE PAST PAPER BROWSER =====
(function() {
  var manifest = null;
  var paper = 'Paper 1';

  function init() {
    var p1 = document.getElementById('ppP1');
    var p2 = document.getElementById('ppP2');
    if (!p1 || !p2) return;

    p1.addEventListener('click', function() {
      paper = 'Paper 1';
      p1.classList.add('active');
      p2.classList.remove('active');
      render();
    });
    p2.addEventListener('click', function() {
      paper = 'Paper 2';
      p2.classList.add('active');
      p1.classList.remove('active');
      render();
    });

    // deep-link support: ?year=YYYY&paper=P1/P2  (from vol chapter DSE links)
    var yrSel = document.getElementById('ppYear');
    var params = new URLSearchParams(location.search);
    var dlYear = params.get('year');
    var dlPaper = params.get('paper');
    if (dlYear && yrSel) {
      var optExists = Array.prototype.some.call(yrSel.options, function (o) { return o.value === dlYear; });
      if (optExists) {
        yrSel.value = dlYear;
        if (dlPaper === 'P2') { paper = 'Paper 2'; p2.classList.add('active'); p1.classList.remove('active'); }
        else { paper = 'Paper 1'; p1.classList.add('active'); p2.classList.remove('active'); }
        render();
        var sec = document.getElementById('pastpapers') || document.getElementById('ppList');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    if (yrSel) yrSel.addEventListener('change', render);

    render();
  }

  function render() {
    if (!manifest) return;

    var yr = document.getElementById('ppYear').value;
    var yd = (manifest.data && manifest.data[yr]) || {};
    var box = document.getElementById('ppList');

    if (!yd.has_split && !yd.combined) {
      box.innerHTML = '<p class="sr-empty">' + yr + ': No papers available.</p>';
      return;
    }

    var seg = document.getElementById('ppSeg');
    if (seg) {
      seg.style.display = yd.has_split ? '' : 'none';
    }

    var ms = yd.MS || [];
    var pages;

    if (yd.has_split) {
      var pd = paper === 'Paper 1' ? (yd.P1 || { pages: [] }) : (yd.P2 || { pages: [] });
      pages = pd.pages;
    } else {
      pages = (yd.combined || { pages: [] }).pages;
    }

    if (!pages || !pages.length) {
      box.innerHTML = '<p class="sr-empty">' + yr + ' ' + paper + ': No pages.</p>';
      return;
    }

    box.innerHTML = pages.map(function(p, i) {
      var fig = '<img src="' + p.img + '" class="zoomable pp-img" loading="lazy" alt="Page ' + (i + 1) + '">';
      var txt = p.text ? ('<div class="pp-text">' + esc(p.text) + '</div>') : '';

      var ansHtml;
      if (ms.length > 0) {
        ansHtml = '<button class="qbtn pp-ans">Show Answers (MS)</button><div class="pp-ms" style="display:none">' +
          ms.map(function(m) { return '<img src="' + m + '" class="zoomable pp-img" loading="lazy" alt="MS">'; }).join('') +
          '</div>';
      } else {
        ansHtml = '<p class="sr-empty" style="font-size:11px;color:#999;margin-top:6px">No MS available for this year.</p>';
      }

      return '<div class="pp-card"><div class="pp-no">Page ' + (i + 1) + '</div>' + fig + txt + ansHtml + '</div>';
    }).join('');

    // Bind zoom on new images
    bindZoom();

    // Bind answer toggle buttons
    var btns = box.querySelectorAll('.pp-ans');
    Array.prototype.forEach.call(btns, function(b) {
      b.addEventListener('click', function() {
        var m = b.nextElementSibling;
        var s = m.style.display !== 'none';
        m.style.display = s ? 'none' : 'block';
        b.textContent = s ? 'Show Answers (MS)' : 'Hide Answers';
      });
    });
  }

  fetch('pastpapers_manifest.json')
    .then(function(r) { return r.json(); })
    .then(function(m) {
      manifest = m;
      init();
    })
    .catch(function() {
      var box = document.getElementById('ppList');
      if (box) box.innerHTML = '<p class="sr-empty">Failed to load paper manifest.</p>';
    });
})();

// ===== 2027 PREDICTION QUIZ =====
(function() {
  var btn = document.getElementById('predQuiz');
  if (!btn) return;

  btn.addEventListener('click', function() {
    var box = document.getElementById('predQuizBox');
    box.innerHTML = '<p class="sr-empty" style="color:#1565c0">Loading 2027 predictions...</p>';

    fetch('predicted_2027.json')
      .then(function(r) { return r.json(); })
      .then(function(d) {
        var arr = (d.questions || []).slice();
        var out = [];
        while (arr.length && out.length < 5) {
          out.push(arr.splice(Math.floor(Math.random() * arr.length), 1)[0]);
        }

        if (out.length === 0) {
          box.innerHTML = '<p class="sr-empty">No predictions available.</p>';
          return;
        }

        box.innerHTML = out.map(function(q) {
          var subs = (q.parts || []).map(function(p) { return '<li>' + esc(p) + '</li>'; }).join('');
          var answerText = q.a || '(Suggested: draft your own answer using Vol notes)';
          return '<div class="qcard">' +
            '<div class="qhead">' + esc(q.vol || '') + ' [' + esc(q.topic || '') + ']</div>' +
            '<div class="qbody">' + esc(q.q) + '</div>' +
            (subs ? '<ul class="qparts">' + subs + '</ul>' : '') +
            '<button class="qbtn">Show Answer</button>' +
            '<div class="qans" style="display:none">' + esc(answerText) + '</div></div>';
        }).join('');

        // Bind answer buttons
        var cards = box.querySelectorAll('.qcard');
        Array.prototype.forEach.call(cards, function(c) {
          var b = c.querySelector('.qbtn');
          var a = c.querySelector('.qans');
          if (b && a) {
            b.addEventListener('click', function() {
              var s = a.style.display !== 'none';
              a.style.display = s ? 'none' : 'block';
              b.textContent = s ? 'Show Answer' : 'Hide Answer';
            });
          }
        });
      })
      .catch(function(e) {
        box.innerHTML = '<p class="sr-empty" style="color:#e94560">Load error: ' + e.message + '</p>';
      });
  });
})();

// Initialize zoom on page load
document.addEventListener('DOMContentLoaded', function() {
  bindZoom();
});

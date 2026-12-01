(function () {
  var page = document.body.getAttribute("data-alumni-page");
  if (page !== "list" && page !== "detail" && page !== "company") return;

  var base = document.body.getAttribute("data-alumni-base") || "";
  var LOGOS = [
    { test: /만트럭|\bMAN\b/i, file: "man.png", dark: true },
    { test: /한화/, file: "hanwha-aerospace.png", chip: true },
    { test: /코오롱/, file: "kolon.png" },
    { test: /벤츠|메르세데스|stern|mercedes/i, file: "mercedes.png", chip: true },
    { test: /bmw|바바리안/i, file: "bmw.png", chip: true },
    { test: /기아|오토큐/, file: "kia.png", chip: true },
    { test: /현대/, file: "hyundai.png" }
  ];
  var COMPANY_PAGES = [
    { id: "SDC", test: /삼성디스플레이/ },
    { id: "SED", test: /삼성전자\s*DS|삼성전자DS|삼성DS/i },
    { id: "KHNP", test: /한국수력원자력|한수원|\bKHNP\b/i },
    { id: "KPS", test: /한전\s*KPS|\bKPS\b/i },
    { id: "KORAIL", test: /한국철도|코레일|KORAIL/i },
    { id: "TS", test: /한국교통안전|교통안전공단/ },
    { id: "KAI", test: /한국항공우주|\bKAI\b|^카이$/i }
  ];
  var PRESET = {
    "man.png": { dark: true },
    "kia.png": { chip: true },
    "hanwha-aerospace.png": { chip: true },
    "mercedes.png": { chip: true },
    "bmw.png": { chip: true }
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function pick(row, names) {
    for (var i = 0; i < names.length; i++) {
      if (Object.prototype.hasOwnProperty.call(row, names[i]) && row[names[i]] != null && row[names[i]] !== "") {
        return row[names[i]];
      }
    }
    return "";
  }

  function column(row, names, pattern) {
    var exact = pick(row, names);
    if (exact !== "") return exact;
    if (!pattern) return "";
    var keys = Object.keys(row);
    for (var i = 0; i < keys.length; i++) {
      if (pattern.test(keys[i])) return row[keys[i]];
    }
    return "";
  }

  function joinBlocks(blocks) {
    return blocks.filter(function (block) { return text(block.body); }).map(function (block) {
      return block.title ? block.title + "\n" + text(block.body) : text(block.body);
    }).join("\n\n");
  }

  function firstFile(value) {
    var parts = text(value).split(/[\n,]/);
    for (var i = 0; i < parts.length; i++) {
      var item = parts[i].trim();
      if (!item) continue;
      if (/^https?:\/\//i.test(item)) return item;
      if (/\.(jpe?g|png|webp|gif)$/i.test(item)) return item.split("?")[0].split("/").pop();
    }
    return "";
  }

  function triState(value) {
    if (typeof value === "boolean") return value;
    var s = String(value == null ? "" : value).trim().toLowerCase();
    if (!s) return null;
    if (s === "false" || s === "0" || s === "n" || s === "no" || s === "아니오" || s === "아니요" || s === "비공개" || s === "숨김") return false;
    if (s === "true" || s === "1" || s === "y" || s === "yes" || s === "예") return true;
    return null;
  }

  function text(value) {
    if (value == null) return "";
    return String(value).replace(/\r\n/g, "\n").trim();
  }

  function photoDoc(value) {
    if (typeof value === "boolean") return value;
    var s = String(value == null ? "" : value).trim().toLowerCase();
    return s === "doc" || s === "문서" || s === "contain" || s === "true" || s === "1" || s === "yes" || s === "예";
  }

  function mediaUrl(value, folder) {
    var v = text(value);
    if (!v) return "";
    var drive = v.match(/drive\.google\.com\/file\/d\/([^/?]+)/i) || v.match(/drive\.google\.com\/open\?id=([^&]+)/i) || v.match(/[?&]id=([^&]+)/i);
    if (drive && /drive\.google\.com/i.test(v)) {
      return "https://lh3.googleusercontent.com/d/" + drive[1] + "=w1600";
    }
    if (/^https?:\/\//i.test(v)) return v;
    if (v.indexOf("..") !== -1 || /[<>"']/.test(v)) return "";
    var path = folder + v.replace(/^\//, "");
    return path.indexOf("?") === -1 ? path + "?v=1" : path;
  }

  function normalize(row, index) {
    var source = {};
    Object.keys(row).forEach(function (key) {
      source[String(key).trim()] = row[key];
    });
    var name = text(column(source, ["name", "이름"], /1-1[\.\)]\s*이름/));
    if (!name) return null;
    var published = triState(pick(source, ["published", "공개"]));
    var consentKey = "";
    Object.keys(source).forEach(function (key) {
      if (!consentKey && /개인정보|게시 동의/.test(key)) consentKey = key;
    });
    if (consentKey) {
      var consent = text(source[consentKey]);
      var agreed = triState(consent) === true || (/동의/.test(consent) && !/비동의|미동의|거부|동의하지/.test(consent));
      published = published === false ? false : agreed;
    }
    var where = text(column(source, ["where", "회사", "근무지"], /1-4[\.\)]|합격 기업명/));
    var logoRaw = text(pick(source, ["logo", "로고", "로고파일"]));
    var logo = /^https?:\/\//i.test(logoRaw) ? logoRaw : logoRaw.split("/").pop().split("?")[0];
    var logoDark = triState(pick(source, ["logoDark", "로고어둡게"]));
    var logoChip = triState(pick(source, ["logoChip", "로고칩"]));
    if (!logo) {
      for (var i = 0; i < LOGOS.length; i++) {
        if (LOGOS[i].test.test(where)) {
          logo = LOGOS[i].file;
          if (logoDark === null && LOGOS[i].dark) logoDark = true;
          if (logoChip === null && LOGOS[i].chip) logoChip = true;
          break;
        }
      }
    }
    var preset = PRESET[logo];
    if (preset) {
      if (logoDark === null && preset.dark) logoDark = true;
      if (logoChip === null && preset.chip) logoChip = true;
    }
    var cohort = text(column(source, ["cohort", "기수"], /1-2[\.\)]\s*기수/));
    var track = text(column(source, ["track", "과정", "학과"], /1-3[\.\)]\s*과정/));
    var id = text(pick(source, ["id", "아이디"])).replace(/\s+/g, "-").replace(/[^0-9A-Za-z가-힣._-]/g, "");
    if (!id) id = (name + "-" + cohort).replace(/\s+/g, "").replace(/[^0-9A-Za-z가-힣._-]/g, "");
    if (!id) id = "row-" + (index + 1);
    var language = text(column(source, ["language", "어학"], /2-2[\.\)]|어학 점수/));
    var grades = text(column(source, ["grades", "성적"], /2-3[\.\)]\s*성적/));
    var job = text(column(source, ["job", "직무"], /4-1[\.\)]|담당 직무/));
    var benefits = text(column(source, ["benefits", "복지"], /4-2[\.\)]|복지와 장점/));
    var work = text(pick(source, ["work", "회사생활"]));
    if (!work) {
      work = joinBlocks([
        { title: "담당 직무", body: job },
        { title: "복지와 장점", body: benefits }
      ]);
    }
    var school = text(pick(source, ["school", "학교생활"]));
    if (!school) {
      var termLabels = ["1학년 1학기", "1학년 2학기", "2학년 1학기", "2학년 2학기", "3학년 1학기", "3학년 2학기"];
      var termLines = [];
      termLabels.forEach(function (label) {
        var value = text(column(source, [], new RegExp("5-1\\)\\s*" + label)));
        if (value) termLines.push(label + " : " + value);
      });
      school = joinBlocks([
        { title: "", body: termLines.length ? "학년/학기별 활동입니다.\n" + termLines.join("\n") : "" },
        { title: "학교 생활과 자기관리", body: column(source, [], /5-2[\.\)]|학교 생활과 자기관리/) },
        { title: "힘이 됐던 말", body: column(source, [], /5-3[\.\)]|힘이 됐던/) },
        { title: "필기 준비", body: column(source, [], /5-4[\.\)]|필기/) },
        { title: "면접 준비", body: column(source, [], /5-5[\.\)]|면접 준비/) }
      ]);
    }
    var photo = text(pick(source, ["photo", "사진"]));
    var doc = text(pick(source, ["doc", "첨부", "첨부사진"]));
    var uploaded = "";
    if (!photo) {
      uploaded = firstFile(column(source, [], /파일이름을 성함/));
      photo = uploaded;
    }
    if (!doc && uploaded) doc = uploaded;
    var photoMode = pick(source, ["photoDoc", "사진맞춤", "사진문서"]);
    function headerCell(pattern) {
      var keys = Object.keys(source);
      for (var i = 0; i < keys.length; i++) {
        if (pattern.test(keys[i].replace(/\s+/g, ""))) return { found: true, value: text(source[keys[i]]) };
      }
      return { found: false, value: "" };
    }
    var timing = headerCell(/^취업시기$/);
    var assigned = headerCell(/^취업기업$/);
    var companyName = assigned.value || where;
    var later = timing.found && /고졸이후/.test(timing.value.replace(/\s+/g, ""));
    var place = "after";
    var companyPage = "";
    if (!later) {
      COMPANY_PAGES.some(function (company) {
        if (companyName && company.test.test(companyName)) {
          place = "company";
          companyPage = company.id;
          return true;
        }
        return false;
      });
    }
    var message = text(column(source, ["message", "후배에게", "후배"], /6-1[\.\)]|후배들에게 하고 싶은 말/));
    var messageLong = triState(pick(source, ["messageLong", "후배긴글"]));
    if (messageLong === null) messageLong = message.length > 40 || message.indexOf("\n") !== -1;
    return {
      id: id,
      name: name,
      published: published !== false,
      cohort: cohort,
      track: track,
      where: where,
      place: place,
      companyPage: companyPage,
      logo: logo,
      logoDark: logoDark === true,
      logoChip: logoChip === true,
      photo: photo,
      photoDoc: photoMode === "" ? !!uploaded : photoDoc(photoMode),
      photoAlt: text(pick(source, ["photoAlt", "사진설명"])),
      doc: doc,
      docAlt: text(pick(source, ["docAlt", "첨부설명"])),
      docCaption: text(pick(source, ["docCaption", "첨부캡션", "캡션"])),
      certs: text(column(source, ["certs", "자격증"], /2-1[\.\)]|취득한 자격증/)),
      language: language,
      grades: grades,
      path: text(pick(source, ["path", "졸업후경로", "졸업 후 경로"])),
      company: text(column(source, ["company", "회사소개"], /3-1[\.\)]|회사를 간단히 소개/)),
      work: work,
      school: school,
      message: message,
      messageLong: messageLong === true
    };
  }

  function logoImg(item, mode) {
    var url = mediaUrl(item.logo, base + "logos/");
    if (!url) return null;
    var img = document.createElement("img");
    img.src = url;
    img.alt = "";
    if (mode === "card" && item.logoDark) img.className = "logo-on-dark";
    if (mode === "detail" && item.logoChip) img.className = "logo-chip";
    return img;
  }

  function photoNode(item, decorative) {
    var folder = page === "detail" ? "" : "졸업이후/";
    var box = el("div", "student-photo");
    var url = mediaUrl(item.photo, folder);
    if (!url) {
      box.textContent = "사진";
      return box;
    }
    var img = document.createElement("img");
    img.src = url;
    img.alt = decorative ? "" : (item.photoAlt || "");
    img.referrerPolicy = "no-referrer";
    if (item.photoDoc) img.className = "is-doc";
    img.addEventListener("error", function () {
      box.textContent = "사진";
    });
    box.appendChild(img);
    return box;
  }

  function filledSection(title, parts, long) {
    var rows = parts.filter(function (part) { return text(part.text); });
    if (!rows.length) return null;
    var sec = el("section", "section" + (long ? " is-long" : ""));
    sec.appendChild(el("h3", "", title));
    if (rows.length > 2) {
      rows.forEach(function (part) {
        var slot = el("div", "slot");
        if (part.label) slot.appendChild(el("span", "slot-label", part.label));
        slot.appendChild(el("p", "", part.text));
        sec.appendChild(slot);
      });
      return sec;
    }
    if (rows.length > 1 || rows[0].label) {
      var split = el("div", "story-split");
      rows.forEach(function (part) {
        var slot = el("div", "slot");
        if (part.label) slot.appendChild(el("span", "slot-label", part.label));
        slot.appendChild(el("p", "", part.text));
        split.appendChild(slot);
      });
      sec.appendChild(split);
      return sec;
    }
    var slot = el("div", "slot");
    slot.appendChild(el("p", "", rows[0].text));
    sec.appendChild(slot);
    return sec;
  }

  function reveal() {
    window.requestAnimationFrame(function () {
      if (typeof window.revealNew === "function") window.revealNew(document);
    });
  }

  function setStatus(message) {
    var status = document.getElementById("alumniStatus");
    if (!status) return;
    status.textContent = message || "";
    if (message) status.removeAttribute("hidden");
    else status.setAttribute("hidden", "");
  }

  function renderList(items) {
    var grid = document.getElementById("alumniGrid");
    if (!grid) return;
    grid.textContent = "";
    items.forEach(function (item) {
      var card = el("a", "student-card");
      card.href = "졸업이후/후기.html?id=" + encodeURIComponent(item.id);
      card.appendChild(el("strong", "", item.name));
      card.appendChild(el("span", "", [item.cohort, item.track].filter(Boolean).join(" / ")));
      var where = el("span", "student-where");
      var logo = logoImg(item, "card");
      if (logo) where.appendChild(logo);
      where.appendChild(document.createTextNode(item.where || ""));
      card.appendChild(where);
      card.appendChild(photoNode(item, true));
      grid.appendChild(card);
    });
    var cards = Array.prototype.slice.call(grid.children);
    for (var i = cards.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var swap = cards[i];
      cards[i] = cards[j];
      cards[j] = swap;
    }
    if (page !== "company") {
      cards.forEach(function (card) { grid.appendChild(card); });
    }
    if (items.length) grid.removeAttribute("hidden");
    else if (page === "company") grid.setAttribute("hidden", "");
    if (!items.length && page !== "company") setStatus("등록된 후기가 없습니다.");
    reveal();
  }

  function renderMissing() {
    var root = document.getElementById("alumniDetail");
    if (!root) return;
    root.textContent = "";
    var sec = el("section", "section");
    sec.appendChild(el("h2", "section-title", "후기를 찾지 못했습니다"));
    var slot = el("div", "slot");
    slot.appendChild(el("p", "", "주소가 바뀌었거나 아직 공개되지 않은 후기입니다."));
    sec.appendChild(slot);
    root.appendChild(sec);
    reveal();
  }

  function renderDetail(item) {
    var root = document.getElementById("alumniDetail");
    if (!root) return;
    document.title = item.name + (item.place === "company" ? " · 합격생" : " · 졸업 이후");
    var back = document.querySelector(".back-link");
    if (back && item.place === "company" && item.companyPage) {
      back.href = "../" + item.companyPage + ".html#students";
      back.textContent = "기업 페이지로";
    }
    root.textContent = "";
    var head = el("div", "student-head");
    var info = el("div");
    info.appendChild(el("h2", "", item.name));
    var meta = [item.cohort, item.track].filter(Boolean).join(" / ");
    if (meta) info.appendChild(el("p", "", meta));
    var company = el("p", "student-company");
    var logo = logoImg(item, "detail");
    if (logo) company.appendChild(logo);
    company.appendChild(document.createTextNode(item.where || ""));
    info.appendChild(company);
    head.appendChild(info);
    head.appendChild(photoNode(item, false));
    root.appendChild(head);

    var story = el("div", "story");
    [
      filledSection("재학 중 취득 자격증 및 성적", [
        { label: "자격증", text: item.certs },
        { label: "어학", text: item.language },
        { label: "성적", text: item.grades }
      ]),
      filledSection("졸업 후 경로", [{ text: item.path }]),
      filledSection("입사한 회사에 대한 소개", [{ text: item.company }]),
      filledSection("취업 후 회사 생활(직무, 복지, 장점)", [{ text: item.work }]),
      filledSection("학교 생활 및 취업 준비 과정", [{ text: item.school }]),
      filledSection("후배에게 하고 싶은 말", [{ text: item.message }], item.messageLong)
    ].forEach(function (sec) {
      if (sec) story.appendChild(sec);
    });
    root.appendChild(story);

    var docUrl = mediaUrl(item.doc, "");
    if (docUrl) {
      var fig = el("figure", "student-doc");
      var img = document.createElement("img");
      img.src = docUrl;
      img.alt = item.docAlt || item.docCaption || "";
      img.referrerPolicy = "no-referrer";
      img.addEventListener("error", function () {
        fig.remove();
      });
      fig.appendChild(img);
      if (item.docCaption) fig.appendChild(el("figcaption", "", item.docCaption));
      root.appendChild(fig);
    }
    reveal();
  }

  function localUrl() {
    return base + "data/alumni.json?v=1";
  }

  function remoteUrl(source) {
    var match = String(source).match(/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!match) {
      var join = source.indexOf("?") >= 0 ? "&" : "?";
      return source + join + "t=" + Date.now();
    }
    var named = String(source).match(/[?&]sheet=([^&#]+)/);
    var sheet = named ? "&sheet=" + named[1] : "";
    return "https://docs.google.com/spreadsheets/d/" + match[1] + "/gviz/tq?tqx=out:json" + sheet + "&t=" + Date.now();
  }

  function rowsFromPayload(data) {
    if (Array.isArray(data)) return data;
    if (data && data.table) {
      var cols = data.table.cols || [];
      return (data.table.rows || []).map(function (row) {
        var obj = {};
        var cells = row.c || [];
        cols.forEach(function (col, index) {
          var label = String((col && (col.label || col.id)) || "").trim();
          if (!label) return;
          var cell = cells[index];
          if (!cell) {
            obj[label] = "";
            return;
          }
          var value = cell.v != null && cell.v !== "" ? cell.v : cell.f;
          obj[label] = value == null ? "" : value;
        });
        return obj;
      });
    }
    return (data && data.items) || [];
  }

  function fetchRows(url) {
    return fetch(url, { cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.text();
    }).then(function (raw) {
      var trimmed = raw.trim().replace(/^\uFEFF/, "");
      var data;
      try {
        data = JSON.parse(trimmed);
      } catch (err) {
        var start = trimmed.indexOf("{");
        var end = trimmed.lastIndexOf("}");
        if (start < 0 || end < start) throw err;
        data = JSON.parse(trimmed.slice(start, end + 1));
      }
      if (data && data.status === "error") throw new Error("sheet");
      return rowsFromPayload(data);
    });
  }

  function prepare(rows) {
    var items = [];
    var seen = {};
    rows.forEach(function (row, index) {
      var item = normalize(row, index);
      if (!item || !item.published) return;
      if (seen[item.id]) {
        seen[item.id] += 1;
        item.id = item.id + "-" + seen[item.id];
      } else {
        seen[item.id] = 1;
      }
      items.push(item);
    });
    return items;
  }

  function show(items, fallback) {
    if (fallback) setStatus("시트를 불러오지 못해 저장된 후기를 보여 줍니다.");
    if (page === "list" || page === "company") {
      var shown = items.filter(function (item) {
        if (page === "company") {
          return item.place === "company" && item.companyPage === (document.body.getAttribute("data-alumni-company") || "");
        }
        return item.place === "after";
      });
      renderList(shown);
      return;
    }
    var id = new URLSearchParams(window.location.search).get("id") || "";
    var found = null;
    items.some(function (item) {
      if (item.id === id) {
        found = item;
        return true;
      }
      return false;
    });
    if (!found) renderMissing();
    else renderDetail(found);
  }

  var source = String(window.ALUMNI_SOURCE || "").trim();
  var request = source ? fetchRows(remoteUrl(source)) : fetchRows(localUrl());
  request.then(function (rows) {
    show(prepare(rows), false);
  }).catch(function () {
    if (!source) {
      setStatus("후기를 불러오지 못했습니다.");
      return;
    }
    fetchRows(localUrl()).then(function (rows) {
      show(prepare(rows), true);
    }).catch(function () {
      setStatus("후기를 불러오지 못했습니다.");
    });
  });
})();

/**
 * 졸업생 시트 → JSON
 *
 * 시트에서 확장 프로그램 > Apps Script 를 열고 이 파일을 붙여 넣습니다.
 * 배포 > 새 배포 > 웹 앱
 *   실행 계정: 나
 *   액세스 권한: 모든 사용자
 * 나온 웹 앱 주소를 alumni-config.js 의 ALUMNI_SOURCE 에 넣습니다.
 * 폼으로 올린 사진은 드라이브에서 비공개입니다. 이 스크립트가 링크 공개로 바꾼 뒤 페이지에 넣습니다.
 * 코드를 바꾼 뒤에는 다시 배포하고, 드라이브 권한 요청이 나오면 허용합니다.
 *
 * 응답 시트는 아래 주소의 gid 탭입니다. 그 탭이 없으면 응답이 가장 많은 탭을 읽습니다.
 * 헤더는 data/alumni.csv 첫 줄과 같게 맞춥니다.
 * 메뉴 "졸업생 > 헤더 만들기"로 첫 줄을 넣을 수 있습니다.
 */
var ALUMNI_HEADERS = [
  "아이디", "공개", "이름", "기수", "과정", "회사", "로고", "로고어둡게", "로고칩",
  "사진", "사진맞춤", "사진설명", "첨부", "첨부설명", "첨부캡션",
  "자격증", "성적", "졸업후경로", "회사소개", "회사생활", "학교생활", "후배에게", "후배긴글"
];

function onOpen() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) return;
  try {
    SpreadsheetApp.getUi()
      .createMenu("졸업생")
      .addItem("헤더 만들기", "setupAlumniSheet")
      .addToUi();
  } catch (err) {}
}

function setupAlumniSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("졸업생");
  if (!sheet) sheet = ss.insertSheet("졸업생");
  var first = sheet.getRange(1, 1, 1, ALUMNI_HEADERS.length).getValues()[0];
  var empty = first.join("") === "";
  if (empty) {
    sheet.getRange(1, 1, 1, ALUMNI_HEADERS.length).setValues([ALUMNI_HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, ALUMNI_HEADERS.length).setFontWeight("bold");
  }
}

var RESPONSE_SPREADSHEET_ID = "1C1mL0IqsW8kOPmAJbWVUO8RPKp6nai_3Lwr1jF4zo4Q";
var RESPONSE_SHEET_ID = 948050181;

function alumniSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  try {
    var opened = SpreadsheetApp.openById(RESPONSE_SPREADSHEET_ID);
    if (opened) ss = opened;
  } catch (err) {}
  var byId = ss.getSheetById(RESPONSE_SHEET_ID);
  if (byId) return byId;
  var sheets = ss.getSheets();
  var best = null;
  var bestRows = -1;
  for (var i = 0; i < sheets.length; i++) {
    var header = sheets[i].getRange(1, 1, 1, Math.max(sheets[i].getLastColumn(), 1)).getDisplayValues()[0].join(" ");
    if (header.indexOf("1-1") === -1 && header.indexOf("합격") === -1) continue;
    var rows = sheets[i].getLastRow();
    if (rows > bestRows) {
      best = sheets[i];
      bestRows = rows;
    }
  }
  return best || ss.getSheetByName("졸업생") || sheets[0];
}

function doGet() {
  var sheet = alumniSheet_();
  var values = sheet.getDataRange().getDisplayValues();
  var rich = sheet.getDataRange().getRichTextValues();
  var items = [];
  if (values.length > 1) {
    var headers = values[0].map(function (header) { return String(header).trim(); });
    for (var r = 1; r < values.length; r++) {
      if (values[r].join("").trim() === "") continue;
      var row = {};
      for (var c = 0; c < headers.length; c++) {
        if (!headers[c]) continue;
        var shown = values[r][c];
        var link = rich[r][c].getLinkUrl() || "";
        var cell = link && String(shown).indexOf("http") !== 0 ? link : shown;
        row[headers[c]] = imageUrlFor_(cell);
      }
      items.push(row);
    }
  }
  return ContentService
    .createTextOutput(JSON.stringify({ items: items }))
    .setMimeType(ContentService.MimeType.JSON);
}

function imageUrlFor_(value) {
  var raw = String(value || "");
  var match = raw.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (!match || raw.indexOf("drive.google.com") === -1) return value;
  var id = match[1];
  var cache = CacheService.getScriptCache();
  var key = "pub:" + id;
  if (cache.get(key) !== "1") {
    try {
      var file = DriveApp.getFileById(id);
      if (String(file.getMimeType()).indexOf("image/") !== 0) return value;
      var access = file.getSharingAccess();
      if (access !== DriveApp.Access.ANYONE_WITH_LINK && access !== DriveApp.Access.ANYONE) {
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      }
      cache.put(key, "1", 21600);
    } catch (err) {
      return value;
    }
  }
  return "https://lh3.googleusercontent.com/d/" + id + "=w1600";
}

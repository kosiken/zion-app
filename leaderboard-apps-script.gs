/**
 * Zion TCOG — Shared Leaderboard backend (free, runs in your Google account)
 * --------------------------------------------------------------------------
 * Stores each app user's points & streak in a Google Sheet and serves the
 * ranked list back to the app. See LEADERBOARD.md for setup steps.
 *
 * Sheet columns (row 1 headers): id | name | points | streak | updated
 */

function doPost(e) {
  try {
    var p = e.parameter;
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Leaderboard") || ss.insertSheet("Leaderboard");
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["id", "name", "points", "streak", "updated"]);
    }
    var id = String(p.id || "anon");
    var data = sheet.getDataRange().getValues();
    var rowIndex = -1;
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) === id) { rowIndex = i + 1; break; }
    }
    var row = [id, p.name || "Anonymous", Number(p.points) || 0, Number(p.streak) || 0, new Date()];
    if (rowIndex > 0) {
      sheet.getRange(rowIndex, 1, 1, 5).setValues([row]);
    } else {
      sheet.appendRow(row);
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Leaderboard");
  var out = [];
  if (sheet && sheet.getLastRow() > 1) {
    var data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      out.push({ name: data[i][1], points: Number(data[i][2]) || 0, streak: Number(data[i][3]) || 0 });
    }
  }
  out.sort(function (a, b) { return b.points - a.points; });
  out = out.slice(0, 100); // top 100
  return ContentService.createTextOutput(JSON.stringify(out))
    .setMimeType(ContentService.MimeType.JSON);
}

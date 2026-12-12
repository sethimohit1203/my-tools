/**
 * LPES Admission Dashboard - web app for the "Admission record compiled file" sheet.
 * Read-only: reads the 'Cleaned list' and 'Admission done' tabs and serves Index.html.
 * If this script is NOT created from the sheet (Extensions > Apps Script), paste the sheet ID below.
 */
var SHEET_ID = ''; // optional, e.g. '13dgpgkgeJKRXlHRgH2U9QpN19oaXnOAV_PhVfTWCL90'

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('LPES Admission Dashboard')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function ss_() {
  return SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

function getData() {
  var ss = ss_();
  return { leads: readLeads_(ss), register: readRegister_(ss) };
}

function headerRow_(v) {
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][0] || '').toLowerCase().replace(/[^a-z]/g, '') === 'sno') return i;
  }
  return -1;
}

function readLeads_(ss) {
  var sh = ss.getSheetByName('Cleaned list');
  if (!sh) throw new Error("Tab 'Cleaned list' not found");
  var v = sh.getDataRange().getDisplayValues();
  var h = headerRow_(v);
  if (h < 0) throw new Error("Header row (S.No) not found in 'Cleaned list'");
  var keys = ['sno', 'date', 'source', 'child', 'cls', 'phone', 'status', 'visit_date', 'visit_time', 'note', 'adm'];
  var out = [];
  for (var i = h + 1; i < v.length; i++) {
    var r = v[i];
    if (r[0] === '' || isNaN(Number(r[0]))) continue;
    var o = {};
    keys.forEach(function (k, j) { o[k] = r[j] === undefined ? '' : String(r[j]).trim(); });
    if (o.adm.toLowerCase() === 'yes') o.status = 'Admission done';
    out.push(o);
  }
  return out;
}

// The register's entries may sit one column right of the headings, so the date
// cell (d-m-yy) is located first and the other fields are read relative to it.
function readRegister_(ss) {
  var sh = ss.getSheetByName('Admission done');
  if (!sh) return [];
  var v = sh.getDataRange().getDisplayValues();
  var h = headerRow_(v);
  if (h < 0) return [];
  var re = /^([0-9]{1,2})[-\/.]([0-9]{1,2})[-\/.]([0-9]{2,4})$/;
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function num(x) { var n = Number(String(x || '').replace(/[^0-9.]/g, '')); return isNaN(n) ? 0 : n; }
  function t(x) { return x === undefined || x === null ? '' : String(x).trim(); }
  var out = [];
  for (var i = h + 1; i < v.length; i++) {
    var r = v[i];
    if (!t(r[1])) continue;
    var di = 3, m = null;
    for (var j = 3; j <= 6; j++) { var mm = re.exec(t(r[j])); if (mm) { di = j; m = mm; break; } }
    var iso = '', txt = '';
    if (m) {
      var y = +m[3]; if (y < 100) y += 2000;
      iso = y + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
      txt = ('0' + m[1]).slice(-2) + ' ' + MON[+m[2] - 1] + ' ' + y;
    }
    var mode = t(r[di + 5]);
    out.push({
      sno: t(r[0]) || String(out.length + 1), name: t(r[1]), cls: t(r[2]), date: iso, date_txt: txt,
      deposit: num(r[di + 2]), balance: num(r[di + 3]), bal_date: t(r[di + 4]),
      mode: mode ? mode.charAt(0).toUpperCase() + mode.slice(1).toLowerCase() : '', ref: t(r[di + 6])
    });
  }
  return out;
}

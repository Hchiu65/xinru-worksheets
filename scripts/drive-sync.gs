// 總複習 雲端同步：把學習紀錄存進自己的 Google Drive（私人資料夾）
// 第一次：執行 setup → 部署成網頁應用程式 → 執行 showCode 看代碼
var FOLDER = '總複習學習紀錄（自動同步）', FILE = '總複習紀錄.json';

function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('file')) {
    var dir = DriveApp.createFolder(FOLDER);
    var f = dir.createFile(FILE, JSON.stringify({ app: 'xr_review', ver: 1, rev: 0, data: { items: {}, days: {}, log: [] }, weak: {} }), 'application/json');
    p.setProperties({ dir: dir.getId(), file: f.getId() });
  }
  if (!p.getProperty('code')) p.setProperty('code', newCode_());
  checkPrivate_();
  showCode();
}
function showCode() { Logger.log('代碼：' + PropertiesService.getScriptProperties().getProperty('code')); }
// 代碼外流時執行：舊代碼立刻失效，每台裝置要重新輸入新代碼
function changeCode() { PropertiesService.getScriptProperties().setProperty('code', newCode_()); showCode(); }

function newCode_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40); }
function checkPrivate_() {
  var p = PropertiesService.getScriptProperties(), P = DriveApp.Access.PRIVATE;
  if (DriveApp.getFolderById(p.getProperty('dir')).getSharingAccess() !== P || DriveApp.getFileById(p.getProperty('file')).getSharingAccess() !== P)
    throw new Error('shared');
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return out_({ ok: true, app: 'xr_review' }); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var q = JSON.parse(e.postData.contents), p = PropertiesService.getScriptProperties(), code = p.getProperty('code');
    if (!code || q.code !== code) return out_({ ok: false, err: 'code' });
    lock.waitLock(15000);
    checkPrivate_();
    var f = DriveApp.getFileById(p.getProperty('file'));
    if (f.isTrashed()) return out_({ ok: false, err: 'file' });
    var raw = f.getBlob().getDataAsString('UTF-8'), now = JSON.parse(raw);   // 檔案壞掉會在這裡停下，不會被蓋掉
    // 版本不同，或裝置的紀錄比較少：把雲端的內容還給裝置，合併後再上傳，紀錄只會變多
    if (q.rev !== now.rev || (q.data && Array.isArray(q.data.log) && q.data.log.length < now.data.log.length)) return out_({ ok: false, err: 'rev', rev: now.rev, data: now.data, weak: now.weak });
    var d = q.data;
    if (!d || typeof d.items !== 'object' || typeof d.days !== 'object' || !Array.isArray(d.log)) return out_({ ok: false, err: 'data' });
    var next = { items: d.items, days: d.days, log: d.log }, weak = q.weak || {};
    if (JSON.stringify([next, weak]) === JSON.stringify([now.data, now.weak])) return out_({ ok: true, rev: now.rev });
    var today = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd');
    if (now.rev > 0 && p.getProperty('bak') !== today) {   // 每天第一次更新前，先留一份前一版
      DriveApp.getFolderById(p.getProperty('dir')).createFile('備份_' + today + '.json', raw, 'application/json');
      p.setProperty('bak', today);
    }
    f.setContent(JSON.stringify({ app: 'xr_review', ver: 1, rev: now.rev + 1, saved: today, data: next, weak: weak }));
    return out_({ ok: true, rev: now.rev + 1 });
  } catch (x) {
    return out_({ ok: false, err: String(x.message) === 'shared' ? 'shared' : 'server' });
  } finally { try { lock.releaseLock(); } catch (y) {} }
}

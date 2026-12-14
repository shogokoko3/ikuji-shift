// 育児シフト表の保存先（Google Apps Script のウェブアプリ）
// デプロイ：種類「ウェブアプリ」、次のユーザーとして実行「自分」、アクセスできるユーザー「全員」
// 日ごとの担当は "2026-12-14"（48文字）、予定は種類ごとに "e1:2026-12-14"（48文字、1=あり）。"e:日付" は古い形式
const P = PropertiesService.getScriptProperties();
const ID = /^[0-9a-z]{48}$/;
const DAY = /^(e[0-9a-z]?:)?\d{4}-\d{2}-\d{2}$/;
function readAll_() {
const all = P.getProperties();
const days = {};
for (const k in all) if (k.indexOf('d:') === 0) days[k.slice(2)] = all[k];
let members = null, etypes = null;
try { members = JSON.parse(all.members || 'null'); } catch (e) {}
try { etypes = JSON.parse(all.etypes || 'null'); } catch (e) {}
return { ok: true, v: Number(all.v || 0), members: members, etypes: etypes, days: days };
}
function out_(o) {
return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function clean_(list) {
return list.filter(function (m) { return m && /^[1-9a-z]$/.test(m.id); }).map(function (m) { return { id: m.id, n: String(m.n || '').slice(0, 12), c: /^#[0-9a-fA-F]{6}$/.test(m.c) ? m.c : '#888888' }; });
}
function doGet(e) {
const v = Number(P.getProperty('v') || 0);
if (e && e.parameter && String(e.parameter.v) === String(v)) return out_({ ok: true, v: v, changed: false });
return out_(readAll_());
}
function doPost(e) {
const lock = LockService.getScriptLock();
lock.waitLock(10000);
try {
const body = JSON.parse(e.postData.contents);
const set = {};
const days = body.days || {};
for (const k in days) if (DAY.test(k) && ID.test(days[k])) set['d:' + k] = days[k];
if (Array.isArray(body.members) && body.members.length && body.members.length <= 35) {
const ms = clean_(body.members);
if (ms.length) set.members = JSON.stringify(ms);
}
if (Array.isArray(body.etypes) && body.etypes.length <= 35) set.etypes = JSON.stringify(clean_(body.etypes));
if (Object.keys(set).length) {
set.v = String(Number(P.getProperty('v') || 0) + 1);
P.setProperties(set);
}
return out_(readAll_());
} catch (err) {
return out_({ ok: false });
} finally {
lock.releaseLock();
}
}

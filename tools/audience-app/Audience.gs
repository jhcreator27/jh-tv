/*
 * JHTV Audience: standalone Apps Script, never install in Libreria.
 * Only ephemeral session IDs, mode/channel, timestamp in ScriptCache.
 * ScriptProperties contain daily aggregate peaks, never IDs or watch logs.
 */
var AUD = {
  ttl: 150000, cacheKey: "jh-audience-v1", cacheSeconds: 150,
  cap: 300, heartbeatMin: 30000, retention: 365,
  channels: ["jhtv","azione","news","avventura","animazione","commedia"]
};
function audReply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return audReply_({ok:false, code:"post_required"}); }
function audDate_(at) { return Utilities.formatDate(new Date(at), "Europe/Rome", "yyyy-MM-dd"); }
function audDayAgo_(at, n) { return new Date(Date.parse(audDate_(at)+"T12:00:00Z")-n*86400000).toISOString().slice(0,10); }
function audCount_(rows) {
  var channels = {}, live = 0, ondemand = 0;
  AUD.channels.forEach(function (ch) { channels[ch] = 0; });
  Object.keys(rows).forEach(function (id) {
    var p = rows[id];
    if (p.mode === "live" && AUD.channels.indexOf(p.channel) >= 0) { live++; channels[p.channel]++; }
    else if (p.mode === "ondemand") ondemand++;
  });
  return {live:live, ondemand:ondemand, total:live+ondemand, channels:channels};
}
function audPrune_(rows, now) {
  Object.keys(rows).forEach(function (id) {
    var item = rows[id];
    if (!item || !Number.isFinite(item.at) || item.at > now || now-item.at >= AUD.ttl) delete rows[id];
  });
}
function audCache_(cache, now) {
  var value = cache.get(AUD.cacheKey), data;
  if (!value) return null;
  try { data = JSON.parse(value); } catch (_) { return null; }
  if (!data || !data.rows || typeof data.rows !== "object" || Array.isArray(data.rows)) return null;
  audPrune_(data.rows, now);
  return data;
}
function audValid_(p) {
  if (!p || typeof p !== "object" || Array.isArray(p)) return false;
  var keys = Object.keys(p);
  if (p.op === "stats") return keys.length === 2 && keys.every(function(k){return k==="op"||k==="token";})
    && typeof p.token === "string" && p.token.length >= 100 && p.token.length <= 8192;
  if (!["beat","stop"].includes(p.op) || typeof p.id !== "string" || !/^[a-f0-9]{32}$/.test(p.id)
    || !Number.isSafeInteger(p.seq) || p.seq < 1 || p.seq > 10000000) return false;
  if (p.op === "stop") return keys.length === 3 && keys.every(function(k){return ["op","id","seq"].includes(k);});
  return keys.length === 5 && keys.every(function(k){return ["op","id","seq","mode","channel"].includes(k);})
    && (p.mode === "live" && AUD.channels.includes(p.channel) || p.mode === "ondemand" && p.channel === "");
}
/* Accept only a Firebase ID token verified by Identity Toolkit, then check the
 * configured owner address AND verified email. No session/auth data is logged.
 * Regia itself is public: never rely on the UI to authorize aggregate reads. */
function audOwner_(p, props) {
  var owner = props.getProperty("AUDIENCE_OWNER_EMAIL"), apiKey = props.getProperty("AUDIENCE_FIREBASE_API_KEY");
  if (!owner || !apiKey) return false;
  try {
    var resp = UrlFetchApp.fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(apiKey), {
      method:"post", contentType:"application/json", payload:JSON.stringify({idToken:p.token}),
      muteHttpExceptions:true, followRedirects:false
    });
    if (resp.getResponseCode() !== 200) return false;
    var users = JSON.parse(resp.getContentText()).users;
    return Array.isArray(users) && users.length === 1 && users[0].emailVerified === true
      && String(users[0].email || "").toLowerCase() === owner.trim().toLowerCase();
  } catch (_) { return false; }
}
function audHistory_(props, count, now) {
  var day = audDate_(now), key = "aud_day_" + day;
  if (!props.getProperty("aud_start")) props.setProperty("aud_start",day);
  var old = JSON.parse(props.getProperty(key) || "null") || {day:day, live:0, ondemand:0, total:0};
  var next = {day:day, live:Math.max(old.live,count.live), ondemand:Math.max(old.ondemand,count.ondemand), total:Math.max(old.total,count.total)};
  if (JSON.stringify(next) !== JSON.stringify(old) || !props.getProperty(key)) props.setProperty(key,JSON.stringify(next));
  audPruneHistory_(props,now);
}
function audPruneHistory_(props,now) {
  var day=audDate_(now);
  if (props.getProperty("aud_pruned") !== day) {
    var cutoff = audDayAgo_(now,AUD.retention-1);
    Object.keys(props.getProperties()).forEach(function(k) { if (/^aud_day_\d{4}-\d{2}-\d{2}$/.test(k) && k.slice(8)<cutoff) props.deleteProperty(k); });
    props.setProperty("aud_pruned",day);
  }
}
/* Impostare un trigger giornaliero dal progetto dedicato per la cancellazione
 * anche nei periodi senza riproduzioni. Nessuna autorizzazione al foglio Libreria. */
function audienceCleanup() {
  var lock=LockService.getScriptLock();
  if(!lock.tryLock(1000))return;
  try { audPruneHistory_(PropertiesService.getScriptProperties(),Date.now()); }
  finally { lock.releaseLock(); }
}
function audReadHistory_(props, now) {
  var all = props.getProperties(), cutoff = audDayAgo_(now,AUD.retention-1);
  return Object.keys(all).filter(function(k){return /^aud_day_\d{4}-\d{2}-\d{2}$/.test(k) && k.slice(8)>=cutoff;})
    .sort().map(function(k){try{return JSON.parse(all[k]);}catch(_){return null;}}).filter(Boolean);
}
function audHandle_(p, now, props, cache) {
  if (props.getProperty("AUDIENCE_ENABLED") !== "true") return {ok:false,code:"disabled"};
  var data = audCache_(cache,now);
  if (p.op === "stats") {
    return {ok:true, at:now, ttlSeconds:150, coverage:"consent_only",
      current:data ? audCount_(data.rows) : null,
      saturated:!!(data && data.saturated), start:props.getProperty("aud_start") || null,
      daily:audReadHistory_(props,now)};
  }
  if (!data) data = {rows:{}, saturated:false};
  var rows = data.rows, old = rows[p.id];
  if (old && p.seq <= old.seq) return {ok:true}; // stop may arrive before an earlier heartbeat
  // Bound memory and work; if capacity is reached, mark partial data; no extrapolation.
  if (!old && Object.keys(rows).length >= AUD.cap) {
    data.saturated = true; cache.put(AUD.cacheKey,JSON.stringify(data),AUD.cacheSeconds);
    return {ok:false,code:"capacity"};
  }
  if (p.op === "beat" && old && old.mode === p.mode && old.channel === p.channel && now-old.at < AUD.heartbeatMin)
    return {ok:true};
  rows[p.id] = {seq:p.seq, mode:p.op === "stop" ? "" : p.mode, channel:p.op === "stop" ? "" : p.channel, at:now};
  if (Object.keys(rows).length < AUD.cap) data.saturated = false;
  cache.put(AUD.cacheKey,JSON.stringify(data),AUD.cacheSeconds);
  if (p.op === "beat") audHistory_(props,audCount_(rows),now);
  return {ok:true}; // public caller never receives counts or session data
}
function doPost(e) {
  try {
    var contents = e && e.postData && e.postData.contents;
    if (typeof contents !== "string" || contents.length > 8500) return audReply_({ok:false,code:"invalid"});
    var p = JSON.parse(contents);
    if (!audValid_(p)) return audReply_({ok:false,code:"invalid"});
    var props = PropertiesService.getScriptProperties();
    if (p.op === "stats" && !audOwner_(p,props)) return audReply_({ok:false,code:"forbidden"});
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(1000)) return audReply_({ok:false,code:"busy"});
    try { return audReply_(audHandle_(p,Date.now(),props,CacheService.getScriptCache())); }
    finally { lock.releaseLock(); }
  } catch (_) { return audReply_({ok:false,code:"unavailable"}); }
}

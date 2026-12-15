const SHEET_ID = '13F_n0bK_ltYwfzLpu1N1uOHCq4fcaGtzxyfskyTEP8Y';
const PAGES_ORIGIN = 'https://muzayyana.pages.dev';
const META = '@muzayyana:';
const BRIDGE_MESSAGE = 'mili-construction-expenses';
const AUTH_SCOPES = ['https://www.googleapis.com/auth/spreadsheets', 'https://www.googleapis.com/auth/userinfo.email'];
const LEDGER_CACHE_KEY = 'muzayyana-construction-snapshot-v1';

function doGet(e) {
  const params = e && e.parameter ? e.parameter : {};
  const allowedOrigin = /^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/i;
  const origin = params.origin || '';
  const nonce = params.nonce || '';

  if (!allowedOrigin.test(origin) || !/^[0-9a-f]{32}$/.test(nonce)) {
    return HtmlService.createHtmlOutput('<!doctype html><html lang="en"><title>Muzayyana Palace</title><h1>Muzayyana Palace</h1><p>Open the Muzayyana Palace dashboard to connect to the Construction sheet.</p></html>');
  }

  const message = { type: BRIDGE_MESSAGE, nonce, multi: true };
  let authorizationUrl = '';
  if (dashboardOrigin_(origin)) {
    const authorization = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL, AUTH_SCOPES);
    if (authorization.getAuthorizationStatus() === ScriptApp.AuthorizationStatus.REQUIRED) {
      message.needsAuthorization = true;
      if (params.mode === 'popup') authorizationUrl = authorization.getAuthorizationUrl() || '';
    } else {
      message.ready = true;
    }
  } else message.error = 'This website is not registered for the Construction dashboard.';
  return bridgeOutput_(origin, message, params.mode === 'popup', authorizationUrl);
}

// Run this from the Apps Script editor to grant the required scopes once.
function authorizeDashboard() {
  ScriptApp.requireScopes(ScriptApp.AuthMode.FULL, AUTH_SCOPES);
  ledger_().sheet.getLastRow();
  console.log('Dashboard access authorized. Return to the dashboard and refresh.');
}

function bridgeOutput_(origin, message, popup, authorizationUrl) {
  const raw = JSON.stringify({ origin, message, popup })
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  const authUrl = (authorizationUrl || '').trim();
  const googleConsent = /^https:\/\/(?:accounts|script)\.google\.com\//i.test(authUrl);
  const editorUrl = 'https://script.google.com/u/0/home/projects/1fMdPTBL5e-M36pUJM0S9a72ayWTSLa1JImzoXk86kWOFzWxQpCq9zAXp/edit';
  const button = (href, label) =>
    '<p><a href="' + href.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
    + '" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:10px 14px;background:#364bc4;color:#fff;border-radius:7px;text-decoration:none;font:600 14px system-ui">'
    + label + '</a></p>';
  let link = '';
  if (popup && message.needsAuthorization) {
    link = googleConsent
      ? button(authUrl, 'Continue with Google') + '<p>After granting access, return to the dashboard and tap Refresh.</p>'
      : button(editorUrl, 'Open Apps Script editor') + '<p>Google did not provide a consent link for this popup. In the editor, select <strong>authorizeDashboard</strong> and click <strong>Run</strong>. Grant access, then return to the dashboard and tap Refresh.</p>';
  }
  const html = '<!doctype html><html lang="en"><title>Muzayyana Palace Connection</title>'
    + '<p id="status"></p>' + link + '<script>(function () {'
    + 'const data = ' + raw + ';'
    + 'const status = document.getElementById("status");'
    + 'let peer; try { peer = data.popup ? window.top.opener : window.top; } catch (error) { return; } if (!peer) return;'
    + 'const send = message => peer.postMessage(message, data.origin);'
    + 'status.textContent = data.message.error || (data.message.needsAuthorization ? "Connect your Google account" : "Loading…");'
    + 'window.addEventListener("message", function request(event) {'
    + 'if (!data.message.ready || event.origin !== data.origin || event.source !== peer || !event.data'
    + ' || event.data.type !== "mili-construction-request" || event.data.nonce !== data.message.nonce) return;'
    + 'const key = event.data.key || "";'
    + 'const failure = function (failure) {'
    + 'const reason = String(failure && failure.message || "");'
    + 'const needsAuthorization = /Required permissions|Authorization is required|Dashboard access denied|do not have permission|permission denied|you do not have access/i.test(reason);'
    + 'const error = needsAuthorization ? "Sign in with a Google account that can access this dashboard." : (reason || "Could not load expenses.");'
    + 'status.textContent = error; send({ ...data.message, ready: false, key, needsAuthorization, error });'
    + '};'
    + 'const rpc = function () { return google.script.run.withSuccessHandler(function (result) {'
    + 'if (result && result.cached) { send({ ...data.message, ready: false, key, result }); rpc().getConstructionExpensesForDashboard(data.origin, false); return; }'
    + 'status.textContent = "Connected."; send({ ...data.message, ready: false, key, result });'
    + '}).withFailureHandler(failure); };'
    + 'if (event.data.write) rpc().saveConstructionExpense(data.origin, event.data.write);'
    + 'else rpc().getConstructionExpensesForDashboard(data.origin, event.data.preferCached === true);'
    + '});'
    + 'send(data.message);'
    + '})();</' + 'script></html>';
  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function dashboardOrigin_(origin) {
  const configured = PropertiesService.getScriptProperties().getProperty('DASHBOARD_ORIGIN') || '';
  return origin === PAGES_ORIGIN || configured.split(',').some(value => value.trim() === origin && value.trim());
}

function dashboardUser_(origin) {
  if (!dashboardOrigin_(origin)) throw new Error('Dashboard access denied.');
  const email = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail();
  if (!email) throw new Error('Dashboard access denied.');
  return email.toLowerCase();
}

function ledger_() {
  const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
  const sheet = spreadsheet.getSheetByName('Construction');
  if (!sheet) throw new Error('The Construction sheet could not be found.');
  return { sheet, timeZone: spreadsheet.getSpreadsheetTimeZone() };
}

function state_(sheet) {
  const size = Math.max(0, sheet.getLastRow() - 5);
  return size ? {
    values: sheet.getRange(6, 8, size, 7).getValues(),
    notes: sheet.getRange(6, 8, size, 1).getNotes().map(([note]) => note)
  } : { values: [], notes: [] };
}

function meta_(note) {
  const line = note.split('\n').find(item => item.startsWith(META));
  try { return line ? JSON.parse(line.slice(META.length)) : {}; }
  catch (error) { return {}; }
}

function expenseRow_(cells, meta, row, timeZone) {
  const [date, person, description, amount, , remarks, category] = cells;
  if (!(date instanceof Date) || !Number.isFinite(date.getTime()) || !Number.isFinite(amount)) return null;
  const dateText = Utilities.formatDate(date, timeZone, 'yyyy-MM-dd');
  const revision = Utilities.base64EncodeWebSafe(Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256, JSON.stringify([dateText, person, description, amount, remarks, category, meta.request])
  ));
  return {
    row, id: meta.id || '', revision, date: dateText, amount,
    person: String(person).trim(), description: String(description).trim(),
    remarks: String(remarks).trim(), category: String(category).trim(),
    editor: meta.editor || '', payeeKind: meta.kind || ''
  };
}

function hasExpense_(cells) {
  return cells.some((value, column) => column !== 4 && value !== '');
}

function ledgerResult_({sheet, timeZone}) {
  const { values, notes } = state_(sheet);
  const rows = [];
  let invalid = 0;
  values.forEach((cells, index) => {
    if (!hasExpense_(cells)) return;
    const row = expenseRow_(cells, meta_(notes[index]), index + 6, timeZone);
    if (row) rows.push(row);
    else invalid++;
  });
  return { rows, invalid, writable: true };
}

function readUserSnapshot_() {
  try {
    const encoded = CacheService.getUserCache().get(LEDGER_CACHE_KEY);
    if (!encoded) return null;
    const blob = Utilities.newBlob(Utilities.base64Decode(encoded), 'application/gzip');
    const result = JSON.parse(Utilities.ungzip(blob).getDataAsString('UTF-8'));
    return Array.isArray(result.rows) ? { ...result, cached: true } : null;
  } catch (error) {
    return null;
  }
}

function refreshLedger_(context) {
  const result = ledgerResult_(context);
  try {
    const blob = Utilities.newBlob(JSON.stringify(result), 'application/json');
    const encoded = Utilities.base64Encode(Utilities.gzip(blob).getBytes());
    if (encoded.length <= 100000) CacheService.getUserCache().put(LEDGER_CACHE_KEY, encoded, 1800);
    else CacheService.getUserCache().remove(LEDGER_CACHE_KEY);
  } catch (error) {
    console.warn('Could not update the private dashboard cache.');
  }
  return result;
}

function getConstructionExpensesForDashboard(origin, preferCached) {
  dashboardUser_(origin);
  const context = ledger_();
  return (preferCached && readUserSnapshot_()) || refreshLedger_(context);
}

function cleanExpense_(request, timeZone) {
  if (!request || !/^[0-9a-f]{32}$/.test(request.requestId || '')) throw new Error('Invalid save request.');
  const field = (key, max) => {
    const value = request[key];
    if (typeof value !== 'string' || value.trim().length > max) throw new Error('Invalid ' + key + '.');
    return value.trim();
  };
  const date = field('date', 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Enter a valid expense date.');
  const dateValue = Utilities.parseDate(date, timeZone, 'yyyy-MM-dd');
  if (Utilities.formatDate(dateValue, timeZone, 'yyyy-MM-dd') !== date) throw new Error('Enter a valid expense date.');
  const person = field('person', 120), description = field('description', 600);
  const category = field('category', 120), remarks = field('remarks', 1000);
  const kind = field('payeeKind', 8), amount = Number(request.amount);
  if (!person || !description || !category || !Number.isFinite(amount) || amount <= 0 || amount > 1000000000
      || Math.abs(amount - Number(amount.toFixed(2))) > 0.000001) {
    throw new Error('Enter a person, description, category, and a positive BDT amount with up to two decimals.');
  }
  if (!['', 'Person', 'Supplier'].includes(kind)) throw new Error('Invalid person or supplier type.');
  return { dateValue, person, description, category, remarks, amount, kind };
}

function literal_(value) {
  return typeof value === 'string' && /^[=']/.test(value) ? "'" + value : value;
}

function saveExpense_(context, request, email) {
  const { sheet, timeZone } = context;
  const expense = cleanExpense_(request, timeZone);
  const { values, notes } = state_(sheet);
  const metadata = notes.map(meta_);
  const done = metadata.findIndex(meta => meta.id === request.requestId || meta.request === request.requestId);
  if (done !== -1) return { saved: values[done] && expenseRow_(values[done], metadata[done], done + 6, timeZone) };
  const editing = Boolean(request.revision);
  let index = values.length;
  if (editing) {
    index = request.id ? metadata.findIndex(meta => meta.id === request.id) : Number(request.row) - 6;
    const previous = values[index] && expenseRow_(values[index], metadata[index], index + 6, timeZone);
    if (!previous || request.revision !== previous.revision) throw new Error('This expense has changed. Refresh and reopen it.');
  } else {
    while (index > 0 && !hasExpense_(values[index - 1])) index--;
  }
  const row = index + 6;
  if (row > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 100);
  const previous = values[index] || ['', '', '', '', '', '', ''];
  const priorNote = notes[index] || '';
  const priorMeta = metadata[index] || {};
  const head = sheet.getRange(row, 8, 1, 4);
  const tail = sheet.getRange(row, 13, 1, 2);
  const dateCell = sheet.getRange(row, 8);
  const format = dateCell.getNumberFormat();
  const noteLines = (priorNote ? priorNote.split('\n') : []).filter(line => !line.startsWith(META));
  noteLines.push(META + JSON.stringify({
    id: priorMeta.id || request.requestId, request: request.requestId, editor: email.split('@')[0],
    kind: expense.kind || (String(previous[1]).trim() === expense.person ? priorMeta.kind : '') || ''
  }));
  try {
    // Keep both data ranges separate so the running-total formula in L is never overwritten.
    tail.setValues([[literal_(expense.remarks), literal_(expense.category)]]);
    head.setValues([[expense.dateValue, literal_(expense.person), literal_(expense.description), expense.amount]]);
    if (!editing) dateCell.setNumberFormat('dd mmm yy');
    dateCell.setNote(noteLines.join('\n'));
    SpreadsheetApp.flush();
  } catch (error) {
    try {
      head.setValues([previous.slice(0, 4).map(literal_)]);
      tail.setValues([previous.slice(5, 7).map(literal_)]);
      dateCell.setNumberFormat(format).setNote(priorNote);
      SpreadsheetApp.flush();
    } catch (restoreError) {
      console.error(restoreError);
      throw new Error('The save was interrupted. Refresh and check the transaction before retrying.');
    }
    throw new Error('The sheet rejected this change. Check that your Google account can edit Construction.');
  }
  const savedNote = noteLines.join('\n');
  const cells = [expense.dateValue, expense.person, expense.description, expense.amount, '', expense.remarks, expense.category];
  return { saved: expenseRow_(cells, meta_(savedNote), row, timeZone) };
}

function deleteExpense_(context, request) {
  const { sheet, timeZone } = context;
  if (!/^[0-9a-f]{32}$/.test(request.requestId || '')) throw new Error('Invalid delete request.');
  const { values, notes } = state_(sheet);
  const metadata = notes.map(meta_);
  const index = request.id ? metadata.findIndex(meta => meta.id === request.id) : Number(request.row) - 6;
  if (request.id && index === -1) return { deleted: 0 };
  const previous = values[index] && expenseRow_(values[index], metadata[index], index + 6, timeZone);
  if (!previous || request.revision !== previous.revision) throw new Error('This expense has changed. Refresh and try again.');
  let end = values.length;
  while (end > 0 && !hasExpense_(values[end - 1])) end--;
  const start = index + 6, shift = end - 1 - index;
  if (shift > 0) {
    // Move the rows below up by one inside the data columns only, so the running-total formula in L is untouched.
    const head = sheet.getRange(start + 1, 8, shift, 4), tail = sheet.getRange(start + 1, 13, shift, 2);
    const headValues = head.getValues(), tailValues = tail.getValues();
    const headFormats = head.getNumberFormats(), tailFormats = tail.getNumberFormats();
    const noteValues = sheet.getRange(start + 1, 8, shift, 1).getNotes();
    sheet.getRange(start, 8, shift, 4).setValues(headValues).setNumberFormats(headFormats);
    sheet.getRange(start, 13, shift, 2).setValues(tailValues).setNumberFormats(tailFormats);
    sheet.getRange(start, 8, shift, 1).setNotes(noteValues);
  }
  const last = end - 1 + 6;
  sheet.getRange(last, 8, 1, 4).clearContent();
  sheet.getRange(last, 13, 1, 2).clearContent();
  sheet.getRange(last, 8).setNote('');
  SpreadsheetApp.flush();
  return { deleted: start };
}

function renameField_(context, request) {
  const { sheet, timeZone } = context;
  if (!/^[0-9a-f]{32}$/.test(request.requestId || '')) throw new Error('Invalid rename request.');
  const letter = request.field === 'person' ? 'I' : request.field === 'category' ? 'N' : '';
  if (!letter) throw new Error('Invalid rename request.');
  const from = typeof request.from === 'string' ? request.from.trim() : '';
  const to = typeof request.to === 'string' ? request.to.trim() : '';
  if (!from || !to || to.length > 120) throw new Error('Enter a valid new name.');
  const size = Math.max(0, sheet.getLastRow() - 5);
  if (!size || from === to) return { renamed: 0, changed: [] };
  const col = request.field === 'person' ? 9 : 14;
  const column = sheet.getRange(6, col, size, 1).getValues();
  const hit = [];
  column.forEach((cell, i) => { if (String(cell[0]).trim() === from) hit.push(i); });
  if (!hit.length) return { renamed: 0, changed: [] };
  // One call writes every matching cell, so no other column (including the running total) is touched.
  sheet.getRangeList(hit.map(i => letter + (i + 6))).setValue(literal_(to));
  SpreadsheetApp.flush();
  const { values, notes } = state_(sheet);
  const changed = hit.map(i => values[i] && expenseRow_(values[i], meta_(notes[i]), i + 6, timeZone)).filter(Boolean);
  return { renamed: hit.length, changed };
}

function saveConstructionExpense(origin, request) {
  const email = dashboardUser_(origin);
  const context = ledger_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { error: 'Another change is saving. Try again in a moment.' };
  try {
    const outcome = request && request.rename === true ? renameField_(context, request)
      : request && request.delete === true ? deleteExpense_(context, request) : saveExpense_(context, request, email);
    // Older dashboards expect the whole ledger back after a change.
    if (!request.lite) return refreshLedger_(context);
    try { CacheService.getUserCache().remove(LEDGER_CACHE_KEY); } catch (error) {}
    // Return only the changed row so the dashboard updates without re-reading the whole ledger.
    return { ok: true, ...outcome };
  } catch (error) {
    return { error: error.message || 'Unable to save the expense.' };
  } finally {
    lock.releaseLock();
  }
}

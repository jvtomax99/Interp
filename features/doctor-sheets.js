/* The doctor and provider sheets' places ("Where": the place picker,
   adding a place) and the doctor directory's add and edit sheet (open,
   photo, save, delete): moved verbatim out of index.html on 2026-10-25
   (docs/split-index.md, phase 3; docs/features/places.md). Loaded by a
   plain <script src> just before index.html's own script. Nothing here
   runs as the page loads (only declarations); the names it uses from
   index.html (PLACES, savePlace, groupIconHtml, showToast...) are read
   when a function runs. Keep it that way: a top-level line here that
   calls into index.html would run before index.html has. */

/* ---------- Doctor and provider sheets: places ---------- */
let editingDoctorDirId = null;

/* The doctor sheet's "Where" (2026-10-14). One button opens a sheet of
   places: search, your region first, then the other, then places with no
   region; tap one and it's set. "Add a place" makes a new one for the whole
   team (savePlace). Replaces the old group dropdown, "Other", "location as
   written" and Region fields. ddPlace: a place name, HMH_NETWORK_LABEL for
   "no specific site", or '' for not set. */
let ddPlace = '';
let placeAdding = null;          // { name, region } while the add form is open
let placeEditing = null;         // { name, region } while a place's region is being changed

// The picker serves two sheets (R5, 2026-10-20): the doctor's (ddPlace,
// fDDPlace) and the provider's (ppPlace, fPPlace). placePickFor says which.
let ppPlace = '', placePickFor = 'dd';
function placePicked(){ return placePickFor === 'pp' ? ppPlace : ddPlace; }
function renderPPPlaceField(){ renderPlaceField('fPPlace', ppPlace); }
function renderDDPlaceField(){ renderPlaceField('fDDPlace', ddPlace); }
function renderPlaceField(id, ddPlace){
  const btn = document.getElementById(id);
  if(!btn) return;
  if(!ddPlace){
    btn.innerHTML = `<span class="place-field-icon is-empty">${groupIconHtml('medifind')}</span><span class="place-field-text"><b>Choose a place</b><small>Hospital, center or office</small></span><span class="place-field-chev" aria-hidden="true">›</span>`;
    return;
  }
  const r = regionOfGroup(ddPlace);
  btn.innerHTML = `<span class="place-field-icon">${groupIconHtml(groupIconKeyFor(ddPlace))}</span><span class="place-field-text"><b>${escapeHtml(ddPlace === HMH_NETWORK_LABEL ? 'Hackensack Meridian Health' : ddPlace)}</b><small>${ddPlace === HMH_NETWORK_LABEL ? 'No specific site' : r ? escapeHtml(regionName(r)) + ' region' : 'No region'}</small></span><span class="place-field-chev" aria-hidden="true">›</span>`;
}

function openPlacePicker(target){
  placePickFor = target === 'pp' ? 'pp' : 'dd';
  placeAdding = null;
  placeEditing = null;
  const q = document.getElementById('placeSearch');
  if(q) q.value = '';
  renderPlaceList();
  document.getElementById('placeOverlay').classList.add('show');
  if(q && prefersAutoFocus()) q.focus();
}
function closePlacePicker(){
  document.getElementById('placeOverlay').classList.remove('show');
  placeAdding = null;
  placeEditing = null;
}
function pickPlace(encodedName){
  const name = decodeURIComponent(encodedName);
  if(placePickFor === 'pp'){ ppPlace = name; closePlacePicker(); renderPPPlaceField(); return; }
  ddPlace = name;
  closePlacePicker();
  renderDDPlaceField();
}

function placeCount(name){
  const d = DOCTOR_DIRECTORY.filter(d => locationGroupName(d, d.hospitalLocation) === name).length;
  const v = (PROVIDERS || []).filter(p => locationGroupName(p, p.facility) === name).length;
  return [d ? `${d} doctor${d === 1 ? '' : 's'}` : '', v ? `${v} provider${v === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ');
}
function placeRowHtml(p){
  const on = p.name === placePicked();
  const sub = p.sub || placeCount(p.name);
  const row = `<button type="button" class="place-row${on ? ' is-on' : ''}" aria-pressed="${on}" onclick="pickPlace('${encGroup(p.name)}')">
      <span class="place-row-icon">${groupIconHtml(groupIconKeyFor(p.name))}</span>
      <span class="place-row-text"><b>${escapeHtml(p.label || p.name)}</b>${sub ? `<small>${escapeHtml(sub)}</small>` : ''}</span>
      ${on ? `<span class="place-row-tick" aria-hidden="true">${ICON_CHECK}</span>` : ''}
    </button>`;
  // Places the team added or that came from a doctor's record can have their
  // region set or moved (2026-11-04). The network's own sites keep the region
  // Jose gave them in HMH_LOCATIONS, so they get no pencil.
  if(p.builtIn || p.name === HMH_NETWORK_LABEL) return row;
  return `<div class="place-item">${row}<button type="button" class="place-row-edit" onclick="startEditPlace('${encGroup(p.name)}')" aria-label="Change the region of ${escapeAttr(p.name)}">${ICON_EDIT}</button></div>`;
}

function renderPlaceList(){
  const box = document.getElementById('placeList');
  if(!box) return;
  if(placeAdding){ box.innerHTML = placeAddHtml(); return; }
  if(placeEditing){ box.innerHTML = placeEditHtml(); return; }
  const q = foldText((document.getElementById('placeSearch') || {}).value || '').trim();
  const all = placeList().filter(p => !q || foldText(p.name).includes(q));
  const mine = myRegion();
  const order = mine ? [mine, ...REGIONS.map(r => r.id).filter(r => r !== mine)] : REGIONS.map(r => r.id);
  let html = '';
  if(!q) html += `<div class="place-sec">${placeRowHtml({ name: HMH_NETWORK_LABEL, label: 'No specific site', sub: 'Hackensack Meridian Health, site not known' })}</div>`;
  [...order, ''].forEach(r => {
    const list = all.filter(p => (p.region || '') === r).sort((a, b) => a.name.localeCompare(b.name));
    if(!list.length) return;
    const head = r ? `${regionName(r)}${r === mine ? ' · your region' : ''}` : 'Other places';
    html += `<div class="place-sec"><h4 class="place-sec-head">${escapeHtml(head)}</h4>${list.map(placeRowHtml).join('')}</div>`;
  });
  if(q && !all.length) html += `<p class="place-none">No place called “${escapeHtml((document.getElementById('placeSearch') || {}).value.trim())}” yet.</p>`;
  const typed = ((document.getElementById('placeSearch') || {}).value || '').trim();
  html += `<button type="button" class="place-add" onclick="startAddPlace()"><span aria-hidden="true">+</span>${typed && !all.some(p => foldText(p.name) === q) ? `Add “${escapeHtml(typed)}” as a place` : 'Add a place'}</button>`;
  box.innerHTML = html;
}

function startAddPlace(){
  const typed = ((document.getElementById('placeSearch') || {}).value || '').trim();
  placeAdding = { name: typed, region: myRegion() || '' };
  renderPlaceList();
  const inp = document.getElementById('placeAddName');
  if(inp) inp.focus();
}
function placeAddHtml(){
  const a = placeAdding;
  return `<div class="place-addform">
      <label for="placeAddName">Name</label>
      <input id="placeAddName" type="text" value="${escapeAttr(a.name)}" placeholder="e.g. Bergen Eye Associates" oninput="placeAdding.name=this.value">
      <span class="place-addlab" id="placeAddRegLab">Region</span>
      <div class="ds-mode-seg" role="radiogroup" aria-labelledby="placeAddRegLab">${REGIONS.map(r => `<button type="button" role="radio" aria-checked="${a.region === r.id}" onclick="placeAdding.region='${r.id}'; renderPlaceList()">${escapeHtml(r.name)}</button>`).join('')}</div>
      <p class="field-hint">Everyone on the team will see it. Pick its icon from the group heading afterwards.</p>
      <div class="place-addbtns">
        <button type="button" class="btn btn-ghost" onclick="placeAdding=null; renderPlaceList()">Back</button>
        <button type="button" class="btn btn-primary" onclick="addPlace()">Add place</button>
      </div>
    </div>`;
}
async function addPlace(){
  const name = normLoc(placeAdding && placeAdding.name);
  if(!name){ showToast('Type the place’s name.'); return; }
  if(!isRegion(placeAdding.region)){ showToast('Pick North or South.'); return; }
  const existing = placeList().find(p => p.name.toLowerCase() === name.toLowerCase());
  if(existing){ pickPlace(encGroup(existing.name)); return; }
  const region = placeAdding.region;
  const saving = savePlace(name, { custom: true, region });   // known locally at once
  pickPlace(encGroup(name));
  if(await saving) logActivity(`added the place ${name} (${regionName(region)})`);
}

/* A place's region, set or moved (Jose, 2026-11-04: places that came in
   from doctors' records sat under "Other places" though they were all in
   the North). The pencil on a row opens this; Save writes only that place's
   region (savePlace), for the whole team. Its doctors follow at once:
   doctorRegion() takes the place's region over one stored on the doctor.
   Not here: renaming a place (its doctors would need rewriting) and moving
   the network's own sites. docs/features/places.md. */
function startEditPlace(encodedName){
  const name = decodeURIComponent(encodedName);
  placeAdding = null;
  placeEditing = { name, region: regionOfGroup(name) };
  renderPlaceList();
}
function placeEditHtml(){
  const e = placeEditing;
  const count = placeCount(e.name);
  return `<div class="place-addform place-editform">
      <div class="place-edit-head"><span class="place-row-icon">${groupIconHtml(groupIconKeyFor(e.name))}</span><span class="place-row-text"><b>${escapeHtml(e.name)}</b>${count ? `<small>${escapeHtml(count)}</small>` : ''}</span></div>
      <span class="place-addlab" id="placeEditRegLab">Region</span>
      <div class="ds-mode-seg" role="radiogroup" aria-labelledby="placeEditRegLab">${REGIONS.map(r => `<button type="button" role="radio" aria-checked="${e.region === r.id}" onclick="placeEditing.region='${r.id}'; renderPlaceList()">${escapeHtml(r.name)}</button>`).join('')}</div>
      <p class="field-hint">For the whole team. Its doctors move to that region’s list.</p>
      <div class="place-addbtns">
        <button type="button" class="btn btn-ghost" onclick="placeEditing=null; renderPlaceList()">Back</button>
        <button type="button" class="btn btn-primary" onclick="savePlaceRegion()">Save</button>
      </div>
    </div>`;
}
async function savePlaceRegion(){
  const e = placeEditing;
  if(!e) return;
  if(!isRegion(e.region)){ showToast('Pick North or South.'); return; }
  const before = regionOfGroup(e.name);
  placeEditing = null;
  if(e.region === before){ renderPlaceList(); return; }
  const saving = savePlace(e.name, { region: e.region });   // known locally at once
  renderPlaceList();
  if(['doctor-directory', 'providers'].includes(activeCategory)) renderContent();
  if(await saving){
    logActivity(`moved the place ${e.name} to the ${regionName(e.region)} region`);
    showToast(`${e.name} is in the ${regionName(e.region)} now.`);
  }
}

/* ---------- Doctor directory: the add and edit sheet ---------- */
function openAddDoctorDirModal(){
  requireName(()=>_openAddDoctorDirModal());
}
let ddSheet = 0;   // which opening of the sheet this is: a save that answers late closes its own, not the next one
const DD_SENDING = new Map();   // doctor id -> the sheet as it was saved, until the database answers
const ddBusyKey = () => editingDoctorDirId ? 'doctor:' + editingDoctorDirId : 'doctor:new:' + ddSheet;
// Save and Delete of the doctor on the sheet: a change to another one leaves them alone.
function showDoctorSheetBusy(){
  const now = BUSY_TAPS.get(ddBusyKey()), going = now === 'Deleting\u2026';
  busyButton(document.getElementById('fDDSave'), going ? '' : now, !!now);
  busyButton(document.getElementById('fDDDelete'), going ? now : '', !!now);
}
function _openAddDoctorDirModal(){
  ddSheet++;
  editingDoctorDirId = null;
  pendingDDPhotoDataUrl = null;
  pendingDDPhotoPath = null;
  document.getElementById('doctorDirModalTitle').textContent = 'Add doctor';
  document.getElementById('fDDDelete').hidden = true;
  document.getElementById('fDDName').value = '';
  document.getElementById('fDDSpecialty').value = '';
  document.getElementById('fDDLocationDetails').value = '';
  document.getElementById('fDDPhoto').value = '';
  ddPlace = '';
  renderDDPlaceField();
  renderDDPhotoPreview();
  document.getElementById('doctorDirOverlay').classList.add('show');
  showDoctorSheetBusy();
  document.getElementById('fDDName').focus();
}

function _openEditDoctorDirModal(id, focusId){
  let d = DOCTOR_DIRECTORY.find(x=>x.id===id);
  if(!d) return;
  // Opened again before the last save answered: it shows what was saved, or the next save would put the old words back.
  if(DD_SENDING.has(id)) d = { ...d, ...DD_SENDING.get(id) };
  ddSheet++;
  editingDoctorDirId = id;
  pendingDDPhotoDataUrl = d.photo || null;
  pendingDDPhotoPath = d.photoPath || null;
  document.getElementById('doctorDirModalTitle').textContent = 'Edit doctor';
  document.getElementById('fDDDelete').hidden = false;
  document.getElementById('fDDName').value = d.name || '';
  document.getElementById('fDDSpecialty').value = d.specialty || '';
  document.getElementById('fDDLocationDetails').value = d.locationDetails || '';
  document.getElementById('fDDPhoto').value = '';
  const g = locationGroupName(d, d.hospitalLocation);
  ddPlace = g === NO_LOCATION_LABEL ? '' : g;
  renderDDPlaceField();
  renderDDPhotoPreview();
  document.getElementById('doctorDirOverlay').classList.add('show');
  showDoctorSheetBusy();
  const f = document.getElementById(focusId || 'fDDName');
  f.focus();
  if(focusId) f.scrollIntoView({ block: 'center' });
}

function closeDoctorDirModal(){
  document.getElementById('doctorDirOverlay').classList.remove('show');
  editingDoctorDirId = null;
  pendingDDPhotoDataUrl = null;
  pendingDDPhotoPath = null;
  // Opened from a doctor's page: back to that page, saved or not.
  const back = doctorPageReturnTo;
  doctorPageReturnTo = null;
  if(back) openDoctorDirDetail(back);
}

function renderDDPhotoPreview(){
  const wrap = document.getElementById('ddPhotoPreviewWrap');
  if(!wrap) return;
  if(pendingDDPhotoDataUrl){
    wrap.innerHTML = `<img class="photo-preview" src="${escapeAttr(safeSrc(pendingDDPhotoDataUrl))}" alt="Preview">`;
  } else {
    wrap.innerHTML = `<div class="photo-placeholder">${ICON_PERSON}</div>`;
  }
}

function removeDDPendingPhoto(){
  pendingDDPhotoDataUrl = null;
  pendingDDPhotoPath = null;
  document.getElementById('fDDPhoto').value = '';
  renderDDPhotoPreview();
}

// Reuses the same upload pipeline as chat attachments and provider photos —
// resized and pushed to Cloud Storage, with only a URL kept in Firestore.
async function handleDDPhotoSelect(event){
  const file = event.target.files && event.target.files[0];
  if(!file) return;
  if(!file.type.startsWith('image/')){ showToast('Please choose an image file.'); return; }

  const label = document.querySelector('label[for="fDDPhoto"]');
  const originalLabel = label ? label.textContent : '';
  if(label) label.textContent = 'Uploading…';

  try{
    const att = await readFileAsAttachment(file);
    pendingDDPhotoDataUrl = att.dataUrl;
    pendingDDPhotoPath = att.storagePath || null;
    renderDDPhotoPreview();
  }catch(err){
    showToast(uploadErrorMessage(err, 'Could not process that image.'));
  }finally{
    if(label) label.textContent = originalLabel || 'Choose photo';
    event.target.value = '';
  }
}

async function saveDoctorDirEntry(){
  const name = document.getElementById('fDDName').value.trim();
  if(!name){ showToast('Doctor\u2019s name is required.'); return; }
  // With no signal the database may not have started; the outbox needs none.
  if(!db && navigator.onLine !== false){ showToast('Not connected to the database.'); return; }
  const specialty = document.getElementById('fDDSpecialty').value.trim();
  const locationDetails = document.getElementById('fDDLocationDetails').value.trim();
  const editor = whoAmI();

  // Editing keeps the existing doc ID (so it stays the same physical
  // record even if the display name is tweaked); adding fresh derives a
  // new ID from the name so a later Doctor Prep search on the same person
  // lands on — and merges into — this same entry rather than duplicating it.
  const siteRegion = regionOfGroup(ddPlace);
  // The place decides the region. Only a doctor with no specific site keeps
  // one of their own: what they had, or for a new one the adder's.
  const keep = editingDoctorDirId ? (DOCTOR_DIRECTORY.find(d => d.id === editingDoctorDirId) || {}).region : myRegion();
  const regionField = siteRegion ? null : (isRegion(keep) ? keep : null);
  const placed = siteRegion || regionField || '';
  const id = editingDoctorDirId || doctorDirIdFor(name, placed);
  if(!id){ showToast('Could not generate an entry for that name.'); return; }
  const existing = editingDoctorDirId ? DOCTOR_DIRECTORY.find(d=>d.id===editingDoctorDirId) : DOCTOR_DIRECTORY.find(d=>d.id===id);
  // Gone from the list while the sheet was open: saving would bring back a doctor with nothing but the sheet's fields.
  // (Or a read of the list that began before they were added: it is read again, and the next tap knows.)
  if(editingDoctorDirId && !existing){ showToast('Not saved: this doctor isn\u2019t on the list right now. It\u2019s being read again: if they\u2019re still there, tap Save once more.'); loadDoctorDirectory(); return; }

  const record = {
    ...(existing || {}),
    name, specialty, locationDetails,
    // The wording Doctor Prep found stays on file while the place is unchanged;
    // a moved or new doctor's wording is the place itself, so the card never
    // shows the old building under the new heading.
    hospitalLocation: (existing && ddPlace === locationGroupName(existing, existing.hospitalLocation))
      ? (existing.hospitalLocation || '') : (ddPlace !== HMH_NETWORK_LABEL ? ddPlace : ''),
    locationGroup: ddPlace,
    region: regionField,
    photo: pendingDDPhotoDataUrl || null,
    photoPath: pendingDDPhotoPath || null,
    source: (existing && existing.source) || 'manual',
    updatedBy: editor || (existing && existing.updatedBy) || '',
    updatedAt: Date.now(),
  };

  // As they are now: the sheet may be closed, or open on another doctor, by the time the save answers.
  const sheet = ddSheet, editing = !!editingDoctorDirId, photo = pendingDDPhotoDataUrl;
  return whileBusy(ddBusyKey(), 'Saving\u2026', showDoctorSheetBusy, async () => { try{
    DD_SENDING.set(id, record);
    // Through the outbox: with no signal the save is kept on this phone and
    // sent later. If the photo was swapped out, the old file goes once the
    // save is in, so Storage doesn't keep images nothing points at.
    const oldPhoto = existing && existing.photoPath && existing.photoPath !== pendingDDPhotoPath ? [existing.photoPath] : null;
    const state = await queuedWrite(doctorSheetEntry(id, record, existing, oldPhoto, editing));
    const idx = DOCTOR_DIRECTORY.findIndex(d=>d.id===id);
    if(idx>-1){   // the tips and team terms on this phone may be newer than the sheet, which never sends them
      const { tips, notes, customTerms, ...sheetFields } = record;
      DOCTOR_DIRECTORY[idx] = { ...DOCTOR_DIRECTORY[idx], ...sheetFields, id };
    }
    else DOCTOR_DIRECTORY.push({ id, ...record });
    doctorDirToCache(DOCTOR_DIRECTORY);
    const photoChanged = photo && photo !== (existing && existing.photo);
    logActivity(editing
      ? (photoChanged ? `added a photo for ${name} in the doctor directory` : `updated the doctor directory entry for ${name}`)
      : `added ${name} to the doctor directory`);
    if(sheet === ddSheet) closeDoctorDirModal();
    if(doctorPageShows(id)) refreshDoctorDirDetail();
    successBurst();
    showToast(state === 'queued' ? queuedNotice('Doctor saved') : 'Doctor saved.');
    render();
  }catch(err){
    doctorSaveFailed(err, 'Not saved', 'Your draft is still in the form.');
  }finally{ DD_SENDING.delete(id); } });
}

// Delete lives in the doctor's sheet now (the list cards have no buttons).
// Deleted, there is no page to go back to.
async function deleteDoctorFromSheet(){
  const id = editingDoctorDirId;
  if(!id) return;
  if(!await deleteDoctorDirEntry(id)) return;
  if(doctorPageShows(id)) closeDoctorDirDetail();   // they went back to the page while it was on its way
  if(doctorPageReturnTo === id) doctorPageReturnTo = null;
  if(editingDoctorDirId === id) closeDoctorDirModal();   // also when it was closed and opened again meanwhile
}
async function deleteDoctorDirEntry(id){
  const d = DOCTOR_DIRECTORY.find(x=>x.id===id);
  if(!d) return;
  if(!confirm(`Delete "${d.name}"?`)) return;
  return whileBusy('doctor:' + id, 'Deleting\u2026', showDoctorSheetBusy, async () => { try{
    const trashId = await trashItem('doctor', d.name, d);
    if(!trashId){ showToast(TRASH_FAILED); return false; }
    await deleteDoctorDirectoryEntryRemote(id);
    // The photo stays, so a restore brings the doctor back with it.
    DOCTOR_DIRECTORY = DOCTOR_DIRECTORY.filter(x=>x.id!==id);
    logActivity(`removed ${d.name} from the doctor directory`);
    showUndoToast('Doctor deleted.', trashId);
    render();
    return true;
  }catch(err){
    showToast('Could not delete. Check your connection.');
  } });
}

/* Each source is checked independently; an old or unavailable check is not a verdict. */
(() => {
  'use strict';
  const cards = [...document.querySelectorAll('.tracker-card[id]')];
  const format = new Intl.DateTimeFormat('en-US', {timeZone:'America/New_York',year:'numeric',month:'long',day:'numeric'});
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
  const dayKey = d => {
    const p = Object.fromEntries(parts.formatToParts(d).map(x => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}`;
  };
  const displayDay = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null;
    const date = new Date(value + 'T12:00:00Z');
    return Number.isFinite(date.getTime()) ? format.format(date) : null;
  };
  const unknown = 'Current status is unverified. Check the official notice for the latest information.';
  const show = (card, value) => {
    const status = card.querySelector('.tracker-status');
    if (status) status.textContent = value;
  };
  const update = data => {
    if (!data || data.schema !== 'evolutionnews-actions-status-v1' || !data.items || typeof data.items !== 'object') throw new Error('Invalid status data');
    const current = new Date(), today = dayKey(current);
    for (const card of cards) {
      const item = data.items[card.id];
      if (!item || item.verification !== 'verified') { show(card, unknown); continue; }
      const checked = new Date(item.checked_at);
      if (!Number.isFinite(checked.getTime()) || checked.getTime() > current.getTime() + 300000 || dayKey(checked) !== today) {
        show(card, unknown + ' The last verified check was on an earlier date.'); continue;
      }
      const asof = format.format(checked);
      if (item.kind === 'comments') {
        const open = displayDay(item.opens_on), close = displayDay(item.closes_on);
        if (!open || !close || item.opens_on > item.closes_on) { show(card, unknown); continue; }
        if (today < item.opens_on) show(card, `Not yet open as of ${asof}: the notice lists a start date of ${open}. Check the official notice for changes.`);
        else if (today > item.closes_on) show(card, `Closed as of ${asof}: the last listed comment deadline was ${close}. Check the official notice for changes.`);
        else show(card, `Open as of ${asof}: the notice lists a comment deadline of ${close}. Check the official notice for submission details.`);
      } else if (item.kind === 'event') {
        const date = displayDay(item.date);
        if (!date) { show(card, unknown); continue; }
        show(card, today > item.date ? `The listed event date of ${date} has passed. Check the official notice for follow-up or changes.` : `The notice lists ${date} for this event. Confirm its current status with the agency.`);
      } else show(card, unknown);
    }
    const updated = document.getElementById('tracker-updated');
    const generated = new Date(data.generated_at);
    if (updated && Number.isFinite(generated.getTime())) {
      updated.dateTime = data.generated_at;
      updated.textContent = new Intl.DateTimeFormat('en-US', {
        timeZone:'America/New_York', year:'numeric', month:'long', day:'numeric',
        hour:'numeric', minute:'2-digit', second:'2-digit', timeZoneName:'short'
      }).format(generated);
    }
  };
  fetch('/actions/status.json', {cache:'no-store'}).then(response => {
    if (!response.ok) throw new Error('Status data unavailable');
    return response.json();
  }).then(update).catch(() => { for (const card of cards) show(card, unknown); });
})();

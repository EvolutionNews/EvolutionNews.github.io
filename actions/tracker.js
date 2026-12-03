/* Date badges are calendar guidance, not assertions about current agency status. */
(() => {
  const now = Date.now();
  // Only say a listed date has passed once it is past in every UTC time zone.
  const safelyPastDate = new Date(now - 12 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const maxAgeMs = 72 * 60 * 60 * 1000;
  document.querySelectorAll('.tracker-card[data-date][data-checked]').forEach((card) => {
    const date = card.dataset.date;
    const checked = Date.parse(card.dataset.checked);
    const status = card.querySelector('.tracker-status');
    if (!status || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(checked)) return;
    if (date < safelyPastDate) {
      status.textContent = 'Listed date has passed; check the official notice for later changes.';
    } else if (now - checked > maxAgeMs || now < checked) {
      status.textContent = 'Notice may be out of date; check the official source for current information.';
    } else {
      status.textContent = 'Listed date has not passed; confirm the current details in the official notice.';
    }
  });
})();

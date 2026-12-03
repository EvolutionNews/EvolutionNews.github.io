(() => {
  'use strict';
  const form = document.getElementById('docket-filters');
  const results = document.getElementById('docket-results');
  const cards = [...document.querySelectorAll('[data-docket]')];
  if (!form || !results || !cards.length) return;
  const search = document.getElementById('docket-search');
  const topic = document.getElementById('docket-topic');
  const source = document.getElementById('docket-source');
  const state = document.getElementById('docket-state');
  if (!search || !topic || !source || !state) return;

  const normalize = value => value.toLocaleLowerCase().normalize('NFKC').trim();
  const searchable = new Map(cards.map(card => [card, normalize(card.textContent)]));
  function update() {
    const words = normalize(search.value).split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const card of cards) {
      const text = searchable.get(card);
      const show = words.every(word => text.includes(word)) &&
        (!topic.value || card.dataset.topics.split(/\s+/).includes(topic.value)) &&
        (!source.value || card.dataset.source === source.value) &&
        (!state.value || card.dataset.state === state.value);
      card.hidden = !show;
      if (show) visible += 1;
    }
    for (const group of document.querySelectorAll('[data-filter-group]')) {
      group.hidden = !group.querySelector('[data-docket]:not([hidden])');
    }
    results.textContent = visible === 0 ? 'No dockets match these filters. Try another search or clear the filters.' :
      `Showing ${visible} of ${cards.length} ${cards.length === 1 ? 'docket' : 'dockets'}.`;
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('reset', () => setTimeout(update, 0));
  form.hidden = false;
  update();
})();

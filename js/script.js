document.addEventListener('DOMContentLoaded', function () {
  const searchInput = document.getElementById('verb-search');
  const rootsSelect = document.getElementById('roots');
  const levelSelect = document.getElementById('level-filter');
  const translationEl = document.getElementById('translation');
  const resultsMetaEl = document.getElementById('results-meta');
  const conjugationsEl = document.getElementById('conjugations');
  const verbNames = Object.keys(verbs).sort(function (a, b) {
    return a.localeCompare(b, languageConfig.locale);
  });

  let visibleVerbs = verbNames.slice();
  let currentVerb = '';

  const groupDefinitions = languageConfig.groups;
  const tenseLabels = languageConfig.labels;

  function verbLevel(verb) {
    return cefrData.verbs[verb]?.level || '';
  }

  const levelNames = { A1: 'Beginner', A2: 'Elementary', B1: 'Intermediate',
    B2: 'Upper intermediate', C1: 'Advanced', C2: 'Proficient' };
  levelSelect.innerHTML = '<option value="">All levels</option>'
    + cefrData.source.availableLevels.map(level => `<option value="${level}">${level} · ${levelNames[level]}</option>`).join('')
    + '<option value="unrated">Not rated</option>';

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalize(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function updateResultsMeta(message) {
    resultsMetaEl.textContent = message;
  }

  function renderEmptyState(message) {
    translationEl.innerHTML = `
      <div class="verb-summary-inner">
        <div>
          <p class="verb-label">No results</p>
          <h2 class="verb-name">Try another search</h2>
        </div>
        <p class="verb-meaning">${escapeHtml(message)}</p>
      </div>
    `;
    conjugationsEl.innerHTML = `
      <div class="empty-state">
        <strong>No matches.</strong> Change the level, clear the search, or try another verb.
      </div>
    `;
  }

  function renderVerb(verbName) {
    const rootVerb = verbs[verbName];
    const meaning = definitions[verbName] || 'No translation available.';

    if (!rootVerb) {
      translationEl.innerHTML = `
        <div class="verb-summary-inner">
          <div>
            <p class="verb-label">Select a verb</p>
            <h2 class="verb-name">Nothing selected</h2>
          </div>
          <p class="verb-meaning">Choose a verb from the list to see its conjugations.</p>
        </div>
      `;
      conjugationsEl.innerHTML = '<div class="empty-state">Choose a verb to see conjugations.</div>';
      updateResultsMeta('No verb selected yet.');
      return;
    }

    currentVerb = verbName;
    translationEl.innerHTML = `
      <div class="verb-summary-inner">
        <div>
          <p class="verb-label">Selected verb <span class="level-badge" title="${escapeHtml(cefrData.source.method + ' · ' + cefrData.source.name)}">${escapeHtml(verbLevel(verbName) || 'Not rated')}</span></p>
          <h2 class="verb-name">${escapeHtml(verbName)}</h2>
          <p class="level-method">${escapeHtml(cefrData.source.method)}</p>
        </div>
        <p class="verb-meaning">${escapeHtml(meaning)}</p>
      </div>
    `;

    const groupMarkup = groupDefinitions
      .map(function (group, index) {
        const rows = group.keys
          .filter(function (key) {
            return Object.prototype.hasOwnProperty.call(rootVerb, key);
          })
          .map(function (key) {
            return `
              <tr>
                <th scope="row">${escapeHtml(tenseLabels[key] || key)}</th>
                <td>${rootVerb[key].map((form, person) => {
                  const subjects = key === 'imperative' || key === 'negativeImperative'
                    ? ['tú', 'usted', 'nosotros/as', 'vosotros/as', 'ustedes']
                    : ['yo', 'tú', 'él/ella/usted', 'nosotros/as', 'vosotros/as', 'ellos/ellas/ustedes'];
                  const label = languageConfig.locale === 'es' ? subjects[person] + ' · ' : '';
                  return `<span class="verb-form" lang="${languageConfig.locale}">${escapeHtml(label + form)}</span>`;
                }).join('')}</td>
              </tr>
            `;
          })
          .join('');

        if (!rows) {
          return '';
        }

        return `
          <details class="tense-group"${index === 0 ? ' open' : ''}>
            <summary>
              <span class="tense-title">${escapeHtml(group.title)}</span>
              <span class="tense-pill">${group.keys.filter(key => Object.prototype.hasOwnProperty.call(rootVerb, key)).length}</span>
            </summary>
            <div class="tense-body">
              <div class="table-wrap">
                <table class="table">
                  <tbody>
                    ${rows}
                  </tbody>
                </table>
              </div>
            </div>
          </details>
        `;
      })
      .filter(Boolean)
      .join('');

    conjugationsEl.innerHTML = groupMarkup;
    updateResultsMeta(
      visibleVerbs.length === verbNames.length
        ? `${visibleVerbs.length} verbs`
        : `${visibleVerbs.length} ${visibleVerbs.length === 1 ? 'match' : 'matches'}`
    );
  }

  function filterVerbs() {
    const rawQuery = searchInput.value.trim();
    const query = normalize(rawQuery);

    visibleVerbs = verbNames.filter(function (verb) {
      const meaning = definitions[verb] || '';
      const chosenLevel = levelSelect.value;
      const matchesLevel = !chosenLevel || (chosenLevel === 'unrated' ? !verbLevel(verb) : verbLevel(verb) === chosenLevel);
      return matchesLevel && (
        normalize(verb).includes(query) ||
        normalize(meaning).includes(query)
      );
    });

    const exactVerb = visibleVerbs.find(verb => normalize(verb) === query);
    const nextVerb = exactVerb || (visibleVerbs.includes(currentVerb) ? currentVerb : visibleVerbs[0] || '');

    if (visibleVerbs.length === 0) {
      rootsSelect.disabled = true;
      rootsSelect.innerHTML = '<option value="">No verbs match this filter</option>';
      currentVerb = '';
      renderEmptyState(rawQuery ? `No verbs match "${rawQuery}" with these filters.` : 'No verbs match this vocabulary level.');
      updateResultsMeta('0 matches');
      return;
    }

    rootsSelect.disabled = false;
    rootsSelect.innerHTML = visibleVerbs.map(function (verb) {
      return `<option value="${escapeHtml(verb)}"${verb === nextVerb ? ' selected' : ''}>${escapeHtml(verb)} · ${escapeHtml(verbLevel(verb) || 'Not rated')}</option>`;
    }).join('');

    rootsSelect.value = nextVerb;
    renderVerb(nextVerb);
  }

  searchInput.addEventListener('input', filterVerbs);
  levelSelect.addEventListener('change', filterVerbs);

  rootsSelect.addEventListener('change', function () {
    if (!this.value) {
      return;
    }

    renderVerb(this.value);
  });

  updateResultsMeta(`${verbNames.length} verbs`);
  filterVerbs();
});

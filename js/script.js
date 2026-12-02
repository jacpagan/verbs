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
  const speakerIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Zm4 3a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg>';

  function bilingual(label) {
    const [english, ...native] = label.split(' · ');
    return `<span class="tense-english">${escapeHtml(english)}</span>${native.length ? `<span class="tense-native" lang="${languageConfig.locale}">${escapeHtml(native.join(' · '))}</span>` : ''}`;
  }

  function speakButton(index, text) {
    return `<button type="button" class="speak-form" data-voice-index="${index}" aria-label="Listen to ${escapeHtml(text)}" title="Listen">${speakerIcon}</button>`;
  }

  document.getElementById('random-verb')?.addEventListener('click', () => {
    searchInput.value = '';
    filterVerbs();
    const choices = visibleVerbs.filter(v => v !== currentVerb);
    const next = choices[Math.floor(Math.random() * choices.length)] || visibleVerbs[0];
    if (next) { rootsSelect.value = next; renderVerb(next); }
  });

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
    globalThis.VerbAudio?.clear?.();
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
          <div class="verb-heading" data-voice-row="0"><h2 class="verb-name">${escapeHtml(verbName)}</h2>${speakButton(0, verbName)}</div>
          <p class="level-method">${escapeHtml(cefrData.source.method)}</p>
        </div>
        <p class="verb-meaning">${escapeHtml(meaning)}</p>
        ${languageConfig.notes?.[verbName] ? `<p class="verb-note">${escapeHtml(languageConfig.notes[verbName])}</p>` : ''}
      </div>
    `;

    const voiceItems = [{ id: 'infinitive', display: verbName, spoken: verbName,
      context: languageConfig.locale === 'fr' ? 'Infinitive · Infinitif' : 'Infinitive · Infinitivo' }];
    const groupMarkup = groupDefinitions
      .map(function (group, index) {
        const rows = group.keys
          .filter(function (key) {
            return Object.prototype.hasOwnProperty.call(rootVerb, key);
          })
          .map(function (key) {
            const label = tenseLabels[key] || key;
            const nativeLabel = label.split(' · ').slice(1).join(' · ') || label;
            const tenseIndex = voiceItems.length;
            voiceItems.push({ id: key + ':label', display: nativeLabel + ": all forms",
              spoken: globalThis.VerbAudio?.tenseSpeech(rootVerb[key], languageConfig.locale, key, languageConfig.impersonal?.includes(verbName)) || rootVerb[key].filter(Boolean).join(". "),
              context: 'Tense · ' + label.split(' · ')[0] });
            return `
              <tr>
                <th scope="row" data-voice-row="${tenseIndex}"><div class="tense-label">${bilingual(label)}${speakButton(tenseIndex, "all forms: " + nativeLabel)}</div></th>
                <td>${rootVerb[key].map((form, person) => {
                  if (!form) return '';
                  const subjects = key === 'imperative' || key === 'negativeImperative'
                    ? ['tú', 'usted', 'nosotros/as', 'vosotros/as', 'ustedes']
                    : ['yo', 'tú', 'él/ella/usted', 'nosotros/as', 'vosotros/as', 'ellos/ellas/ustedes'];
                  const impersonal = languageConfig.impersonal?.includes(verbName);
                  const label = languageConfig.locale === 'es' ? (impersonal ? 'Impersonal' : subjects[person]) + ' · ' : '';
                  const index = voiceItems.length;
                  const spoken = globalThis.VerbAudio?.formSpeech(form, languageConfig.locale, key, person, impersonal) || form;
                  voiceItems.push({ id: key + ':' + person, display: spoken, spoken,
                    context: tenseLabels[key] || key });
                  return `<button type="button" class="verb-form form-play" data-voice-index="${index}" data-voice-row="${index}" lang="${languageConfig.locale}" aria-label="Listen to ${escapeHtml(spoken)}"><span class="form-text">${escapeHtml(label + form)}</span><span aria-hidden="true">${speakerIcon}</span></button>`;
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
              <span class="tense-title">${bilingual(group.title)}</span>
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
    globalThis.VerbAudio?.setItems?.(voiceItems, { locale: languageConfig.locale, verb: verbName });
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

const languageConfig = {
  locale: 'es',
  impersonal: ['llover', 'nevar'],
  notes: {
    llover: 'Weather sense: third-person singular, without a personal subject. Figurative personal uses are outside this table.',
    nevar: 'Weather sense: third-person singular, without a personal subject.',
    soler: 'Defective verb: the usual present and imperfect forms are shown, together with rare compound forms. Future, conditional and imperative forms are omitted.',
    haber: 'Auxiliary forms are shown here. Existential haber is impersonal: hay, había, hubo, habrá; hay is not a personal alternative to ha.',
    describir: 'Descripto is an accepted regional alternative to descrito, especially in the Río de la Plata region.',
    inscribir: 'Inscripto is an accepted regional alternative to inscrito, especially in the Río de la Plata region.',
    subscribir: 'Traditional spelling of suscribir. The simplified spelling suscribir is recommended in current usage.'
  },
  groups: [
    {
      title: 'Indicative · Indicativo',
      keys: [
        'presentIndicative',
        'preteritIndicative',
        'imperfectIndicative',
        'futureIndicative',
        'conditionalIndicative'
      ]
    },
    {
      title: 'Perfect · Tiempos compuestos',
      keys: [
        'presentPerfect',
        'preteritPerfect',
        'pastPerfect',
        'futurePerfect',
        'conditionalPerfect'
      ]
    },
    {
      title: 'Progressive · Formas progresivas',
      keys: [
        'presentContinuous',
        'preteritContinuous',
        'imperfectContinuous',
        'futureContinuous',
        'conditionalContinuous'
      ]
    },
    {
      title: 'Imperative · Imperativo',
      keys: ['imperative']
    },
    {
      title: 'Negative imperative · Imperativo negativo',
      keys: ['negativeImperative']
    },
    {
      title: 'Subjunctive · Subjuntivo',
      keys: [
        'presentSubjunctive',
        'imperfectSubjunctive',
        'imperfectSubjunctive2',
        'futureSubjunctive'
      ]
    },
    {
      title: 'Perfect subjunctive · Subjuntivo compuesto',
      keys: [
        'presentPerfectSubjunctive',
        'pastPerfectSubjunctive',
        'futurePerfectSubjunctive'
      ]
    }
  ],
  labels: {
    presentIndicative: 'Present indicative · Presente de indicativo',
    preteritIndicative: 'Preterite indicative · Pretérito perfecto simple',
    imperfectIndicative: 'Imperfect indicative · Pretérito imperfecto',
    futureIndicative: 'Future indicative · Futuro simple',
    conditionalIndicative: 'Conditional · Condicional simple',
    presentPerfect: 'Present perfect · Pretérito perfecto compuesto',
    preteritPerfect: 'Past anterior (literary) · Pretérito anterior',
    pastPerfect: 'Pluperfect · Pretérito pluscuamperfecto',
    futurePerfect: 'Future perfect · Futuro compuesto',
    conditionalPerfect: 'Conditional perfect · Condicional compuesto',
    presentContinuous: 'Present progressive · Presente progresivo',
    preteritContinuous: 'Preterite progressive · Pretérito progresivo',
    imperfectContinuous: 'Imperfect progressive · Imperfecto progresivo',
    futureContinuous: 'Future progressive · Futuro progresivo',
    conditionalContinuous: 'Conditional progressive · Condicional progresivo',
    imperative: 'Affirmative imperative · Imperativo afirmativo',
    negativeImperative: 'Negative imperative · Imperativo negativo',
    presentSubjunctive: 'Present subjunctive · Presente de subjuntivo',
    imperfectSubjunctive: 'Imperfect subjunctive (-ra) · Pretérito imperfecto de subjuntivo (-ra)',
    imperfectSubjunctive2: 'Imperfect subjunctive (-se) · Pretérito imperfecto de subjuntivo (-se)',
    futureSubjunctive: 'Future subjunctive (rare) · Futuro simple de subjuntivo',
    presentPerfectSubjunctive: 'Perfect subjunctive · Pretérito perfecto de subjuntivo',
    pastPerfectSubjunctive: 'Pluperfect subjunctive · Pretérito pluscuamperfecto de subjuntivo',
    futurePerfectSubjunctive: 'Future perfect subjunctive (rare) · Futuro compuesto de subjuntivo'
  }
};

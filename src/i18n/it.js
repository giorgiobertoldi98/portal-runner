// Italiano: the game's own text (see ./CLAUDE.md). Each world's Italian text is in its module (`strings.it`).
export default {
  title: 'The Explorer',
  loading: 'Costruendo mondi…',

  // key names as printed on Italian keyboards (the others are as in keys.js)
  keys: { shift: 'Maiusc', space: 'Spazio' },

  menu: {
    lead: 'Scopri mondi, vai a caccia di gemme, attraversa portali… ma fai attenzione a quello che ti circonda',
    start: 'Inizia la spedizione',
    settings: 'Impostazioni',
    controls: 'Comandi',
  },

  settings: {
    title: 'Impostazioni',
    general: 'Generali',
    language: 'Lingua',
    debug: 'Debug',
    debugItems: { label: 'Inizia con tutti gli oggetti', hint: 'Ogni mondo inizia con tutti gli oggetti che vi si trovano.' },
    debugGems: { label: 'Inizia con tutte le gemme', hint: 'Inizi questo mondo con tutte le gemme che servono al suo portale.' },
    applyNext: 'Le modifiche valgono dalla prossima partita.',
    done: 'Fatto',
    playWorld: 'Gioca questo mondo',
    reset: 'Ripristina i valori predefiniti',
    decrease: 'Diminuisci {name}',
    increase: 'Aumenta {name}',
    runSpeed: { label: 'Velocità base V', hint: 'La tua velocità di corsa. Il passo (V/2) e la velocità di ogni cacciatore cambiano con lei.' },
    slowPerGem: { label: 'Velocità persa per gemma', hint: 'Ogni gemma che porti toglie questa quota di V, mai sotto il {min}%. Ora: {carry}% con 1 / 2 / 3 gemme.' },
    safeRadius: { label: 'Raggio sicuro del portale', hint: 'In ogni mondo, entro questa distanza dal portale (l\'anello) i cacciatori non possono seguirti né entrare. 0 = nessuna zona sicura.' },
    lives: { label: 'Vite' },
    gemClearance: { label: 'Distanza delle gemme dalla zona sicura', hint: 'Le gemme sono nascoste almeno a questa distanza oltre il bordo della zona sicura. Se nel mondo non c\'è spazio, finiscono nel punto migliore disponibile.' },
    pace: { label: 'Andatura', hint: 'Quanto ci si muove veloci in questo mondo, come quota della velocità base V.' },
    camera: { label: 'Distanza della telecamera', hint: 'Quanto lontano ti segue la telecamera in questo mondo.' },
    gems: { label: 'Gemme necessarie', hint: 'Le gemme da portare al portale. Nel mondo ne sono nascoste esattamente altrettante.' },
  },

  units: { m: '{n} m', s: '{n} s', mps: '{n} m/s', pct: '{n}%' },

  pause: { title: 'In pausa', resume: 'Riprendi', quit: 'Torna al menu' },

  help: {
    title: 'Comandi',
    move: 'Muoviti',
    run: 'Corri',
    look: 'Guardati intorno',
    pick: 'Scorri per scegliere un oggetto',
    use: 'Raccogli o usa un oggetto',
    moveTouch: 'Lato sinistro: muoviti. Spingi fino al bordo per correre',
    lookTouch: 'Lato destro: trascina per guardarti intorno',
    useTouch: 'Tocca i pulsanti a destra per usare i tuoi oggetti',
    system: 'Pausa, audio, comandi',
  },

  end: {
    lose: 'Ti ha preso!',
    // the world is left out: Italian joins "in" to the name's article, and the card shows the world anyway
    loseText: '{hunter} ti ha preso.',
    again: 'Gioca ancora',
    menu: 'Menu',
    time: 'Tempo',
    world: 'Mondo',
    delivered: 'Gemme consegnate',
    caught: 'Catture',
    none: '—',
  },

  beyond: {
    title: 'Un mondo alle tue spalle',
    text: 'La via non è ancora tracciata…\nqualcuno ci sta ancora passando l\'inchiostro.',
  },

  rotate: {
    title: 'Questo gioco si gioca in orizzontale',
    touch: 'Gira il dispositivo in orizzontale. Se non ruota, disattiva il blocco della rotazione.',
    pc: 'Rendi la finestra più larga che alta.',
  },

  hud: {
    inPortal: 'nel portale',
    sound: 'Audio',
    pause: 'Pausa',
    help: 'Comandi',
    action: 'Azione',
    note: 'Nota',
    map: 'Mappa',
    dropGem: 'Lascia gemma',
    dropGemAria: 'Lascia una gemma',
    dropGemTitle: 'Lascia una gemma ({key:q})',
    close: 'Chiudi',
    closeItem: 'Chiudi {item}',
    calling: 'Richiamo',
    callingRadius: 'Richiamo… {r} m',
    answered: { one: '{count} gemma ha risposto · {r} m', other: '{count} gemme hanno risposto · {r} m' },
    nothingInRange: 'Niente a portata — segui la scia',
  },

  actions: { takeNote: 'Prendi la nota', takeMap: 'Prendi la mappa' },

  toast: {
    call: 'Resta immobile… e ascolta. Rispondono.',
    firstGem: 'Più pesante di quel che sembra, eh?',
    portalOpen: 'Tuffati dentro, amico mio',
    caught: { one: '{hunter} ti ha preso — ti resta {count} vita', other: '{hunter} ti ha preso — ti restano {count} vite' },
    dropped: { one: '{count} gemma caduta', other: '{count} gemme cadute' },
  },

  map: {
    you: 'Tu',
    gems: 'Gemme',
    portal: 'Portale',
    iceHole: 'Buca',
    turn: 'Gira',
    north: 'N',
    pinch: 'Pizzica', wheel: 'Rotellina', drag: 'Trascina', doubleTap: 'Doppio tocco', doubleClick: 'Doppio clic',
    zoom: 'zoom', move: 'sposta', reset: 'ripristina',
  },
};

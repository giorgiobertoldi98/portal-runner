// English: the game's own text. Each world's text is in its module (`strings`). See ./CLAUDE.md.
export default {
  title: 'The Explorer',
  loading: 'Shaping worlds…',

  menu: {
    lead: 'Discover worlds, hunt gems, jump into portals… but be careful on your way',
    start: 'Begin the expedition',
    settings: 'Settings',
    controls: 'Controls',
  },

  settings: {
    title: 'Settings',
    general: 'General',
    language: 'Language',
    debug: 'Debug',
    debugItems: { label: 'Start with all items', hint: 'Every world starts with all the items it lets you find.' },
    debugGems: { label: 'Start with all gems', hint: 'Start this world carrying every gem its portal needs.' },
    applyNext: 'Changes apply from the next run.',
    done: 'Done',
    playWorld: 'Play this world',
    reset: 'Reset to defaults',
    decrease: 'Decrease {name}',
    increase: 'Increase {name}',
    runSpeed: { label: 'Base speed V', hint: 'Your running speed. Walking (V/2) and every hunter speed scale with it.' },
    slowPerGem: { label: 'Speed lost per gem', hint: 'Each gem you carry removes this share of V, never below {min}%. Now: {carry}% with 1 / 2 / 3 gems.' },
    safeRadius: { label: 'Portal safe radius', hint: 'In every world, inside this distance from the portal (the faint ring) hunters can\'t follow you or come in. 0 = no safe zone.' },
    lives: { label: 'Lives' },
    gemClearance: { label: 'Gem distance from the safe zone', hint: 'Gems are hidden at least this far beyond the edge of the portal safe zone. If the world has no room for it, they go in the best spot available.' },
    pace: { label: 'Pace', hint: 'How fast everyone moves in this world, as a share of the base speed V.' },
    camera: { label: 'Camera distance', hint: 'How far behind you the camera follows in this world.' },
    gems: { label: 'Gems needed', hint: 'Gems to bring to the portal. Exactly this many are hidden in the world.' },
  },

  // a value with its unit
  units: { m: '{n} m', s: '{n} s', mps: '{n} m/s', pct: '{n}%' },

  pause: { title: 'Paused', resume: 'Resume', quit: 'Quit to menu' },

  // the controls card (the ? button): the main controls only, for the device in use
  help: {
    title: 'Controls',
    move: 'Move',
    run: 'Run',
    look: 'Look around',
    pick: 'Scroll to select an item',
    use: 'Collect or use an item',
    moveTouch: 'Left side: move. Push to the edge to run',
    lookTouch: 'Right side: drag to look around',
    useTouch: 'Tap the buttons on the right to use your items',
    system: 'Pause, sound, controls',
  },

  end: {
    lose: 'Caught',
    loseText: '{hunter} got you in {world}.',
    again: 'Play again',
    menu: 'Menu',
    time: 'Time',
    world: 'World',
    delivered: 'Gems delivered',
    caught: 'Caught',
    none: '—',
  },

  // the path not yet drawn: after the last world open so far (title: a world's own `leftBehind`, else this one)
  beyond: {
    title: 'A world behind you',
    text: "The way on isn't drawn yet…\nsomeone is still inking it.",
  },

  rotate: {
    title: 'This game plays sideways',
    touch: 'Turn your device to landscape. If it doesn\'t rotate, switch off rotation lock.',
    pc: 'Make the window wider than it is tall.',
  },

  hud: {
    inPortal: 'in the portal',
    sound: 'Sound',
    pause: 'Pause',
    help: 'Controls',
    action: 'Action',
    note: 'Note',
    map: 'Map',
    dropGem: 'Drop gem',
    dropGemAria: 'Drop a gem',
    dropGemTitle: 'Drop a gem ({key:q})',
    close: 'Close',
    closeItem: 'Close {item}',
    calling: 'Calling',
    callingRadius: 'Calling… {r} m',
    answered: { one: '{count} gem answered · {r} m', other: '{count} gems answered · {r} m' },
    nothingInRange: 'Nothing in range — follow the trail',
  },

  // contextual actions shared by every world (a world's own actions go in its `strings`)
  actions: { takeNote: 'Take the note', takeMap: 'Take the map' },

  toast: {
    call: 'Stand still… and listen. They answer.',
    firstGem: 'Heavier than it looks, huh?',
    portalOpen: 'Jump in, my friend',   // the first world's portal opening
    // the catch toast, joined with ' · '
    caught: { one: '{hunter} caught you — {count} life left', other: '{hunter} caught you — {count} lives left' },
    dropped: { one: '{count} gem dropped', other: '{count} gems dropped' },
  },

  map: {
    you: 'You',
    gems: 'Gems',
    portal: 'Portal',
    iceHole: 'Ice hole',
    turn: 'Turn',
    north: 'N',
    // how to use the chart: a gesture, then what it does
    pinch: 'Pinch', wheel: 'Wheel', drag: 'Drag', doubleTap: 'Double tap', doubleClick: 'Double-click',
    zoom: 'zoom', move: 'move', reset: 'reset',
  },
};

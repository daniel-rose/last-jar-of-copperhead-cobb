// PROTOTYPE. English is the default, German follows the browser.
const en = {
  title: 'The first Run', intro: 'Keep the still in the green, pour away the stinking foreshots, and don’t let anyone walk off and tell the law.',
  wood: 'Fire with wood', woodInfo: 'Free. Smokes, and you fetch logs from the forest.', gas: 'Fire with gas', gasInfo: '$80. No smoke, but the second bottle is far away and heavy.',
  keys: 'Arrows or WASD to walk, space for the big button, R for the net.', touch: 'Stick on the left. The big button always shows what to do next.', rotate: 'Turn your phone sideways',
  temp: 'Heat', smoke: 'Smoke', logs: 'Logs', gasLeft: 'Gas', jar: 'From the spout',
  none: 'nothing yet', foreshots: 'stings the nose', hearts: 'clear and sweet', tails: 'cloudy, wet dog',
  feed: 'Add log', flame: 'Flame', damp: 'Damp', net: 'Net', pour: 'Pour out', finish: 'Stop Run', whistle: 'Whistle', hold: 'Hold: dismantle',
  lookout: ['Partner: Company from the north!', 'Partner: Company from the south!'], smokeSeen: 'Someone saw your smoke!', caught: 'You’ve been spotted! Catch them!', bribed: 'They take $25 and saw nothing.', refused: 'No deal. They’re running for it!', reported: 'The law is coming. Dismantle the still!',
  poured: 'Poured out. Fresh jar.', whistleMsg: 'You whistle…', woodMsg: 'Picked up a log', stacked: 'Logs stacked', gasTaken: 'Heavy gas bottle. Walk it back.', gasSwapped: 'Fresh gas bottle connected', hidden: 'hidden',
  done: 'Run finished', escaped: 'Got away with the still', raid: 'Raid! The still is gone', water: 'Add water', steady: 'Steady heat', fs: 'Foreshots in the jar', tl: 'Tails in the jar', quality: 'Quality', litres: 'Liters', revenue: 'Worth', again: 'Again', law: 'Law in',
  mashLeft: 'Mash in pot', jars: 'Jars', badJar: 'foreshots in them!', netOn: 'Partner: Net is on. Watch the heat!', netOff: 'Partner: Net is off.', clear: 'Partner: Coast is clear.',
  stageMsg: { hearts: 'Foreshots are through! Pour them out now.', tails: 'Turning cloudy. Stop the Run!' },
  main: { feed: 'Add log', flame: 'More flame', pour: 'Pour out foreshots', finish: 'Stop the Run', damp: 'Damp the fire', net: 'Take net off', hold: 'Hold: dismantle', ok: 'All good', far: 'Go to the still', fetch: 'Fetch logs', bottle: 'Fetch gas bottle' },
  netShort: 'Net', netUp: 'Net on', netDown: 'Net off', pause: 'Pause', resume: 'Keep going',
  camp: 'Camp', day: 'Day', barrelEmpty: 'The mash barrel is empty. No mash, no Run.', barrelWorks: d => `The mash is bubbling. ${d} days to go.`, barrelReady: 'The mash is ready. Fire up the still!', firstMash: 'Your partner has already set a mash. It is ready.',
  simple: 'Simple mash', simpleInfo: 'Corn and cheap sugar. 3 days. Quality up to 75.', good: 'Fine mash', goodInfo: 'Sweet corn and malt. 4 days. Quality up to 100.', wait: d => `Wait ${d} days`, job: 'Odd job', jobInfo: 'Chop wood for the neighbor. 1 day.', sell: 'Sell for', toCamp: 'Back to camp', rebuilt: 'You scrape together a new still.'
}
const de = {
  title: 'Der erste Brand', intro: 'Halte die Distille im grünen Bereich, kipp den stinkenden Vorlauf weg und lass niemanden laufen, der dich verpfeift.',
  wood: 'Mit Holz feuern', woodInfo: 'Kostenlos. Raucht, und du holst Scheite aus dem Wald.', gas: 'Mit Gas feuern', gasInfo: '80 $. Kein Rauch, aber die zweite Flasche liegt weit weg und ist schwer.',
  keys: 'Laufen mit Pfeiltasten oder WASD, Leertaste für den großen Knopf, R für das Netz.', touch: 'Links steuern. Der große Knopf zeigt immer, was gerade dran ist.', rotate: 'Dreh dein Handy quer',
  temp: 'Hitze', smoke: 'Rauch', logs: 'Scheite', gasLeft: 'Gas', jar: 'Aus dem Rohr',
  none: 'noch nichts', foreshots: 'beißt in der Nase', hearts: 'klar und süß', tails: 'trüb, nasser Hund',
  feed: 'Nachlegen', flame: 'Flamme', damp: 'Dämpfen', net: 'Tarnnetz', pour: 'Wegkippen', finish: 'Brand beenden', whistle: 'Pfeifen', hold: 'Halten: abbauen',
  lookout: ['Partner: Besuch von Norden!', 'Partner: Besuch von Süden!'], smokeSeen: 'Jemand hat deinen Rauch gesehen!', caught: 'Du bist entdeckt! Fang sie ab!', bribed: 'Für 25 $ war da nichts.', refused: 'Kein Interesse an Geld. Läuft weiter!', reported: 'Die Polizei kommt. Bau die Distille ab!',
  poured: 'Weggekippt. Neues Glas.', whistleMsg: 'Du pfeifst …', woodMsg: 'Scheit aufgehoben', stacked: 'Scheite gestapelt', gasTaken: 'Schwere Gasflasche. Bring sie zurück.', gasSwapped: 'Neue Gasflasche angeschlossen', hidden: 'versteckt',
  done: 'Brand geschafft', escaped: 'Mit der Distille entkommen', raid: 'Razzia! Die Distille ist weg', water: 'Wasser zugeben', steady: 'Gleichmäßige Hitze', fs: 'Vorlauf im Glas', tl: 'Nachlauf im Glas', quality: 'Qualität', litres: 'Liter', revenue: 'Wert', again: 'Noch mal', law: 'Polizei in',
  mashLeft: 'Maische im Kessel', jars: 'Gläser', badJar: 'mit Vorlauf!', netOn: 'Partner: Netz ist drauf. Achte auf die Hitze!', netOff: 'Partner: Netz ist weg.', clear: 'Partner: Die Luft ist rein.',
  stageMsg: { hearts: 'Der Vorlauf ist durch! Jetzt wegkippen.', tails: 'Es wird trüb. Brand beenden!' },
  main: { feed: 'Holz nachlegen', flame: 'Mehr Flamme', pour: 'Vorlauf wegkippen', finish: 'Brand beenden', damp: 'Feuer dämpfen', net: 'Netz abnehmen', hold: 'Halten: abbauen', ok: 'Läuft', far: 'Geh zur Distille', fetch: 'Hol Holz', bottle: 'Hol die Gasflasche' },
  netShort: 'Netz', netUp: 'Tarnen', netDown: 'Netz weg', pause: 'Pause', resume: 'Weiter',
  camp: 'Lager', day: 'Tag', barrelEmpty: 'Das Maischefass ist leer. Ohne Maische kein Brand.', barrelWorks: d => `Die Maische blubbert. Noch ${d} Tage.`, barrelReady: 'Die Maische ist fertig. Heiz die Distille an!', firstMash: 'Dein Partner hat schon eine Maische angesetzt. Sie ist fertig.',
  simple: 'Einfache Maische', simpleInfo: 'Mais und billiger Zucker. 3 Tage. Qualität bis 75.', good: 'Feine Maische', goodInfo: 'Süßer Mais und Malz. 4 Tage. Qualität bis 100.', wait: d => `${d} Tage warten`, job: 'Gelegenheitsjob', jobInfo: 'Holz hacken für die Nachbarn. 1 Tag.', sell: 'Verkaufen für', toCamp: 'Zurück ins Lager', rebuilt: 'Du kratzt eine neue Distille zusammen.'
}
export const lang = (navigator.language || 'en').toLowerCase().startsWith('de') ? 'de' : 'en'
export default lang === 'de' ? de : en

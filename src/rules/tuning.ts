/** All tuning numbers. Distances are map pixels, times are seconds. */
export const tuning = {
  /** How long a day and a night together take to play. */
  daySeconds: 13 * 60,
  daysPerSeason: 7,
  /** When a new game begins, on the first day of spring. */
  startHour: 8,
  /** Hours between which it gets light, and dark. */
  dawn: [5, 7],
  dusk: [19, 21],
  walkSpeed: 66,
  /** How close to a bush the character can reach into it. */
  bushReach: 14,
  /** Longest stretch of time the rules move in one go; short enough that nobody skips over a trunk. */
  longestStep: 1 / 30,
  /** Half the width of the foot of a tree, rock or stump, which blocks the way. */
  footHalfWidth: 7,
  /** How far that foot reaches behind and in front of the line it is placed on. */
  footBehind: 6,
  footInFront: 2,
  /** How close to the middle of the creek the character gets; the water is a little narrower. */
  creekHalfWidth: 16,
  /** How close a signpost has to be to be read, and how much further it takes to lose sight of it. */
  signReach: 28,
  signLeeway: 12,
  /** Fineness of the grid on which ways are found; narrower than anything that blocks and its gaps. */
  gridCell: 8,
  /** How many points of that grid the way home looks ahead. */
  lookAhead: 6,
  /** How close the feet may come to each edge of the map. The top leaves room for head and hat. */
  edge: { left: 8, right: 8, top: 28, bottom: 2 },

  /** The ground the Still stands on, around the middle of its foot. Nobody walks through it. */
  stillFoot: { halfWidth: 43, behind: 14, inFront: 3 },
  /** The Still can be worked from inside this box, given by its middle relative to the Still and half its size. */
  stillReach: { x: -8, y: 8, halfWidth: 66, halfHeight: 26 },

  woodAtStart: 8,
  /** How many logs fit in the character's arms. */
  woodCarry: 3,
  woodReach: 11,
  /** Seconds until a picked up log is replaced. */
  woodRegrows: 28,

  logFuel: 26,
  maxFuel: 110,
  /** A log only goes on if the fire has at least this much room below maxFuel. */
  feedRoom: 8,
  /** The fire burns down by base plus fuel times perFuel every second. */
  burnDown: { base: 0.55, perFuel: 0.009 },
  /** A damped fire keeps this share of its fuel and of its smoke. */
  damped: { fuel: 0.5, smoke: 0.3 },
  /** A fire heads for this temperature: base plus fuel times perFuel. */
  fireHeat: { base: 12, perFuel: 0.92 },
  startTemperature: 8,
  /** The share of the gap to the fire's temperature closed every second. */
  heatFollows: 0.2,
  /** A fresh log smokes this much extra; it fades by so much every second. */
  freshSmoke: 0.35,
  freshSmokeFades: 0.07,
  /** A fire of more than this fuel smokes, fully at this much above it. Small fires smoke a little. */
  smokeAbove: 48,
  smokeSpan: 60,
  /** With less fuel than this the fire is out and does not smoke. */
  smokelessBelow: 2,
  faintSmoke: 0.06,
  smokeFollows: 1.5,

  /** Below this temperature nothing runs out of the Still. */
  runsAbove: 48,
  /** The range in which the heat should be held. */
  zone: [52, 74] as const,
  /** Seconds a Run takes at steady heat. */
  runSeconds: 150,
  /** How fast it runs below and above the zone, compared to inside it. */
  runsWhenCool: 0.55,
  runsWhenHot: 1.35,
  /** Scorching gathered every second, per degree above the zone. */
  scorchPerDegree: 0.01,

  /** Where the Foreshots end and the tails begin, and by how much that varies from Run to Run. */
  foreshotsEnd: 0.14,
  foreshotsSpread: 0.05,
  tailsBegin: 0.82,
  tailsSpread: 0.08,

  /** Damp the fire when it heads this far above the zone and the heat is this close below its top. */
  dampAbove: 4,
  dampWithin: 4,
  /** Feed the fire when it heads below this temperature. */
  feedBelow: 60,
  /** Fetch wood, when away from the Still, with fewer logs than this. */
  woodLow: 2,

  /** Jars a whole Mash fills without added water. */
  jars: 12,
  /** The best quality the Mash can give, from 0 to 100. */
  mashBest: 100,
  /** Quality: base, plus for the share of steady heat, minus for what is left in, scorching and wrong water. */
  quality: { base: 35, steady: 65, foreshots: 260, tails: 130, scorch: 5, water: 150 },
  /** The share of added water that tastes right, and how far off it may be without harm. */
  water: { best: 0.35, harmless: 0.05 }
}

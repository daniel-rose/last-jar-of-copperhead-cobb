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
  edge: { left: 8, right: 8, top: 28, bottom: 2 }
}

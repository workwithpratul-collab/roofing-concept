// A roof report: what was found, how soon it matters, and three honest ways to deal with it. Sample numbers.

/** @typedef {"now"|"year"|"watch"} When */
export const WHEN = { now: "Fix now", year: "This year", watch: "Can wait" };

/** @type {{id:string, title:string, when:When, text:string, later:string, cost:number}[]} */
export const FINDINGS = [
  {
    id: "chimney",
    title: "Chimney metal is gone",
    when: "now",
    text: "Someone smeared roof cement where metal should be. It has cracked, and this is where your water comes in.",
    later: "The boards under it start to rot. That adds about a day of carpentry.",
    cost: 1850,
  },
  {
    id: "valley",
    title: "Valley packed with leaves",
    when: "now",
    text: "Leaves hold water against the slates where the two slopes meet. We found damp boards below.",
    later: "It leaks into the middle of a room, usually after the rain has stopped.",
    cost: 2400,
  },
  {
    id: "pipe",
    title: "Split rubber on the vent pipe",
    when: "year",
    text: "The collar has two small splits. It is not leaking yet.",
    later: "Expect a round stain on the bathroom ceiling within a winter or two.",
    cost: 480,
  },
  {
    id: "eave",
    title: "Gutter full, moss at the edge",
    when: "watch",
    text: "The gutter overflows at one corner. The slates are still sound.",
    later: "Ice can lift the first row. Cleaning it each autumn is enough.",
    cost: 260,
  },
];
const sum = (/** @type {When[]} */ w) =>
  FINDINGS.filter((f) => w.includes(f.when)).reduce((n, f) => n + f.cost, 0);

/** @type {{id:"stop"|"sound"|"new", name:string, cost:number, text:string, lasts:string, days:string, advice?:string}[]} */
export const CHOICES = [
  {
    id: "stop",
    name: "Stop the leak",
    cost: sum(["now"]),
    text: "New copper round the chimney and a clear copper valley.",
    lasts: "Dry again, with the other two still to do",
    days: "2 days",
  },
  {
    id: "sound",
    name: "Make it sound",
    cost: sum(["now", "year", "watch"]),
    text: "All four places, in one visit.",
    lasts: "10 to 15 more years from this roof",
    days: "3 days",
    advice: "This is what we would do.",
  },
  {
    id: "new",
    name: "Start again",
    cost: 38500,
    text: "A new slate roof with copper everywhere water turns a corner.",
    lasts: "100 years or more",
    days: "7 days",
  },
];
/** @param {string} id */
export const choice = (id) => CHOICES.find((c) => c.id === id) ?? CHOICES[1];

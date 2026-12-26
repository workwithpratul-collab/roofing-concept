/** The four places a leak usually starts: what we find there, and what we leave behind. */
export const SPOTS = [
  {
    id: "chimney",
    short: "chimney",
    title: "The chimney",
    bad: "Roof cement smeared where metal should be. It cracks in a few winters and water follows the brick inside.",
    good: "Copper stepped up the brick, one piece for every course of slate, each one covered by the next.",
  },
  {
    id: "valley",
    short: "valley",
    title: "The valley",
    bad: "Two slopes empty into one line. Packed leaves hold the water there until it finds a way under.",
    good: "A clear copper channel, wide enough for the heaviest rain, with slates trimmed back on both sides.",
  },
  {
    id: "pipe",
    short: "vent pipe",
    title: "The vent pipe",
    bad: "A rubber collar around a plastic pipe. Sun splits the rubber long before the roof wears out.",
    good: "A copper boot that turns down inside the pipe. There is no rubber left to split.",
  },
  {
    id: "eave",
    short: "eave",
    title: "The eave",
    bad: "A full gutter. Water backs up under the first course and moss lifts the slates.",
    good: "A clean half-round gutter, with a copper edge that throws every drop into it.",
  },
];

/** The order of a good roof, with the moment in the film where each step is finished. */
export const STEPS = [
  {
    t: 0.0,
    title: "Rafters",
    text: "We look at the frame first. Anything soft is replaced before it is covered.",
  },
  { t: 0.95, title: "Boards", text: "Solid boards, so every nail has wood to hold on to." },
  {
    t: 1.95,
    title: "Ice barrier",
    text: "A sticky sheet along the eave, where melting snow backs up in winter.",
  },
  {
    t: 2.95,
    title: "Metal edge",
    text: "Copper along the eave and up the side. Water leaves the roof here and nowhere else.",
  },
  {
    t: 3.95,
    title: "Underlayment",
    text: "A second roof under the roof. Each sheet laps the one below.",
  },
  {
    t: 4.62,
    title: "Chalk lines",
    text: "A line for every course, snapped straight across. This is where the red comes from.",
  },
  {
    t: 7.0,
    title: "Slates",
    text: "Laid from the eave up, two copper nails each, every joint covered by the slate above.",
  },
];

/** @type {{id:"slate"|"shingle"|"cedar"|"seam", name:string, line:string, years:string, price:string, weight:string}[]} */
export const ROOFS = [
  {
    id: "slate",
    name: "Slate",
    line: "Stone, split by hand. It outlives the people who choose it.",
    years: "100 years or more",
    price: "$15 to $30",
    weight: "Heavy. We check the frame first.",
  },
  {
    id: "seam",
    name: "Standing seam",
    line: "Long metal sheets with no nails showing. Snow slides straight off.",
    years: "40 to 60 years",
    price: "$9 to $16",
    weight: "Light. Fine on almost any house.",
  },
  {
    id: "cedar",
    name: "Cedar shake",
    line: "Split wood that turns silver in a few seasons. It needs air and care.",
    years: "About 30 years",
    price: "$8 to $15",
    weight: "Light. Ask your insurer about fire rules.",
  },
  {
    id: "shingle",
    name: "Shingle",
    line: "Two layers of asphalt, laid in a day or two. The sensible choice for most homes.",
    years: "25 to 30 years",
    price: "$4 to $8.50",
    weight: "Medium. Fine on most houses.",
  },
];

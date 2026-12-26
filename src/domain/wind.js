// What a wind speed means for a roof, from the Beaufort scale as the US National Weather Service prints it.

/** @type {{from:number, name:string, effect:string, look:string}[]} */
export const WINDS = [
  {
    from: 10,
    name: "Breeze",
    effect: "Leaves and small twigs keep moving.",
    look: "Nothing to check.",
  },
  {
    from: 19,
    name: "Fresh breeze",
    effect: "Small trees begin to sway.",
    look: "Nothing to check on a sound roof.",
  },
  {
    from: 32,
    name: "Near gale",
    effect: "Whole trees are in motion.",
    look: "Clear gutters after it passes. Leaves and twigs collect in valleys.",
  },
  {
    from: 39,
    name: "Gale",
    effect: "Twigs and small branches break off.",
    look: "Look for branches on the roof and granules at the downspouts.",
  },
  {
    from: 47,
    name: "Strong gale",
    effect: "Chimney covers, shingles and slates start to come off.",
    look: "Walk round the house. Pieces on the lawn mean gaps on the roof.",
  },
  {
    from: 55,
    name: "Storm",
    effect: "Considerable damage, especially on roofs.",
    look: "Have it checked, even if nothing drips yet. Lifted shingles can settle back and still leak.",
  },
  {
    from: 64,
    name: "Violent storm",
    effect: "Damage is widespread.",
    look: "Stay off the roof. Call us, then call your insurer.",
  },
];
/** @param {number} mph */
export const windAt = (mph) => WINDS.findLast((w) => mph >= w.from) ?? WINDS[0];

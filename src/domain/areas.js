// The sample service area. Miles are from the yard; x and y place each town on the drawn map.
/** @type {{name:string, miles:number, x:number, y:number, roofs:string}[]} */
export const TOWNS = [
  {
    name: "Alder Falls",
    miles: 0,
    x: 50,
    y: 54,
    roofs: "Mill houses with slate on steep pitches. Our yard is here.",
  },
  {
    name: "West Barrow",
    miles: 7,
    x: 31,
    y: 44,
    roofs: "Farmhouses with long, simple roofs. Mostly shingle and standing seam.",
  },
  {
    name: "Quarry Hill",
    miles: 9,
    x: 62,
    y: 30,
    roofs: "Old slate from the hill itself. We match it piece by piece.",
  },
  {
    name: "Millbrook Green",
    miles: 12,
    x: 76,
    y: 43,
    roofs: "Capes and colonials from the 1950s. Ice dams are common on the north side.",
  },
  {
    name: "Saint Agnes",
    miles: 15,
    x: 43,
    y: 78,
    roofs: "Cedar shakes near the water, where wind matters most.",
  },
  {
    name: "Tanner's Cross",
    miles: 18,
    x: 18,
    y: 66,
    roofs: "Low ranch roofs. Pitch decides the material here.",
  },
  {
    name: "High Pasture",
    miles: 21,
    x: 82,
    y: 20,
    roofs: "Snow stays until April. We use extra ice barrier.",
  },
  {
    name: "Lower Fenwick",
    miles: 24,
    x: 88,
    y: 89,
    roofs: "Newer homes with shingle roofs coming up to their first replacement.",
  },
];
export const REACH = 25;
/** @param {string} typed */
export const findTown = (typed) => {
  const q = typed.trim().toLowerCase();
  return q.length < 2 ? undefined : TOWNS.find((t) => t.name.toLowerCase().includes(q));
};

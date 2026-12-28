// Turns a phone photo of several megabytes into a small JPEG, without sending it anywhere.
const SIDE = 720;

/** @param {File} file @returns {Promise<string>} a data address, or "" when it is not a picture we can read */
export async function shrink(file) {
  if (!file.type.startsWith("image/")) return "";
  try {
    const pic = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, SIDE / Math.max(pic.width, pic.height));
    const c = document.createElement("canvas");
    c.width = Math.round(pic.width * k);
    c.height = Math.round(pic.height * k);
    c.getContext("2d")?.drawImage(pic, 0, 0, c.width, c.height);
    pic.close();
    return c.toDataURL("image/jpeg", 0.7);
  } catch {
    return "";
  }
}

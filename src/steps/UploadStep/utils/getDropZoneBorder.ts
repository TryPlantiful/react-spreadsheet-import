// A dashed border with longer dashes than CSS `border-style: dashed` draws
export const getDropZoneBorder = (color: string) => {
  const dashes = (angle: number) =>
    `repeating-linear-gradient(${angle}deg, ${color}, ${color} 10px, transparent 10px, transparent 20px, ${color} 20px)`
  return {
    bgImage: [0, 90, 180, 270].map(dashes).join(", "),
    backgroundSize: "2px 100%, 100% 2px, 2px 100% , 100% 2px",
    backgroundPosition: "0 0, 0 0, 100% 0, 0 100%",
    backgroundRepeat: "no-repeat",
    borderRadius: "4px",
  }
}

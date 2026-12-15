/** The outline of the flower: eight petals around its middle. */
export const PETALS = Array.from({ length: 8 }, (_, index) => {
  const at = (turn: number, reach: number) => {
    const angle = (index * Math.PI) / 4 + turn;
    return `${(Math.sin(angle) * reach).toFixed(2)} ${(-Math.cos(angle) * reach).toFixed(2)}`;
  };
  return `${index === 0 ? "M" : "L"} ${at(-0.39, 6.4)} C ${at(-0.36, 13.6)} ${at(0.36, 13.6)} ${at(0.39, 6.4)}`;
}).join(" ");

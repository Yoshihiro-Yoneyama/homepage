const darkest = "#1b1c4a";

export const palette = {
  background: "#262865",
  raised: "#323270",
  codeBackground: darkest,
  line: "#3f408a",
  text: "#fafafa",
  muted: "#a9aacc",
  accent: "#9ddfd3",
  heading: "#fec93b",
  trace: "#4c4c6c",
  grid: "#2d2e6c",
  drawing: { axis: "#4c4c8c", furniture: "#6b6ca8", wall: "#e8e9f5", roomText: "#c9cae6", shadow: darkest },
  book: {
    mint: "#9ddfd3",
    sky: "#8fb8ff",
    coral: "#f0a3a8",
    lilac: "#c6b4f3",
    sand: "#e3d3a6",
    paper: "#e8e9f5",
  },
} as const;

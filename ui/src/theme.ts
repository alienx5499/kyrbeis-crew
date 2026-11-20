export const limestone = "#e4e5e3";
export const ink = "#14161c";
export const amber = "#d98e04";
export const scarRed = "#b3261e";
export const intactGreen = "#2f7d4f";

/** Tones on the ink band, which stays dark in both host themes. */
export const night = { text: limestone, muted: "#a9adb5", amber: "#e0a43a", green: "#7fc79a", red: "#f0857a" };

/** The three result tones for cards and strip cells on the host surface. */
export const toneColor = { green: intactGreen, amber, red: scarRed } as const;

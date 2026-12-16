import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      screens: {
        // Devices with a real hover (mouse/trackpad). Use for hide-until-hover
        // controls so they stay visible on touchscreens.
        "can-hover": { raw: "(hover: hover)" },
      },
      fontFamily: {
        // `font-geist-mono` — labels, badges, counts, dates (spec §7)
        "geist-mono": ["var(--font-geist-mono)", "ui-monospace", "monospace"],
        hand: ["var(--font-hand)", "cursive"],
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
        "geist-sans": ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // NYX design tokens: black and white. Red is only for errors and overdue dates.
        nyx: {
          bg: "#FFFFFF",
          card: "#ECEAE6",
          "card-alt": "#F0EEEB",
          menu: "#FAFAF9",
          border: "#DAD7D1",
          ink: "#0A0A0A", // primary actions, focus rings, links
          text: "#0A0A0A",
          muted: "#4F4E4B",
          danger: "#C42B1C",
          // Grey ramp for user-picked tints (note colours, avatars).
          "tone-1": "#E4E1DC",
          "tone-2": "#D5D2CC",
          "tone-3": "#B8B5AE",
          // Sticky-note paper, the one place the app uses colour.
          "sticky-yellow": "#FDF08A",
          "sticky-pink": "#FFC6DD",
          "sticky-green": "#CDEFB0",
          "sticky-blue": "#BFE3F8",
        },
      },
    },
  },
  plugins: [],
};
export default config;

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
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
        "geist-sans": ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // NYX design tokens: black and white. Red is only for errors and overdue dates.
        nyx: {
          bg: "#F8F6F1", // paper; the grain lives on <body> in globals.css
          card: "#EEEBE3",
          "card-alt": "#F2F0EA",
          menu: "#FBFAF7",
          border: "#DBD7CC",
          ink: "#0A0A0A", // primary actions, focus rings, links
          text: "#0A0A0A",
          muted: "#5E5E59",
          danger: "#C42B1C",
          // Grey ramp for user-picked tints (note colours, avatars).
          "tone-1": "#E5E1D7",
          "tone-2": "#D6D2C6",
          "tone-3": "#B9B4A7",
        },
      },
    },
  },
  plugins: [],
};
export default config;

export const FACTION_COLORS = {
    KIN: {
        border: "#3B82F6",      // blue-500 — noble, disciplined
        accent: "#60A5FA",
    },
    LORDS: {
        border: "#EF4444",      // red-500 — greed, power, passion
        accent: "#F87171",
    },
    NECROPHAGES: {
        border: "#8BC34A",      // toxic green — closer to the Necrophage title treatment
        accent: "#A4D168",
    },
    ASPECTS: {
        border: "#8B5CF6",      // violet-500 — mystical, crystalline
        accent: "#A78BFA",
    },
    TAHUK: {
        border: "#06B6D4",      // cyan-500 — scientific, clean, precise
        accent: "#22D3EE",
    },

    MINOR: {
        border: "#ff7f32", // Endless Workshop accent — shared minor-faction identity
        accent: "#ffb27a",
    },

    PLACEHOLDER: {
        border: "#c15512",      // amber-600 — rich tone
        accent: "#ffa100",      // amber-400 — warm highlight
    },
} as const;

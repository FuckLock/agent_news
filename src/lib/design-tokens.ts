export const designTokens = {
  colors: {
    bg: "#F7F8FA",
    border: "#DDE3EA",
    borderStrong: "#C9D2DD",
    brand: "#2563EB",
    brandSoft: "#EAF1FF",
    cyan: "#0891B2",
    cyanSoft: "#E6F7FB",
    danger: "#B42318",
    dangerSoft: "#FDECEC",
    neutralSoft: "#EDF1F5",
    sidebar: "#EEF2F6",
    success: "#15803D",
    successSoft: "#EAF7EE",
    surface: "#FFFFFF",
    surfaceAlt: "#F2F4F7",
    textMuted: "#7A8794",
    textPrimary: "#15202B",
    textSecondary: "#52616F",
    violet: "#6D28D9",
    violetSoft: "#F1EAFF",
    warning: "#B45309",
    warningSoft: "#FFF4E5",
  },
  fonts: {
    ui: "Inter, ui-sans-serif, system-ui, sans-serif",
    data: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
  radius: {
    sm: 4,
    md: 6,
    lg: 8,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    "2xl": 32,
  },
  layout: {
    sidebarWidth: 248,
    topbarHeight: 72,
    rightPanelWidth: 420,
    bodyPadding: 24,
  },
} as const;

export type Cycle = "now" | "oneToThree" | "threeToTwelve" | "long";
export type Risk = "low" | "medium" | "high";
export type Confidence = "low" | "medium" | "high";
export type SourceKind = "official" | "media" | "manual" | "data";
export type EvidenceKind = "news" | "primary" | "data" | "priceMissing";

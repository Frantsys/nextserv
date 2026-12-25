

export const colors = {
  background: {
    DEFAULT: "#ffffff",
    80: "#F8FAFCCC", // 80%
    60: "#F8FAFC99", // 60%
    40: "#F8FAFC66", // 40%
    20: "#F8FAFC33", // 20%
  },
  foreground: {
    DEFAULT: "#1E293B",
    80: "#1E293BCC",
    60: "#1E293B99",
    40: "#1E293B66",
    20: "#1E293B33",
  },
  primary: {
    DEFAULT: "#2563EB",
    80: "#2563EBCC",
    60: "#2563EB99",
    40: "#2563EB66",
    20: "#2563EB33",
  },
  primary_foreground: {
    DEFAULT: "#e7eff8",
    80: "#e7eff8cc",
    60: "#e7eff899",
    40: "#e7eff866",
    20: "#e7eff833",
  },
  secondary: {
    DEFAULT: "#0D9488",
    80: "#0D9488CC",
    60: "#0D948899",
    40: "#0D948866",
    20: "#0D948833",
  },
  muted: {
    DEFAULT: "#f5f5f5",
    80: "#f5f5f5cc",
    60: "#f5f5f599",
    40: "#f5f5f566",
    20: "#f5f5f533",
  },
  muted_foreground: {
    DEFAULT: "#56657B",
    80: "#56657Bcc",
    60: "#56657B99",
    40: "#56657B66",
    20: "#56657B33",
  },
  accent: {
    DEFAULT: "#f5f5f5",
    80: "#f5f5f5cc",
    60: "#f5f5f599",
    40: "#f5f5f566",
    20: "#f5f5f533",
  },
  accent_foreground: {
    DEFAULT: "#171717",
    80: "#171717cc",
    60: "#17171799",
    40: "#17171766",
    20: "#17171733",
  },
  destructive: {
    DEFAULT: "#DC2626",
    80: "#DC2626CC",
    60: "#DC262699",
    40: "#DC262666",
    20: "#DC262633",
  },
  border: {
    DEFAULT: "#64748B", // campo, chip e botão contornado (3:1)
    80: "#E2E8F0", // card e divisor, decorativa
  },
  green_accent: {
    DEFAULT: "#16A34A",
    80: "#16A34ACC",
    60: "#16A34A99",
    40: "#16A34A66",
    20: "#16A34A33",
  },
  pending_accent: {
    DEFAULT: "#D97706",
    80: "#D97706CC",
    60: "#D9770699",
    40: "#D9770666",
    20: "#D9770633",
  },
  unavailable_accent: {
    DEFAULT: "#94A3B8",
    80: "#94A3B8CC",
    60: "#94A3B899",
    40: "#94A3B866",
    20: "#94A3B833",
  },
  white: {
    DEFAULT: "#ffffff",
    80: "#ffffffCC",
    60: "#ffffff99",
    40: "#ffffff66",
    20: "#ffffff33",
  },
  shadow: {
    DEFAULT: "#000000",
    80: "#000000CC",
    60: "#00000099",
    40: "#00000066",
    20: "#00000033",
  },
  subtle_foreground: {
    DEFAULT: "#56657B",
    80: "#56657BCC",
    60: "#56657B99",
    40: "#56657B66",
    20: "#56657B33",
  },
  secondary_text: {
    DEFAULT: "#0F766E",
    80: "#0F766ECC",
    60: "#0F766E99",
    40: "#0F766E66",
    20: "#0F766E33",
  },
  primary_soft: {
    DEFAULT: "#DBE4FB",
    80: "#DBE4FBCC",
    60: "#DBE4FB99",
    40: "#DBE4FB66",
    20: "#DBE4FB33",
  },
  badge: {
    DEFAULT: "#C9D7FB",
    80: "#C9D7FBCC",
    60: "#C9D7FB99",
    40: "#C9D7FB66",
    20: "#C9D7FB33",
  },
  badge_foreground: {
    DEFAULT: "#1D4ED8",
    80: "#1D4ED8CC",
    60: "#1D4ED899",
    40: "#1D4ED866",
    20: "#1D4ED833",
  },
  rating: {
    DEFAULT: "#D97706",
    80: "#D97706CC",
    60: "#D9770699",
    40: "#D9770666",
    20: "#D9770633",
  },
  selected: {
    DEFAULT: "#E5E7EB",
    80: "#E5E7EBCC",
    60: "#E5E7EB99",
    40: "#E5E7EB66",
    20: "#E5E7EB33",
  },
  page: { DEFAULT: "#F8FAFC" },
  transparent: { DEFAULT: "transparent" },
  ripple: { light: "rgba(255, 255, 255, 0.3)", dark: "rgba(0, 0, 0, 0.1)" },
}

export const shadows = {
  card: "0 2px 8px rgba(0, 0, 0, 0.04)",
  sheet: "0 -2px 12px rgba(0, 0, 0, 0.06)",
  float: "0 4px 16px rgba(0, 0, 0, 0.08)",
  glow: "0 4px 12px rgba(37, 99, 235, 0.25)",
  focus: "0 0 0 2px #ffffff, 0 0 0 4px #2563EB",
} as const;

export const constants = {
  radius: 32,
}

export const fonts = { 
    sans: { 
        regular: 'DMSans_400Regular', 
        medium: 'DMSans_500Medium', 
        bold: 'DMSans_700Bold', 
    }, 
    heading: { 
        regular: 'Manrope_400Regular', 
        semiBold: 'Manrope_600SemiBold', 
        bold: 'Manrope_700Bold', 
        extraBold: 'Manrope_800ExtraBold', 
    }, 
} as const;


type TextSpec = { fontFamily: string; fontSize: number; lineHeight: number };

const sans = (weight: keyof typeof fonts.sans, fontSize: number, lineHeight: number): TextSpec =>
  ({ fontFamily: fonts.sans[weight], fontSize, lineHeight });
const heading = (weight: keyof typeof fonts.heading, fontSize: number, lineHeight: number): TextSpec =>
  ({ fontFamily: fonts.heading[weight], fontSize, lineHeight });

const common = {
  body: sans("regular", 16, 24),
  bodySm: sans("regular", 14, 20),
  label: sans("medium", 14, 20),
  button: sans("medium", 16, 24),
  micro: sans("medium", 12, 16),
};

export const typography = {
  mobile: {
    ...common,
    display: heading("bold", 32, 40),
    h1: heading("bold", 24, 32),
    h2: heading("semiBold", 20, 28),
    h3: sans("bold", 16, 24),
    brand: heading("semiBold", 32, 40),
  },
  desktop: {
    ...common,
    display: heading("bold", 48, 56),
    h1: heading("bold", 32, 40),
    h2: heading("semiBold", 24, 32),
    h3: sans("bold", 18, 24),
    brand: heading("semiBold", 40, 48),
  },
};


export const assets = {
  logo: require("@/assets/nextserv/logo.svg"),
  google: require("@/assets/nextserv/google.svg"),
  entryBackground: require("@/assets/nextserv/entry-background.svg"),
} as const;

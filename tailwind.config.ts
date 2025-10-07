/** @type {import('tailwindcss').Config} */
import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
  	extend: {
		fontFamily: {
			
			satoshi:['Satoshi-Bold', 'sans-serif'],
			
		  },
		colors: {
            gred:"#B4413C",
			ggreen:"#3CB468",
			gmid:"#8D9191",
			gblack:"#191A1A",
			ggray:"#2D2F2F",
			gvio:"#4B32C6",
			gblue:"#3C69B4",


			background: '#191A1A',
			foreground: '#E8E8E',
			card: {
			  DEFAULT: '#202222',
			  foreground: '#E8E8E6'
			},
			popover: {
			  DEFAULT: '#E8E8E6',
			  foreground: '#0a0a0a'
			},
			primary: {
			  DEFAULT: '#E8E8E6', // Blue-600 actionbutton
			  foreground: '#0a0a0a'
			},
			secondary: {
			  DEFAULT: '#111111', // Slate-100 
			  foreground: '#E8E8E6'  // Slate-700
			},
			muted: {
			  DEFAULT: '#191A1A', // Slate-50 icons
			  foreground: '#8D8E91' // Slate-500
			},
			accent: {
			  DEFAULT: '#3D3F40', // Blue-500
			  foreground: '#ffffff'
			},
			destructive: {
			  DEFAULT: '#ef4444', // Red-500
			  foreground: '#E8E8E6'
			},
			border: '#3D3F40', // Slate-200 divborder
			input: '#3D3F40',  // Slate-200 sub div border
			ring: '#1d4ed8',   // Blue-600
			chart: {
			  '1': '#3b82f6', // Blue-500
			  '2': '#10b981', // Emerald-500
			  '3': '#8b5cf6', // Violet-500
			  '4': '#f59e0b', // Amber-500
			  '5': '#ef4444'  // Red-500
			},
			sidebar: {
			  DEFAULT: '#f8fafc', // Slate-50
			  foreground: '#475569', // Slate-600
			  primary: '#1d4ed8',    // Blue-600
			  'primary-foreground': '#E8E8E6',
			  accent: '#f1f5f9',     // Slate-100
			  'accent-foreground': '#334155', // Slate-700
			  border: '#e2e8f0',     // Slate-200
			  ring: '#1d4ed8'        // Blue-600
			}
		  },





      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;

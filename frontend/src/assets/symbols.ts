// Placeholder symbols drawn after the icons in "Fodpleje – fra interesse til profession".
// Replace each value with the content of the matching SVG file from MM when it arrives.
// Keys are SymbolType.icon. Use "currentColor" for strokes/fills so SymbolIcon can colour them.
export const symbolSvgs: Record<string, string> = {
	"hard-hud":
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17"/><path d="M3.50 4.80L4.80 3.50M3.50 7.40L7.40 3.50M3.50 10.00L10.00 3.50M3.50 12.60L12.60 3.50M3.50 15.20L15.20 3.50M3.50 17.80L17.80 3.50M3.50 20.40L20.40 3.50M6.00 20.50L20.50 6.00M8.60 20.50L20.50 8.60M11.20 20.50L20.50 11.20M13.80 20.50L20.50 13.80M16.40 20.50L20.50 16.40M19.00 20.50L20.50 19.00" stroke-width="1"/></svg>',
	"hard-ligtorn":
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17"/><path d="M3.5 3.5 12 13l8.5-9.5"/><path d="M4.02 4.08L4.60 3.50M5.06 5.24L6.80 3.50M6.10 6.40L9.00 3.50M7.14 7.56L11.20 3.50M8.17 8.72L13.40 3.50M9.21 9.89L15.60 3.50M10.25 11.05L17.80 3.50M11.29 12.21L20.00 3.50" stroke-width="1"/></svg>',
	"bloed-ligtorn":
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17"/><path d="M3.5 3.5 12 13l8.5-9.5"/></svg>',
	"ligtorn-kar":
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17"/><path d="M3.5 3.5 12 13l8.5-9.5"/><path d="M3.5 9h2M3.5 14h2M18.5 9h2M18.5 14h2M7 20.5v-2M12 20.5v-2M17 20.5v-2" stroke-width="1.2"/></svg>',
	"ligtorn-nerve":
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17"/><path d="M3.5 3.5 12 13l8.5-9.5"/><circle cx="6.5" cy="13" r="1" fill="currentColor" stroke="none"/><circle cx="17.5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="17.5" r="1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="17" r="1" fill="currentColor" stroke="none"/></svg>',
	maceration:
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17"/><path d="M3.5 9.5q2.83-3.2 5.67 0t5.66 0 5.67 0"/></svg>',
	revne:
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17"/><path d="M8.5 3.5v4.5"/></svg>',
	saar: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M3.5 3.5v17h17v-17"/><path d="M3.5 3.5a8.5 8.5 0 0 0 17 0"/></svg>',
	fodvorte:
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17"/><circle cx="12" cy="6.3" r="2.3"/></svg>',
	hudsvamp:
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M3.5 4.5v16h17v-16"/><path d="M3.5 4.5q2.83-3 5.67 0t5.66 0 5.67 0"/></svg>',
	arvaev:
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17"/><path d="M3.5 12h17M8 9.5v5M12 9.5v5M16 9.5v5"/></svg>',
	haematom:
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17"/><path d="M3.5 3.5a8.5 8.5 0 0 0 17 0z" fill="currentColor"/></svg>',
	amputation:
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17"/><path d="M3.5 3.5l17 17M20.5 3.5l-17 17"/></svg>',
	"fortykket-negl":
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.95 9.33L9.33 3.95M3.52 12.36L12.36 3.52M3.91 14.57L14.57 3.91M4.72 16.36L16.36 4.72M5.84 17.84L17.84 5.84M7.25 19.03L19.03 7.25M8.96 19.92L19.92 8.96M11.04 20.44L20.44 11.04M13.79 20.29L20.29 13.79" stroke-width="1"/></svg>',
	neglesvamp:
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M2.5 8c0 11 19 11 19 0"/><path d="M2.5 8q3.8-4.5 6.5 0t3 2.2 3-2.2 6.5 0"/></svg>',
	"nedgroet-negl":
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5c1 5 2.5 9.5 7.6 12.3"/></svg>',
	negleloesning:
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/></svg>',
	indadrullet:
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M16.6 8.6a5.4 5.4 0 1 0 .4 6.2"/></svg>',
	"negl-haematom":
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M5.1 7a8.5 8.5 0 0 1 13.8 0z" fill="currentColor"/></svg>',
	infektion:
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M3.5 11.5v9h17v-9"/><ellipse cx="12" cy="10" rx="8.5" ry="6"/><path d="M3.61 9.10L7.98 4.72M3.69 11.21L10.85 4.06M4.42 12.69L13.06 4.05M5.48 13.83L14.93 4.38M6.78 14.73L16.56 4.95M8.31 15.39L17.97 5.73M10.07 15.83L19.14 6.77M12.11 15.99L20.03 8.07M14.61 15.70L20.48 9.82" stroke-width="1"/></svg>',
	smerte:
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M14.5 2 7.5 13h4.5L9 22l8-12.5h-4.5z"/></svg>',
};

export const fallbackSymbolSvg =
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3.5" y="3.5" width="17" height="17" stroke-dasharray="3 2"/></svg>';

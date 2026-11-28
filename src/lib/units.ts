// Canonical unit strings stored in DB (German); shown with their English names.
export const SUPPLEMENT_UNITS = ['Stück', 'g', 'ml', 'Tablette', 'Kapsel'];

const NAMES: Record<string, string> = {
	'Kapsel': 'Capsule',
	'Tablette': 'Tablet',
	'Stück': 'Piece',
	'Portion': 'Serving',
};

export function displayUnit(unit: string): string {
	return NAMES[unit] ?? unit;
}

const SHORT: Record<string, string> = {
	'Kapsel': 'Cap.',
	'Tablette': 'Tab.',
	'Stück': 'pc.',
	'Portion': 'srv.',
};

export function shortUnit(unit: string): string {
	return SHORT[unit] ?? unit;
}

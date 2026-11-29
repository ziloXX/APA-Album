// Shared for the current visit; no account or persistent data is changed.
let quality = 'auto';
export function getVisualQuality() { return quality; }
export function setVisualQuality(value) {
  if (['auto', 'low', 'flat'].includes(value)) quality = value;
}

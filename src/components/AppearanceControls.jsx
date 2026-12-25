const ACCENT_PALETTES = [
  { id: 'indigo', label: 'Indigo', color: '#4f46e5' },
  { id: 'blue', label: 'Blue', color: '#2563eb' },
  { id: 'emerald', label: 'Emerald', color: '#047857' },
  { id: 'rose', label: 'Rose', color: '#be123c' },
  { id: 'amber', label: 'Amber', color: '#b45309' },
];

const AppearanceControls = ({ theme, onThemeChange, accent, onAccentChange }) => (
  <details className="relative shrink-0">
    <summary aria-label="Appearance settings" className="theme-control flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl border px-3 text-[13px] font-semibold transition">
      <span aria-hidden="true">◐</span>
      <span className="hidden sm:inline">Appearance</span>
    </summary>
    <div className="theme-surface absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border p-4 shadow-xl">
      <fieldset>
        <legend className="theme-text-secondary mb-2 text-xs font-bold">Color mode</legend>
        <div className="grid grid-cols-2 gap-2">
          {['light', 'dark'].map((option) => (
            <button
              aria-pressed={theme === option}
              className={`theme-option min-h-11 rounded-lg border px-3 text-xs font-semibold capitalize transition ${theme === option ? 'theme-option-active' : ''}`}
              key={option}
              onClick={() => onThemeChange(option)}
              type="button"
            >
              {option === 'light' ? '☀ Light' : '☾ Dark'}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="theme-text-secondary mb-2 text-xs font-bold">Accent color</legend>
        <div className="flex items-center justify-between gap-2">
          {ACCENT_PALETTES.map((palette) => (
            <button
              aria-label={`Use ${palette.label} accent`}
              aria-pressed={accent === palette.id}
              className={`theme-swatch grid h-11 w-11 shrink-0 place-items-center rounded-full transition ${accent === palette.id ? 'theme-swatch-selected' : ''}`}
              key={palette.id}
              onClick={() => onAccentChange(palette.id)}
              style={{ backgroundColor: palette.color }}
              title={palette.label}
              type="button"
            >
              {accent === palette.id && <span className="text-sm font-bold text-white" aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  </details>
);

export { ACCENT_PALETTES };
export default AppearanceControls;

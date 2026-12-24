import { fireEvent, render, screen } from '@testing-library/react';
import AppearanceControls from './AppearanceControls';

test('exposes theme and accent choices through accessible controls', () => {
  const onThemeChange = jest.fn();
  const onAccentChange = jest.fn();

  render(
    <AppearanceControls
      accent="indigo"
      onAccentChange={onAccentChange}
      onThemeChange={onThemeChange}
      theme="light"
    />
  );

  fireEvent.click(screen.getByText('Appearance'));
  fireEvent.click(screen.getByRole('button', { name: /dark/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Use Rose accent' }));

  expect(onThemeChange).toHaveBeenCalledWith('dark');
  expect(onAccentChange).toHaveBeenCalledWith('rose');
});

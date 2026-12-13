import { render, screen } from '@testing-library/react-native';
import { act } from 'react';

import { i18n } from '@/i18n';
import { HomeScreen } from '@/screens/home-screen';
import { colors } from '@/theme';

describe('HomeScreen', () => {
  afterEach(async () => {
    await act(() => i18n.changeLanguage('en'));
  });

  it('renders the translated app title as a header', async () => {
    await render(<HomeScreen />);

    expect(screen.getByTestId('home-screen')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Quran Scroll' })).toBeOnTheScreen();
    expect(screen.getByText('One ayah at a time')).toBeOnTheScreen();
  });

  it('uses the DESIGN tokens for background and text', async () => {
    await render(<HomeScreen />);

    expect(screen.getByTestId('home-screen')).toHaveStyle({ backgroundColor: colors.light.bg });
    expect(screen.getByTestId('home-title')).toHaveStyle({ color: colors.light.ink, fontSize: 30 });
  });

  it('shows pseudo-localised strings under the pseudo-locale', async () => {
    await act(() => i18n.changeLanguage('pseudo'));
    await render(<HomeScreen />);

    expect(screen.getByTestId('home-title')).toHaveTextContent(/^\[Ǫúŕáñ Šçŕóľľ ~+\]$/);
  });
});

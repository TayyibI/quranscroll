import { render, screen } from '@testing-library/react-native';

import { HomeScreen } from '@/screens/home-screen';

describe('HomeScreen', () => {
  it('renders the app title as a header', async () => {
    await render(<HomeScreen />);

    expect(screen.getByTestId('home-screen')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Quran Scroll' })).toBeOnTheScreen();
  });
});

import { fireEvent, render, screen } from '@testing-library/react-native';
import { act } from 'react';
import { Linking } from 'react-native';

import { buildAboutModel, type SourceRow } from '@/data/about';
import { i18n } from '@/i18n';
import { AboutScreen } from '@/screens/about-screen';

// Placeholder rows; the real model is tested against the content DB in import.data.test.ts.
const row = (id: string): SourceRow => ({
  id,
  title: id,
  homepage_url: `https://example.org/${id}`,
  attribution: `Attribution for ${id}`,
  licence_name: `Licence ${id}`,
  licence_url: `https://example.org/licence/${id}`,
});
const model = buildAboutModel(
  ['tanzil-uthmani', 'tanzil-simple-clean', 'tanzil-quran-data', 'clearquran-allah'].map(row),
  {
    content_version: 'v1',
    tanzil_notice: '#  Notice line one\n#  Notice line two',
    tanzil_notice_simple_clean: '#  Other notice',
    translation: 'clearquran-allah',
  },
);

describe('AboutScreen (stub)', () => {
  afterEach(async () => {
    await act(() => i18n.changeLanguage('en'));
    jest.restoreAllMocks();
  });

  it('shows every section with its exact attribution, and notices verbatim', async () => {
    await render(<AboutScreen model={model} />);
    expect(screen.getByRole('header', { name: 'About & licences' })).toBeOnTheScreen();
    for (const id of ['quranText', 'searchText', 'metadata', 'translation', 'tafsir']) {
      expect(screen.getByTestId(`about-section-${id}`)).toBeOnTheScreen();
    }
    expect(screen.getByText('Attribution for clearquran-allah')).toBeOnTheScreen();
    // Exact string, no whitespace normalisation: the notice must reach <Text> unchanged.
    expect(screen.getByTestId('about-notice-quranText').props.children).toBe(
      '#  Notice line one\n#  Notice line two',
    );
    expect(screen.getByText(/does not endorse this app/)).toBeOnTheScreen();
  });

  it('opens attribution and licence links', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<AboutScreen model={model} />);
    await fireEvent.press(screen.getByText('Attribution for tanzil-uthmani'));
    await fireEvent.press(screen.getByRole('link', { name: 'Licence: CC BY 4.0' }));
    expect(open).toHaveBeenCalledWith('https://example.org/tanzil-uthmani');
    expect(open).toHaveBeenCalledWith('https://creativecommons.org/licenses/by/4.0/');
  });

  it('localises headings but never the legal text', async () => {
    await act(() => i18n.changeLanguage('pseudo'));
    await render(<AboutScreen model={model} />);
    expect(screen.queryByText('About & licences')).toBeNull();
    expect(screen.getByText('Attribution for clearquran-allah')).toBeOnTheScreen();
  });
});

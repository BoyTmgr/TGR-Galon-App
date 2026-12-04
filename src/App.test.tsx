import { render, screen } from '@testing-library/react';
import App from './App';

describe('App bootstrap', () => {
  it('menampilkan judul aplikasi usaha keluarga', () => {
    render(<App />);
    expect(screen.getByText(/Catatan Usaha Keluarga/i)).toBeInTheDocument();
  });
});

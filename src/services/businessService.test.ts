import { translateServiceError } from './businessService';

describe('translateServiceError', () => {
  it('menerjemahkan error jaringan/fetch menjadi pesan ramah orang tua dalam Bahasa Indonesia', () => {
    expect(translateServiceError(new Error('Failed to fetch'))).toContain(
      'Koneksi internet terganggu',
    );
    expect(translateServiceError({ message: 'NetworkError when attempting to fetch resource' })).toContain(
      'Koneksi internet terganggu',
    );
  });

  it('menerjemahkan error login Supabase Invalid login credentials ke Bahasa Indonesia', () => {
    expect(translateServiceError({ message: 'Invalid login credentials' })).toBe(
      'Email atau kata sandi salah. Silakan periksa kembali.',
    );
  });

  it('mempertahankan pesan validasi Bahasa Indonesia dari fungsi RPC database', () => {
    expect(
      translateServiceError({ message: 'Meteran Akhir harus lebih besar dari Meteran Awal' }),
    ).toBe('Meteran Akhir harus lebih besar dari Meteran Awal');
  });

  it('menerjemahkan error PostgreSQL 42501 permission denied menjadi panduan jelas Bahasa Indonesia', () => {
    expect(
      translateServiceError({ code: '42501', message: 'permission denied for table products' }),
    ).toContain('003_grant_authenticated_permissions.sql');
  });
});

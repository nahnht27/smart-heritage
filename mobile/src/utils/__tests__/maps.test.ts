import { buildMapsUrl } from '../maps';

const BASE = 'https://www.google.com/maps/search/?api=1&query=';

describe('buildMapsUrl', () => {
  it('prefers coordinates', () => {
    expect(
      buildMapsUrl({ name: 'Site', address: 'Somewhere', latitude: 21.03, longitude: 105.85 }),
    ).toBe(`${BASE}${encodeURIComponent('21.03,105.85')}`);
  });

  it('falls back to the address, then the name', () => {
    expect(buildMapsUrl({ name: 'Site', address: ' 1 Hoàng Diệu ' })).toBe(
      `${BASE}${encodeURIComponent('1 Hoàng Diệu')}`,
    );
    expect(buildMapsUrl({ name: 'Site', address: null })).toBe(`${BASE}Site`);
  });

  it('ignores non-finite coordinates', () => {
    expect(
      buildMapsUrl({ name: 'Site', address: 'A', latitude: NaN, longitude: 105 }),
    ).toBe(`${BASE}A`);
  });
});

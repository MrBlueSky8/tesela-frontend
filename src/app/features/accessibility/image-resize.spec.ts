import { reducedName, targetSize } from './image-resize';

describe('reduccion de fotos', () => {
  it('lleva el lado mayor a 1600 px conservando la proporcion', () => {
    expect(targetSize(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(targetSize(3000, 4000)).toEqual({ width: 1200, height: 1600 });
  });

  it('no agranda ni toca una foto que ya entra', () => {
    expect(targetSize(1200, 900)).toEqual({ width: 1200, height: 900 });
    expect(targetSize(0, 0)).toEqual({ width: 0, height: 0 });
  });

  it('nombra el archivo reducido como JPEG', () => {
    expect(reducedName('IMG_2041.HEIC.png')).toBe('IMG_2041.HEIC.jpg');
    expect(reducedName('puerta')).toBe('puerta.jpg');
    expect(reducedName('.png')).toBe('foto.jpg');
  });
});

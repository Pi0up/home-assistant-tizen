import { describe, expect, it } from 'vitest';
import {
  clampCoordinate,
  computeCursorStep,
  VirtualCursor,
} from '../ha-companion/src/virtual-cursor';

describe('virtual-cursor', () => {
  it('clamps coordinates within screen bounds', () => {
    expect(clampCoordinate(-20, 8, 1912)).toBe(8);
    expect(clampCoordinate(2500, 8, 1912)).toBe(1912);
    expect(clampCoordinate(500, 8, 1912)).toBe(500);
  });

  it('accelerates cursor step on held repeats up to maxStep', () => {
    expect(computeCursorStep(0)).toBe(18);
    expect(computeCursorStep(4)).toBe(36);
    expect(computeCursorStep(20)).toBe(64);
  });

  it('moves cursor only when enabled', () => {
    const cursor = new VirtualCursor();
    const initial = cursor.getPosition();

    // Disabled: no movement
    cursor.move('right');
    expect(cursor.getPosition()).toEqual(initial);

    // Enabled: moves right
    cursor.setEnabled(true);
    cursor.move('right');
    expect(cursor.getPosition().x).toBeGreaterThan(initial.x);

    cursor.destroy();
  });
});

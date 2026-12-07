import { describe, expect, it, beforeEach } from 'vitest';
import {
  collectInteractiveElements,
  pickDirectionalCandidate,
} from '../ha-companion/src/spatial-nav';

function mockRect(el: HTMLElement, left: number, top: number, width = 120, height = 60): void {
  el.getBoundingClientRect = () =>
    ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
      toJSON: () => ({}),
    }) as DOMRect;
}

describe('spatial-nav (Shadow DOM & directional scoring)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('collects interactive elements nested inside Shadow DOM roots', () => {
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const innerBtn = document.createElement('button');
    innerBtn.textContent = 'Living Room Light';
    mockRect(innerBtn, 100, 100);
    shadow.appendChild(innerBtn);
    document.body.appendChild(host);

    const found = collectInteractiveElements(document);
    expect(found).toContain(innerBtn);
  });

  it('picks the closest aligned neighbor in each direction', () => {
    const a = document.createElement('button');
    const b = document.createElement('button');
    const c = document.createElement('button');
    mockRect(a, 100, 100); // top-left
    mockRect(b, 300, 100); // top-right
    mockRect(c, 100, 260); // bottom-left

    const all = [a, b, c];
    expect(pickDirectionalCandidate(a, all, 'right')).toBe(b);
    expect(pickDirectionalCandidate(a, all, 'down')).toBe(c);
    expect(pickDirectionalCandidate(b, all, 'left')).toBe(a);
    expect(pickDirectionalCandidate(c, all, 'up')).toBe(a);
    expect(pickDirectionalCandidate(a, all, 'left')).toBeNull();
  });
});

import { describe, expect, it, beforeEach } from 'vitest';
import { detectTvEnvironment } from '../ha-companion/src/detect';

describe('detectTvEnvironment', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('stays inactive on standard desktop/mobile browsers without query param', () => {
    const env = detectTvEnvironment('', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)');
    expect(env).toEqual({ isTv: false, hideSidebar: false });
  });

  it('activates on Tizen Smart TV User-Agent', () => {
    const env = detectTvEnvironment(
      '',
      'Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.5) AppleWebKit/537.36',
    );
    expect(env.isTv).toBe(true);
    expect(env.hideSidebar).toBe(false);
  });

  it('activates via query params and persists across SPA navigations in sessionStorage', () => {
    const first = detectTvEnvironment('?tizen_tv=1&hide_sidebar=1', 'Mozilla/5.0 Desktop');
    expect(first).toEqual({ isTv: true, hideSidebar: true });

    // Subsequent view without query params still remembers TV mode
    const second = detectTvEnvironment('', 'Mozilla/5.0 Desktop');
    expect(second).toEqual({ isTv: true, hideSidebar: true });
  });
});

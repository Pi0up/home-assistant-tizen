const SESSION_TV_KEY = 'ha_tizen_tv_active';
const SESSION_SIDEBAR_KEY = 'ha_tizen_hide_sidebar';

export interface TvEnvironment {
  isTv: boolean;
  hideSidebar: boolean;
}

export function detectTvEnvironment(
  search: string = typeof window !== 'undefined' ? window.location.search : '',
  userAgent: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  storage?: Storage,
): TvEnvironment {
  const store = storage ?? (typeof sessionStorage !== 'undefined' ? sessionStorage : undefined);
  const params = new URLSearchParams(search);

  const paramTv = params.get('tizen_tv');
  const paramSidebar = params.get('hide_sidebar');

  if (paramTv === '1' || paramTv === 'true') {
    store?.setItem(SESSION_TV_KEY, '1');
  } else if (paramTv === '0' || paramTv === 'false') {
    store?.removeItem(SESSION_TV_KEY);
  }

  if (paramSidebar === '1' || paramSidebar === 'true') {
    store?.setItem(SESSION_SIDEBAR_KEY, '1');
  } else if (paramSidebar === '0' || paramSidebar === 'false') {
    store?.setItem(SESSION_SIDEBAR_KEY, '0');
  }

  const isNativeHost =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { __HA_TIZEN_NATIVE_HOST__?: boolean }).__HA_TIZEN_NATIVE_HOST__);
  const isTizenUa = /Tizen|SMART-TV/i.test(userAgent);
  const storedTv = store?.getItem(SESSION_TV_KEY) === '1';
  const isTv = isNativeHost || isTizenUa || storedTv || paramTv === '1' || paramTv === 'true';

  const storedSidebar = store?.getItem(SESSION_SIDEBAR_KEY);
  const hideSidebar =
    paramSidebar === '1' ||
    paramSidebar === 'true' ||
    (paramSidebar !== '0' && paramSidebar !== 'false' && storedSidebar === '1');

  return { isTv, hideSidebar };
}

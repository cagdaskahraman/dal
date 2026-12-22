import { describe, expect, it } from 'vitest';
import { installMode } from '../src/state/install';

const env = { ua: '', touch: 0, standalone: false, canPrompt: false };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15';

describe('kurulum yönlendirmesi', () => {
  it('iPhone ve iPad elle ekleme adımlarını görür, Mac görmez', () => {
    expect(installMode({ ...env, ua: IPHONE, touch: 5 })).toBe('ios');
    expect(installMode({ ...env, ua: MAC, touch: 5 })).toBe('ios');
    expect(installMode({ ...env, ua: MAC, touch: 0 })).toBe('yok');
  });
  it('dokunmatik Android iPhone sayılmaz', () => {
    const android = 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36';
    expect(installMode({ ...env, ua: android, touch: 5 })).toBe('yok');
  });
  it('başka uygulamanın içindeki tarayıcı ayrılır', () => {
    expect(installMode({ ...env, ua: `${IPHONE} Instagram 400.0`, touch: 5 })).toBe('ios-uygulama');
  });
  it('tarayıcı izin veriyorsa kurma düğmesi çıkar, kuruluysa hiçbiri çıkmaz', () => {
    expect(installMode({ ...env, ua: 'Mozilla/5.0 (Linux; Android 16) Chrome/142.0', touch: 5, canPrompt: true })).toBe('istem');
    expect(installMode({ ...env, ua: IPHONE, touch: 5, standalone: true })).toBe('kurulu');
  });
});

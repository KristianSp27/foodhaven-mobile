import { EMAIL_PATTERN, friendlyError, money } from '../src/utils/errors';

describe('friendlyError', () => {
  test.each([
    ['auth/invalid-credential', /invalid email or password/i],
    ['auth/email-already-in-use', /already registered/i],
    ['auth/weak-password', /6 characters/i],
    ['auth/network-request-failed', /no connection/i],
    ['permission-denied', /permission/i],
  ])('%s', (code, re) => expect(friendlyError({ code })).toMatch(re));

  test('falls back to the message, then a generic text', () => {
    expect(friendlyError(new Error('boom'))).toBe('boom');
    expect(friendlyError({})).toMatch(/something went wrong/i);
  });
});

test('EMAIL_PATTERN', () => {
  expect(EMAIL_PATTERN.test('a@b.co')).toBe(true);
  ['', 'abc', 'a@b', 'a b@c.de', '@x.com'].forEach((s) => expect(EMAIL_PATTERN.test(s)).toBe(false));
});

test('money', () => expect(money(5)).toBe('$5.00'));

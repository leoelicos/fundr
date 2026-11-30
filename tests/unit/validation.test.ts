import { describe, expect, it } from 'vitest';
import {
  formToObject,
  loginSchema,
  parseWith,
  pledgeSchema,
  projectSchema,
  signupSchema,
} from '~/lib/validation';

const validProject = {
  name: 'Pocket Synth',
  tagline: 'A tiny synth.',
  description: 'Solder it yourself.',
  category: 'tech',
  neededFunding: '12,000',
  durationDays: '30',
};

describe('signup', () => {
  it('normalises email and trims the name', () => {
    const result = parseWith(signupSchema, {
      name: '  Jo  ',
      email: ' Jo@Example.COM ',
      password: 'long enough',
    });
    expect(result).toEqual({
      ok: true,
      data: { name: 'Jo', email: 'jo@example.com', password: 'long enough' },
    });
  });
  it('reports one friendly message per field', () => {
    const result = parseWith(signupSchema, { name: '', email: 'nope', password: 'short' });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toEqual({
      name: 'Name is required.',
      email: 'Enter an email address like name@example.com.',
      password: 'Password must be at least 8 characters.',
    });
  });
  it('requires both login fields', () => {
    const result = parseWith(loginSchema, { email: null, password: '' });
    expect(result.ok).toBe(false);
  });
});

describe('project', () => {
  it('accepts formatted dollar amounts', () => {
    const result = parseWith(projectSchema, { ...validProject, neededFunding: '$12,000' });
    expect(result.ok && result.data.neededFunding).toBe(12000);
    expect(result.ok && result.data.durationDays).toBe(30);
  });
  it('rejects goals out of range or fractional', () => {
    for (const [value, message] of [
      ['50', 'Funding goal must be at least $100.'],
      ['2000000', 'Funding goal must be $1,000,000 or less.'],
      ['12.5', 'Funding goal must be a whole number of dollars.'],
      ['', 'Funding goal is required.'],
    ] as const) {
      const result = parseWith(projectSchema, { ...validProject, neededFunding: value });
      expect({ value, error: result.ok ? null : result.errors.neededFunding }).toEqual({
        value,
        error: message,
      });
    }
  });
  it('rejects unknown categories and long campaigns', () => {
    const result = parseWith(projectSchema, {
      ...validProject,
      category: 'crypto',
      durationDays: '365',
    });
    expect(result.ok ? null : result.errors).toEqual({
      category: 'Choose a category.',
      durationDays: 'Campaigns can run for up to 90 days.',
    });
  });
});

describe('pledge', () => {
  it('treats a blank message as none', () => {
    expect(parseWith(pledgeSchema, { amount: '25', message: '   ' })).toEqual({
      ok: true,
      data: { amount: 25, message: undefined },
    });
  });
  it('caps amounts', () => {
    const result = parseWith(pledgeSchema, { amount: '10001' });
    expect(result.ok ? null : result.errors.amount).toBe('Pledge must be $10,000 or less.');
    const zero = parseWith(pledgeSchema, { amount: '0' });
    expect(zero.ok ? null : zero.errors.amount).toBe('Pledge must be at least $1.');
  });
});

describe('formToObject', () => {
  it('collects repeated keys only when asked', () => {
    const form = new FormData();
    form.append('a', '1');
    form.append('b', 'x');
    form.append('b', 'y');
    expect(formToObject(form, ['b', 'c'])).toEqual({ a: '1', b: ['x', 'y'], c: [] });
  });
});

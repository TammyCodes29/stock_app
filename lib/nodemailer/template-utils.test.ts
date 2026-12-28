import assert from 'node:assert/strict';
import test from 'node:test';
import { escapeHtml, replaceTemplateToken, normalizeAppUrl } from './template-utils.ts';

test('HTML escaping prevents generated text from becoming executable markup', () => {
    assert.equal(escapeHtml('<img src=x onerror=alert(1)> &'), '&lt;img src=x onerror=alert(1)&gt; &amp;');
});

test('template replacement treats dollar sequences as literal user text', () => {
    assert.equal(replaceTemplateToken('Hello {{name}}', '{{name}}', '$& Tammy'), 'Hello $& Tammy');
});

test('app URL accepts only absolute HTTP(S) URLs and falls back safely', () => {
    assert.equal(normalizeAppUrl('https://signalist.example/'), 'https://signalist.example');
    assert.equal(normalizeAppUrl('javascript:alert(1)'), 'https://signalist.app');
});
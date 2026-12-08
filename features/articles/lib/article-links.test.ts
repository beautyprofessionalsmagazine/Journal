import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSafeArticleLink, normalizeArticleLink } from './article-links';
test('links normalize emails and reject unsafe or malformed destinations', () => {
 assert.equal(normalizeArticleLink('editor@example.test'), 'mailto:editor@example.test');
 for(const href of ['javascript:alert(1)', '//example.test', '/\\example.test', 'https://editor@example.test', 'https://example.test/(date', 'https://example.test/a b']) assert.equal(isSafeArticleLink(href), false, href);
 for(const href of ['mailto:editor@example.test', '/articles/story', '#abstract', 'https://example.test/reference']) assert.equal(isSafeArticleLink(href), true, href);
});

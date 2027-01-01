import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatArticle } from '../lib/utils.ts';

const story = {
  headline: 'Rates &amp; earnings',
  url: 'https://example.com/markets',
  datetime: 1798704000,
};

test('news carries readable summaries and publisher photos through to the watchlist', () => {
  const image = 'https://example.com/photo.jpg';
  const article = formatArticle({
    ...story, image, summary: '<p>First quarter</p><p>Revenue &amp; sales</p>',
  }, true, 'AAPL');
  assert.equal(article.summary, 'First quarter Revenue & sales');
  assert.equal(article.image, image);
  assert.equal(article.related, 'AAPL');
});

test('news omits duplicated headlines, publisher mastheads and unsafe image URLs', () => {
  for (const image of ['https://s.yimg.com/rz/stage/p/yahoo_finance.png', 'javascript:void(0)', 'http://example.com/a.jpg', undefined]) {
    const article = formatArticle({ ...story, summary: 'Rates & earnings', image }, false);
    assert.equal(article.summary, undefined);
    assert.equal(article.image, undefined);
  }
});

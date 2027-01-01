'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Newspaper } from 'lucide-react';

export default function TopStories({ stories }: { stories: MarketNewsArticle[] }) {
  const [index, setIndex] = useState(0);
  const story = stories[index % stories.length];
  if (!story) return null;
  const step = (direction: number) => setIndex(i => (i + direction + stories.length) % stories.length);

  return (
    <section className="panel top-stories">
      <Link href="/news?feed=all" className="flex items-center gap-2 font-semibold text-signal-light">
        <Newspaper size={18} aria-hidden />Top stories
      </Link>
      <a href={story.url} target="_blank" rel="noopener noreferrer" aria-live="polite"
        className="story-link hover:text-signal-light">{story.headline}</a>
      <span className="hidden text-xs text-gray-500 md:block">{story.source}</span>
      <div className="flex">
        <button type="button" className="icon-btn" aria-label="Previous story" onClick={() => step(-1)}><ChevronLeft size={18} /></button>
        <button type="button" className="icon-btn" aria-label="Next story" onClick={() => step(1)}><ChevronRight size={18} /></button>
      </div>
    </section>
  );
}

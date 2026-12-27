import { buttonClasses } from '../../../components/ui/buttonClasses';
import { PreviewFrame } from '../../../components/ui/PreviewFrame';
import { StateMessage } from '../../../components/ui/StateMessage';
import { useCategories } from '../../categories/useCategories';
import type { Blog, Category } from '../model/types';
import { useFeed } from '../state/hooks';
import { BlogCard } from './feed/BlogCard';
import { FilterChip } from './feed/CategoryChips';
import { FeedCardSkeleton } from './shared/FeedCard';
import { PenIcon, SearchIcon } from './shared/Icons';

/** Categories shown one after another, besides "All". */
const FILTERS_SHOWN = 2;
const STAGGER_MS = 80;
const doNothing = () => undefined;

/**
 * The Blogs page in small, on Home: the latest published blogs and the categories, as the page
 * shows them. With a few blogs, each `turn` shows "All" or one category, round and round.
 */
export function BlogsPreview({ turn }: { turn: number }) {
  const feed = useFeed();
  const categories = useCategories();
  const filters = categoriesOf(feed.items).slice(0, FILTERS_SHOWN);
  // "All" first (null), then each filter; one blog has nothing to filter.
  const filter = feed.items.length > 1 ? filters[(turn % (filters.length + 1)) - 1] : undefined;
  const shown = filter
    ? feed.items.filter((blog) => blog.categories.some((c) => c.id === filter.id))
    : feed.items;
  const all = categories.status === 'ready' ? categories.categories : [];
  // The ones it filters by come first, where they can be seen in a narrow frame.
  const chips = [...filters, ...all.filter((c) => !filters.some((f) => f.id === c.id))];

  return (
    <PreviewFrame>
      <div className="flex items-center gap-3">
        <div className="flex h-12 min-w-0 flex-1 items-center gap-3 border border-border bg-surface px-4 text-text-muted">
          <SearchIcon className="size-5" />
          <span className="truncate">Search blogs</span>
        </div>
        <span className={buttonClasses({ size: 'lg', className: 'shrink-0' })}>
          <PenIcon />
          Write a blog
        </span>
      </div>
      <div className="mt-2 flex gap-2 py-1">
        <FilterChip pressed={!filter} onClick={doNothing}>
          All
        </FilterChip>
        {chips.map((category) => (
          <FilterChip
            key={category.id}
            color={category.color}
            pressed={category.id === filter?.id}
            onClick={doNothing}
          >
            {category.name}
          </FilterChip>
        ))}
      </div>
      <div key={filter?.id ?? 'all'} className="mt-2 flex flex-col gap-3">
        {shown.map((blog, i) => (
          <BlogCard key={blog.id} blog={blog} enterDelay={i * STAGGER_MS} />
        ))}
        {feed.items.length === 0 && feed.status === 'loading' && (
          <>
            <FeedCardSkeleton />
            <FeedCardSkeleton />
          </>
        )}
        {feed.items.length === 0 && feed.status !== 'loading' && (
          <StateMessage
            title={feed.status === 'error' ? 'The latest blogs didn’t load' : 'No blogs yet'}
            icon={<PenIcon className="size-5" />}
            className="bg-surface"
          >
            {feed.status === 'error'
              ? 'You can still find them on the Blogs page.'
              : 'Be the first to share a story, a lesson or a piece of advice with the community.'}
          </StateMessage>
        )}
      </div>
    </PreviewFrame>
  );
}

/** The first category of each blog, in the order they come. */
function categoriesOf(blogs: readonly Blog[]): Category[] {
  const found = new Map<string, Category>();
  for (const { categories } of blogs) {
    const [first] = categories;
    if (first) found.set(first.id, first);
  }
  return [...found.values()];
}

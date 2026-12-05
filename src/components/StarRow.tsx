export function StarRow({
  stars,
  max = 3,
  size = 'md',
}: {
  stars: number;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    size === 'sm' ? 'text-[16px]' : size === 'lg' ? 'text-[32px]' : 'text-[20px]';

  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${stars} of ${max} stars`}>
      {Array.from({ length: max }, (_, idx) => {
        const filled = idx < stars;
        return (
          <span
            key={idx}
            className={`material-symbols-outlined ${sizeClass} ${
              filled
                ? 'text-star-amber icon-filled'
                : 'text-light-text-muted dark:text-dark-text-muted'
            }`}
          >
            star
          </span>
        );
      })}
    </div>
  );
}

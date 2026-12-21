interface LogoProps {
  compact?: boolean;
  className?: string;
}

export function Logo({ compact = false, className = '' }: LogoProps) {
  return (
    <span
      className={`inline-flex items-center select-none whitespace-nowrap shrink-0 font-bold tracking-[-0.03em] text-[#17191F] dark:text-[#F3F4F6] ${
        compact ? 'text-[17px]' : 'text-[20px]'
      } ${className}`}
    >
      dsearch
    </span>
  );
}

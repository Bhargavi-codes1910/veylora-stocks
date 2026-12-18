interface ApplettekLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export function ApplettekLogo({
  size = 'md',
  showTagline = false,
  className = '',
}: ApplettekLogoProps) {
  const heightClass =
    size === 'sm' ? 'h-7' : size === 'lg' ? 'h-12' : 'h-9';

  return (
    <div className={`inline-flex flex-col items-start gap-1.5 ${className}`}>
      {showTagline && (
        <span className="text-xs font-medium text-slate-500">
          A product by APPLETTEK
        </span>
      )}
      <div className="inline-flex items-center bg-white rounded-md px-2 py-1 border border-slate-200/80">
        <img
          src="/assets/aistudio/project_logo_fe157850.jpeg"
          alt="APPLETTEK official company logo"
          referrerPolicy="no-referrer"
          className={`${heightClass} w-auto object-contain block`}
        />
      </div>
    </div>
  );
}

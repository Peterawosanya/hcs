export function HeritageLogo({ className = '' }: { className?: string }) {
  return (
    <img
      className={`block h-auto shrink-0 rounded-sm ${className}`}
      src={`${import.meta.env.BASE_URL}heritage-logo.jpeg`}
      alt="Heritage Credit Solutions Limited"
      width={1280}
      height={853}
    />
  );
}

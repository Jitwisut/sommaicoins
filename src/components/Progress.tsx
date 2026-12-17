export function Progress({ children }: { children: React.ReactNode }) {
  return (
    <span className="progress-note" role="status">
      <i aria-hidden="true" />
      {children}
    </span>
  );
}

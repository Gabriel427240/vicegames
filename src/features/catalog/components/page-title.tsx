export function PageTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col gap-2 pt-8 pb-6">
      {eyebrow && (
        <p className="font-display text-sm font-extrabold tracking-widest text-brand uppercase">
          {eyebrow}
        </p>
      )}
      <h1 className="font-display-heavy text-4xl text-balance sm:text-5xl">{title}</h1>
      {description && <p className="max-w-2xl text-muted">{description}</p>}
    </div>
  );
}

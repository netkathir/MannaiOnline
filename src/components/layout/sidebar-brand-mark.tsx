interface SidebarBrandMarkProps {
  readonly companyName: string;
  readonly logoUrl?: string | null;
}

/** Sidebar company mark. Logo fills this box. */
export function SidebarBrandMark({ companyName, logoUrl }: SidebarBrandMarkProps) {
  const mark = companyName.trim().charAt(0).toUpperCase() || "T";

  return (
    <span
      className="bg-sidebar-active text-sidebar-active-foreground flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md text-sm font-semibold tracking-wide ring-1 ring-white/15 transition-transform duration-200 group-hover/brand:scale-105"
      aria-hidden="true"
    >
      {logoUrl ? (
        // User-uploaded files in /public/uploads; next/image is not used for local blobs.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" className="size-full object-cover" />
      ) : (
        mark
      )}
    </span>
  );
}

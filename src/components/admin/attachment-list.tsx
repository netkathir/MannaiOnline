import { PaperclipIcon } from "lucide-react";

import type { StoredFile } from "@/types/commerce";

/** Files attached to a customer enquiry: downloadable when the contents were stored. */
export function AttachmentList({ names, files }: { names: string[]; files?: StoredFile[] }) {
  if (files && files.length > 0) {
    return (
      <ul className="space-y-1">
        {files.map((f, i) => (
          <li key={`${f.name}-${i}`}>
            <a href={f.data} download={f.name} className="text-primary inline-flex items-center gap-1.5 hover:underline">
              <PaperclipIcon className="size-3.5" /> {f.name}
            </a>
          </li>
        ))}
      </ul>
    );
  }
  if (names.length > 0) {
    return <span>{names.join(", ")} <span className="text-muted-foreground text-xs">(file contents were not stored)</span></span>;
  }
  return <span>-</span>;
}

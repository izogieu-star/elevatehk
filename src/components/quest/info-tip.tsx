import { useRef, useState, type ReactNode } from "react";
import { Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
/**
 * A small "i" that keeps an explanation off the page until it is wanted: it opens on a tap
 * or while the pointer rests on it, and closes on a tap elsewhere or when the pointer leaves.
 */
export function InfoTip({
  label,
  children,
  trigger,
  className = "",
}: {
  /** What the button is about, for screen readers: "About the streak-saver". */
  label: string;
  children: ReactNode;
  /** Something other than the "i" to tap, such as a guide's portrait. */
  trigger?: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const hovering = useRef(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`info-tip ${className}`}
          aria-label={label}
          onPointerEnter={(e) => {
            if (e.pointerType !== "mouse") return;
            hovering.current = true;
            setOpen(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType !== "mouse") return;
            hovering.current = false;
            setOpen(false);
          }}
          onClick={(e) => {
            // Stops a click inside a card that is itself a link from following the link.
            e.stopPropagation();
            // A mouse click on a tip already opened by hovering keeps it open.
            if (hovering.current) {
              e.preventDefault();
              setOpen(true);
            }
          }}
        >
          {trigger ?? <Info size={16} aria-hidden="true" />}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="info-tip-card"
        side="top"
        collisionPadding={12}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

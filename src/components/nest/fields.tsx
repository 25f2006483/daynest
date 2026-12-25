import { ImagePlus } from "lucide-react";
import { useId, type ReactNode } from "react";
import { toast } from "sonner";

import { Label } from "@/components/ui/label";
import { MOODS, TONE_NAMES, TONES, type Tone } from "@/lib/nest/constants";
import { PHOTO_TYPES, photoProblem, usePhotoUrl } from "@/lib/nest/photos";

export function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
    </div>
  );
}

export const selectClass =
  "h-9 w-full rounded-md border border-input bg-card px-3 text-sm capitalize focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

export function MoodPicker({
  value,
  onChange,
  label = "Mood",
}: {
  value: number | null;
  onChange: (value: number) => void;
  label?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {MOODS.map(({ value: mood, label: name, icon: Icon }) => (
          <button
            key={mood}
            type="button"
            aria-pressed={value === mood}
            onClick={() => onChange(mood)}
            className="flex w-16 flex-col items-center gap-1 rounded-xl border p-2 text-xs transition hover:bg-accent aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            <Icon className="size-5" />
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function TonePicker({ value, onChange }: { value: Tone; onChange: (tone: Tone) => void }) {
  return (
    <div className="flex gap-2" role="group" aria-label="Colour">
      {TONE_NAMES.map((tone) => (
        <button
          key={tone}
          type="button"
          aria-label={tone}
          aria-pressed={value === tone}
          onClick={() => onChange(tone)}
          className={`size-8 rounded-full border aria-pressed:ring-2 aria-pressed:ring-primary aria-pressed:ring-offset-2 ${TONES[tone]}`}
        />
      ))}
    </div>
  );
}

export function PhotoInput({
  file,
  onChange,
  label = "Add a photo",
}: {
  file: File | null;
  onChange: (file: File | null) => void;
  label?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed p-3 text-sm text-muted-foreground focus-within:ring-2 focus-within:ring-ring hover:bg-accent">
      <ImagePlus className="size-4 shrink-0" />
      <span className="min-w-0 truncate">{file ? file.name : label}</span>
      <input
        type="file"
        accept={PHOTO_TYPES.join(",")}
        className="sr-only"
        onChange={(event) => {
          const next = event.target.files?.[0] ?? null;
          const problem = next ? photoProblem(next) : null;
          if (problem) toast.error(problem);
          else onChange(next);
          event.target.value = "";
        }}
      />
    </label>
  );
}

export function Photo({
  path,
  alt,
  className = "",
}: {
  path: string;
  alt: string;
  className?: string;
}) {
  const { data: url, isError } = usePhotoUrl(path);
  if (!url) {
    return (
      <div className={`grid min-h-32 place-items-center bg-muted text-xs ${className}`}>
        {isError ? "Photo unavailable" : "Developing…"}
      </div>
    );
  }
  return <img src={url} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
}

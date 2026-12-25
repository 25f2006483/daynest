/** Photos live in a private bucket, in a folder named after their owner. */
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";

const BUCKET = "nest-photos";
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const PHOTO_LIMIT = 10 * 1024 * 1024;

export function photoProblem(file: File): string | null {
  if (!PHOTO_TYPES.includes(file.type)) return "Please choose a JPG, PNG, WebP or GIF photo.";
  if (file.size > PHOTO_LIMIT) return "That photo is over 10 MB. Please choose a smaller one.";
  return null;
}

export async function uploadPhoto(userId: string, file: File): Promise<string> {
  const extension = file.type.split("/")[1] ?? "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

export async function removePhotos(paths: (string | null)[]): Promise<void> {
  const present = paths.filter((path): path is string => !!path);
  if (present.length === 0) return;
  const { error } = await supabase.storage.from(BUCKET).remove(present);
  // The record is already gone; a leftover file stays private to its owner.
  if (error) console.error(error);
}

export function usePhotoUrl(path: string | null) {
  return useQuery({
    queryKey: ["photo", path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path ?? "", 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

import { supabase } from "@/integrations/supabase/client";

import { createMediaUpload } from "./api.gen";

type Picker = typeof import("expo-image-picker");

// Installed copies of the app from before photos were added don't carry the picker.
const picker: Picker | null =
  Platform.OS === "web" || requireOptionalNativeModule("ExponentImagePicker")
    ? (require("expo-image-picker") as Picker)
    : null;

export const canPickPhotos = picker !== null;

/** Largest single file a member can add, the same as on the website. */
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

const EXTENSION: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/gif": "gif" };

export interface PickedPhoto {
  uri: string;
  mimeType: string;
  extension: string;
}

export class PhotoTooLargeError extends Error {}

/** Opens the phone's photo library; null when the member picks nothing. */
export async function pickPhoto(options: { square?: boolean } = {}): Promise<PickedPhoto | null> {
  if (!picker) return null;
  const result = await picker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 0.8,
    ...(options.square ? { allowsEditing: true, aspect: [1, 1] as [number, number] } : {}),
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  if (asset.fileSize && asset.fileSize > MAX_UPLOAD_BYTES) throw new PhotoTooLargeError();
  const mimeType = asset.mimeType && EXTENSION[asset.mimeType] ? asset.mimeType : "image/jpeg";
  return { uri: asset.uri, mimeType, extension: EXTENSION[mimeType] ?? "jpg" };
}

/** Sends the photo to the member's own private folder and returns where it is kept. */
export async function uploadPhoto(photo: PickedPhoto, purpose: "memory" | "avatar"): Promise<string> {
  const { path, token } = await createMediaUpload({ purpose, extension: photo.extension });
  const file = await fetch(photo.uri);
  const body = await file.arrayBuffer();
  if (body.byteLength > MAX_UPLOAD_BYTES) throw new PhotoTooLargeError();
  const { error } = await supabase.storage.from("memories").uploadToSignedUrl(path, token, body, { contentType: photo.mimeType });
  if (error) throw error;
  return path;
}

'use server';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { revalidatePath } from 'next/cache';
import { randomUUID } from 'node:crypto';
import { requirePermission } from '@/server/auth/guards';
import { createSupabaseAdminClient } from '@/server/supabase/admin';
import { MEDIA_BUCKET, MEDIA_MAX_FILE_BYTES, type MediaLocale, type MediaType } from '../constants';
import {
  mediaAlbumInputSchema,
  mediaCropVariantSchema,
  mediaFocalPointSchema,
  mediaFolderInputSchema,
  mediaIdSchema,
  mediaMetadataPatchSchema,
  mediaReplaceRegistrationSchema,
  mediaUploadRegistrationSchema,
} from '../schemas/mediaInput';
import {
  createMediaAsset,
  createMediaFolder,
  deleteMediaAlbum,
  deleteMediaFolder,
  deleteMediaVariant,
  renameMediaFolder,
  replaceMediaAsset,
  saveAssetFocalPoint,
  saveMediaAlbum,
  saveMediaCropVariant,
  trashMediaAssets,
  updateMediaMetadata,
} from './repository';
import { getPostgresClient } from '@/server/db/postgres';
import { getCmsMediaData, getCmsMediaPickerItems, getCmsMediaPickerWorkspace } from './queries';
import { invalidateMediaUsageCache } from './mediaUsageTracker';
import { MEDIA_ALLOWED_MIME_SET, validateUploadedFileSecurity } from '@/shared/lib/file-security';
import { parseMediaFolderKey } from '../folderAliases';
import { autoClassifyUncategorizedMediaAssets, resolveFolderIdByKey } from './autoClassify';

const mediaType = (mime: string): MediaType =>
  mime.startsWith('image/') ? 'image' : mime.startsWith('video/') ? 'video' : 'document';

const refresh = () => {
  invalidateMediaUsageCache();
  revalidatePath('/cms');
  revalidatePath('/cms/media');
};

function resolveLocalMirrorPath(storagePath: string): string | null {
  const localDirRoot = path.resolve(/* turbopackIgnore: true */ process.cwd(), 'uploads', MEDIA_BUCKET);
  const localTarget = path.resolve(localDirRoot, ...storagePath.split('/').filter(Boolean));
  if (!localTarget.startsWith(`${localDirRoot}${path.sep}`)) return null;
  return localTarget;
}

async function cleanupUploadedMedia(storagePath: string) {
  try {
    await createSupabaseAdminClient().storage.from(MEDIA_BUCKET).remove([storagePath]);
  } catch {
    // Ignore when Supabase Storage is unavailable or not configured
  }
  const localTarget = resolveLocalMirrorPath(storagePath);
  if (localTarget) {
    try {
      await fsp.unlink(localTarget);
    } catch {
      // Ignore if local mirror was not written
    }
  }
}

async function uploadFile(file: File, locale: MediaLocale) {
  const validated = await validateUploadedFileSecurity(file, {
    allowedMimes: MEDIA_ALLOWED_MIME_SET,
    maxFileSizeBytes: MEDIA_MAX_FILE_BYTES,
    checkDimensions: true,
  });

  const storagePath = `${locale}/${new Date().toISOString().slice(0, 7)}/${randomUUID()}-${validated.safeFilename}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  let uploadedToSupabase = false;
  let supabaseErrorMsg = '';

  try {
    const { error } = await createSupabaseAdminClient()
      .storage.from(MEDIA_BUCKET)
      .upload(storagePath, buffer, {
        contentType: validated.mimeType,
        upsert: false,
        cacheControl: '3600',
      });
    if (error) {
      supabaseErrorMsg = error.message;
    } else {
      uploadedToSupabase = true;
    }
  } catch (err) {
    supabaseErrorMsg = err instanceof Error ? err.message : 'Supabase Storage unavailable';
  }

  let mirroredLocally = false;
  const localTarget = resolveLocalMirrorPath(storagePath);
  if (localTarget) {
    try {
      await fsp.mkdir(path.dirname(localTarget), { recursive: true });
      await fsp.writeFile(localTarget, buffer);
      mirroredLocally = true;
    } catch {
      // Ignore on read-only serverless filesystems (e.g., Vercel)
    }
  }

  if (!uploadedToSupabase && !mirroredLocally) {
    throw new Error(
      `Không thể tải tệp lên kho Media: ${supabaseErrorMsg || 'Storage không khả dụng'}`,
    );
  }

  return {
    path: storagePath,
    mime: validated.mimeType,
    filename: validated.safeFilename,
    dimensions: validated.dimensions,
  };
}

export async function refreshMediaAction(locale: MediaLocale) {
  return getCmsMediaData(locale);
}

export async function getMediaPickerItemsAction(locale: MediaLocale) {
  return getCmsMediaPickerItems(locale);
}

export async function getMediaPickerWorkspaceAction(locale: MediaLocale) {
  return getCmsMediaPickerWorkspace(locale);
}

export async function uploadMediaAction(formData: FormData) {
  const actor = await requirePermission('media', 'create');
  const file = formData.get('file');
  if (!(file instanceof File)) throw new Error('Vui lòng chọn tệp cần tải lên.');

  const locale = formData.get('locale') === 'en' ? 'en' : 'vi';
  const rawFolderId = formData.get('folderId');
  const folderKey = parseMediaFolderKey(formData.get('folderKey'));
  const resolvedFolderId =
    rawFolderId || (folderKey ? await resolveFolderIdByKey(locale, folderKey) : null);
  const { path: storagePath, mime, filename, dimensions } = await uploadFile(file, locale);

  try {
    const input = mediaUploadRegistrationSchema.parse({
      storagePath,
      filename,
      mimeType: mime,
      fileSizeBytes: file.size,
      mediaType: mediaType(mime),
      locale,
      title: String(formData.get('title') || file.name),
      altText: String(formData.get('altText') || ''),
      folderId: resolvedFolderId ?? null,
      width: dimensions?.width ?? null,
      height: dimensions?.height ?? null,
    });

    const result = await createMediaAsset(input, actor);
    refresh();
    return result;
  } catch (error) {
    await cleanupUploadedMedia(storagePath);
    throw error;
  }
}

export async function autoClassifyUncategorizedMediaAction() {
  await requirePermission('media', 'edit');
  const result = await autoClassifyUncategorizedMediaAssets();
  refresh();
  return result;
}

export async function updateMediaMetadataAction(rawId: unknown, payload: unknown) {
  const actor = await requirePermission('media', 'edit');
  await updateMediaMetadata(mediaIdSchema.parse(rawId), mediaMetadataPatchSchema.parse(payload), actor);
  refresh();
}

export async function createMediaFolderAction(payload: unknown) {
  const actor = await requirePermission('media', 'edit');
  const result = await createMediaFolder(mediaFolderInputSchema.parse(payload), actor);
  refresh();
  return result;
}

export async function renameMediaFolderAction(rawId: unknown, payload: unknown) {
  const actor = await requirePermission('media', 'edit');
  const result = await renameMediaFolder(
    mediaIdSchema.parse(rawId),
    mediaFolderInputSchema.parse(payload),
    actor
  );
  refresh();
  return result;
}

export async function deleteMediaFolderAction(rawId: unknown) {
  const actor = await requirePermission('media', 'delete');
  const result = await deleteMediaFolder(mediaIdSchema.parse(rawId), actor);
  refresh();
  return result;
}

export async function saveMediaAlbumAction(rawId: unknown, payload: unknown) {
  const actor = await requirePermission('media', rawId ? 'edit' : 'create');
  const id = rawId ? mediaIdSchema.parse(rawId) : null;
  const result = await saveMediaAlbum(id, mediaAlbumInputSchema.parse(payload), actor);
  refresh();
  return result;
}

export async function deleteMediaAlbumAction(rawId: unknown) {
  const actor = await requirePermission('media', 'delete');
  await deleteMediaAlbum(mediaIdSchema.parse(rawId), actor);
  refresh();
}

export async function trashMediaAssetsAction(rawIds: unknown) {
  const actor = await requirePermission('media', 'delete');
  const ids = Array.isArray(rawIds) ? rawIds.map((id) => mediaIdSchema.parse(id)) : [];
  if (!ids.length || ids.length > 100) throw new Error('Vui lòng chọn từ 1 đến 100 tệp.');
  await trashMediaAssets([...new Set(ids)], actor);
  refresh();
}

export async function replaceMediaAssetAction(rawId: unknown, formData: FormData) {
  const actor = await requirePermission('media', 'replace');
  const id = mediaIdSchema.parse(rawId);
  const file = formData.get('file');
  if (!(file instanceof File)) throw new Error('Vui lòng chọn tệp thay thế.');

  const locale = formData.get('locale') === 'en' ? 'en' : 'vi';
  const { path, mime, filename, dimensions } = await uploadFile(file, locale);

  try {
    const input = mediaReplaceRegistrationSchema.parse({
      storagePath: path,
      filename,
      mimeType: mime,
      fileSizeBytes: file.size,
      note: String(formData.get('note') || 'Thay thế tệp'),
      width: dimensions?.width ?? null,
      height: dimensions?.height ?? null,
      durationSeconds: null,
    });
    await replaceMediaAsset(id, input, actor);
    refresh();
  } catch (error) {
    await createSupabaseAdminClient().storage.from(MEDIA_BUCKET).remove([path]);
    throw error;
  }
}

function extractImageBuffer(buffer: Buffer): Buffer {
  if (
    buffer.length >= 22 &&
    buffer[0] === 0x00 &&
    buffer[1] === 0x00 &&
    buffer[2] === 0x01 &&
    buffer[3] === 0x00
  ) {
    const numImages = buffer.readUInt16LE(4);
    if (numImages > 0) {
      let bestOffset = buffer.readUInt32LE(18);
      let bestSize = buffer.readUInt32LE(14);
      let maxArea = 0;

      for (let i = 0; i < numImages; i++) {
        const entryOffset = 6 + i * 16;
        if (entryOffset + 16 <= buffer.length) {
          const w = buffer[entryOffset] || 256;
          const h = buffer[entryOffset + 1] || 256;
          const area = w * h;
          if (area >= maxArea) {
            maxArea = area;
            bestSize = buffer.readUInt32LE(entryOffset + 8);
            bestOffset = buffer.readUInt32LE(entryOffset + 12);
          }
        }
      }

      if (bestOffset + bestSize <= buffer.length) {
        const sub = buffer.slice(bestOffset, bestOffset + bestSize);
        if (sub.length >= 8 && sub[0] === 0x89 && sub[1] === 0x50 && sub[2] === 0x4e && sub[3] === 0x47) {
          return sub;
        }
        if (sub.length >= 40 && sub.readUInt32LE(0) === 40) {
          const bmpHeader = Buffer.alloc(14);
          bmpHeader.write('BM', 0);
          bmpHeader.writeUInt32LE(14 + bestSize, 2);
          bmpHeader.writeUInt32LE(54, 10);
          const dib = Buffer.from(sub);
          const dibHeight = dib.readInt32LE(8);
          dib.writeInt32LE(Math.floor(dibHeight / 2), 8);
          return Buffer.concat([bmpHeader, dib]);
        }
        return sub;
      }
    }
  }
  return buffer;
}

export async function createCropVariantAction(rawPayload: unknown) {
  const actor = await requirePermission('media', 'edit');
  const payload = mediaCropVariantSchema.parse(rawPayload);

  const sql = getPostgresClient();
  const [asset] = await sql`
    SELECT id, filename, mime_type, media_type, storage_path, width, height
    FROM cic_media_assets WHERE id = ${payload.assetId} AND deleted_at IS NULL
  `;
  if (!asset) throw new Error('Không tìm thấy tệp Media.');

  if (asset.media_type !== 'image' && !String(asset.mime_type).startsWith('image/')) {
    throw new Error('Chỉ có thể cắt (crop) các tệp hình ảnh.');
  }

  const { data, error } = await createSupabaseAdminClient()
    .storage.from(MEDIA_BUCKET)
    .download(String(asset.storage_path));
  if (error || !data) {
    throw new Error(`Không thể đọc ảnh gốc từ kho lưu trữ: ${error?.message || 'Lỗi tải tệp'}`);
  }

  const rawBuffer = Buffer.from(await data.arrayBuffer());
  const buffer = extractImageBuffer(rawBuffer);
  const sharp = (await import('sharp')).default;

  // Normalize EXIF orientation + explicit rotation BEFORE reading metadata so
  // extract() always operates on the exact post-rotation pixel dimensions.
  const normalizedRotate = ((Math.round(payload.rotate || 0) % 360) + 360) % 360;
  let workingBuffer = buffer;
  try {
    const pipeline = sharp(buffer).rotate();
    workingBuffer =
      normalizedRotate !== 0 ? await pipeline.rotate(normalizedRotate).toBuffer() : await pipeline.toBuffer();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Không thể giải mã định dạng ảnh (${asset.filename}): ${msg}`);
  }

  const img = sharp(workingBuffer);
  let meta;
  try {
    meta = await img.metadata();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Không thể giải mã định dạng ảnh (${asset.filename}): ${msg}`);
  }

  const imgWidth = meta.width || Number(asset.width) || 1000;
  const imgHeight = meta.height || Number(asset.height) || 1000;

  const left = Math.max(0, Math.min(Math.round(payload.crop.x), imgWidth - 1));
  const top = Math.max(0, Math.min(Math.round(payload.crop.y), imgHeight - 1));
  const cropWidth = Math.max(1, Math.min(Math.round(payload.crop.width), imgWidth - left));
  const cropHeight = Math.max(1, Math.min(Math.round(payload.crop.height), imgHeight - top));

  const webpBuffer = await img
    .extract({ left, top, width: cropWidth, height: cropHeight })
    .webp({ quality: 90 })
    .toBuffer();

  const presetSlug = payload.presetName.toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
  const variantPath = `${payload.locale}/variants/${payload.assetId}-${presetSlug}-${randomUUID().slice(0, 8)}.webp`;

  const { error: uploadError } = await createSupabaseAdminClient()
    .storage.from(MEDIA_BUCKET)
    .upload(variantPath, webpBuffer, {
      contentType: 'image/webp',
      upsert: true,
      cacheControl: '3600',
    });
  if (uploadError) {
    throw new Error(`Không thể lưu biến thể vào kho lưu trữ: ${uploadError.message}`);
  }

  try {
    const { variantId, oldStoragePath } = await saveMediaCropVariant(
      {
        assetId: payload.assetId,
        presetName: payload.presetName,
        width: cropWidth,
        height: cropHeight,
        format: 'webp',
        storagePath: variantPath,
        fileSizeBytes: webpBuffer.length,
        focalX: payload.focalX ?? null,
        focalY: payload.focalY ?? null,
      },
      actor
    );

    if (oldStoragePath && oldStoragePath !== variantPath) {
      await createSupabaseAdminClient().storage.from(MEDIA_BUCKET).remove([oldStoragePath]);
    }

    refresh();
    return { variantId, storagePath: variantPath, width: cropWidth, height: cropHeight, fileSizeBytes: webpBuffer.length };
  } catch (err) {
    await createSupabaseAdminClient().storage.from(MEDIA_BUCKET).remove([variantPath]);
    throw err;
  }
}

export async function saveMediaFocalPointAction(rawPayload: unknown) {
  const actor = await requirePermission('media', 'edit');
  const payload = mediaFocalPointSchema.parse(rawPayload);
  await saveAssetFocalPoint(payload.assetId, payload.focalX, payload.focalY, actor);
  refresh();
}

export async function deleteMediaVariantAction(rawVariantId: unknown) {
  const actor = await requirePermission('media', 'edit');
  const variantId = mediaIdSchema.parse(rawVariantId);
  const { storagePath } = await deleteMediaVariant(variantId, actor);
  if (storagePath) {
    await createSupabaseAdminClient().storage.from(MEDIA_BUCKET).remove([storagePath]);
  }
  refresh();
}


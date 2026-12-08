import React, { useRef, useState } from 'react';
import { ImagePlus, RefreshCw, Trash2, Upload } from 'lucide-react';
import { processImageFile, type UploadedImageItem } from '../utils/imageUtils';

interface ImageUploaderProps {
  id: string;
  label: string;
  hint?: string;
  images: UploadedImageItem[];
  maxImages?: number;
  onChange: (images: UploadedImageItem[]) => void;
  onError?: (message: string) => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  id,
  label,
  hint,
  images,
  maxImages = 4,
  onChange,
  onError,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceIndexRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    setIsProcessing(true);
    try {
      const files = Array.from(fileList);

      if (replaceIndexRef.current !== null) {
        const targetIndex = replaceIndexRef.current;
        replaceIndexRef.current = null;
        const processed = await processImageFile(files[0]);
        const next = [...images];
        next[targetIndex] = processed;
        onChange(next);
        return;
      }

      if (maxImages === 1) {
        const processed = await processImageFile(files[0]);
        onChange([processed]);
        return;
      }

      const remainingSlots = maxImages - images.length;
      const selected = files.slice(0, Math.max(0, remainingSlots));
      if (selected.length === 0) {
        onError?.(`Maksimum ${maxImages} şəkil yükləmək mümkündür.`);
        return;
      }

      const processedItems = await Promise.all(selected.map((f) => processImageFile(f)));
      onChange([...images, ...processedItems]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Şəkil yüklənərkən xəta baş verdi.';
      onError?.(msg);
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const triggerAdd = () => {
    replaceIndexRef.current = null;
    fileInputRef.current?.click();
  };

  const triggerReplace = (index: number) => {
    replaceIndexRef.current = index;
    fileInputRef.current?.click();
  };

  const handleRemove = (index: number) => {
    const next = images.filter((_, i) => i !== index);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor={id} className="block text-sm font-semibold text-[#1E293B]">
          {label}
        </label>
        {hint && <p className="mt-1 text-sm text-[#64748B]">{hint}</p>}
      </div>

      <input
        id={id}
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={maxImages > 1}
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {images.length === 0 ? (
        <button
          type="button"
          onClick={triggerAdd}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          disabled={isProcessing}
          className={`w-full rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 ${
            isDragging
              ? 'border-[#2563EB] bg-blue-50/70'
              : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#2563EB]/60 hover:bg-blue-50/30'
          }`}
        >
          <div className="mx-auto flex max-w-md flex-col items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white border border-[#E2E8F0] text-[#2563EB]">
              <Upload className="h-5 w-5" />
            </div>
            <div className="text-sm font-medium text-[#1E293B]">
              {isProcessing ? 'Şəkil hazırlanır...' : 'Şəkil seçmək üçün klikləyin və ya bura sürüşdürün'}
            </div>
            <p className="text-xs text-[#64748B]">
              JPG, PNG formatları dəstəklənir {maxImages > 1 ? `· Maksimum ${maxImages} şəkil` : ''}
            </p>
          </div>
        </button>
      ) : (
        <div className="space-y-3">
          <div className={`grid gap-4 ${images.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
            {images.map((img, index) => (
              <div
                key={img.id}
                className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]"
              >
                <div className="relative aspect-[16/10] w-full bg-white">
                  <img
                    src={img.previewUrl}
                    alt={`${label} - ${index + 1}`}
                    className="h-full w-full object-contain p-2"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-[#E2E8F0] bg-white px-3.5 py-2.5">
                  <span className="truncate text-xs font-medium text-[#475569]">
                    {images.length > 1 ? `${index + 1}-ci şəkil · ` : ''}
                    {img.name}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => triggerReplace(index)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1E293B] transition-colors hover:bg-[#F8FAFC] hover:border-[#CBD5E1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-[#64748B]" />
                      Şəkli dəyiş
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(index)}
                      aria-label="Şəkli sil"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 hover:border-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Sil
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {maxImages > 1 && images.length < maxImages && (
            <button
              type="button"
              onClick={triggerAdd}
              disabled={isProcessing}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium text-[#1E293B] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] whitespace-nowrap shrink-0"
            >
              <ImagePlus className="h-4 w-4 text-[#2563EB]" />
              Əlavə şəkil yüklə ({images.length}/{maxImages})
            </button>
          )}
        </div>
      )}
    </div>
  );
};

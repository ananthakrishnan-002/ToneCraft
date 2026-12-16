import React, { useRef, useState } from 'react';
import { ImagePlus, Maximize2, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
import { SmartImageFitter } from './SmartImageFitter';
import { Button } from './ui';

export interface ImageUploadBoxProps {
  label?: string;
  helperText?: string;
  imageUrl: string;
  onImageChange: (url: string, file?: File) => void;
  buttonLabel?: string;
  aspectClassName?: string;
}

export const ImageUploadBox: React.FC<ImageUploadBoxProps> = ({
  label,
  helperText = 'Supports JPG, PNG, or WEBP images from your device',
  imageUrl,
  onImageChange,
  buttonLabel = 'Browse Image',
  aspectClassName = 'h-52',
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [fitterOpen, setFitterOpen] = useState(false);

  // Revoke previous local blob URLs so browser memory stays clean
  const revokeIfBlobUrl = (url: string) => {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  };

  // Validate that the chosen file is an image and emit an object URL
  const processSelectedFile = (file: File | undefined) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, or WEBP).');
      return;
    }

    setError('');
    revokeIfBlobUrl(imageUrl);
    const objectUrl = URL.createObjectURL(file);
    onImageChange(objectUrl, file);
  };

  const handleFileInputChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFile = event.target.files?.[0];
    processSelectedFile(selectedFile);
    // Reset input value so re-selecting the same file still fires onChange
    event.target.value = '';
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const droppedFile = event.dataTransfer.files?.[0];
    processSelectedFile(droppedFile);
  };

  const handleClear = () => {
    setError('');
    revokeIfBlobUrl(imageUrl);
    onImageChange('');
  };

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
          {label}
        </label>
      )}

      {/* Hidden standard HTML file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {imageUrl ? (
        /* Active image preview with Replace and Remove actions */
        <div className="overflow-hidden rounded-2xl border border-[#E5DFD5] bg-white dark:border-[#323238] dark:bg-[#1E1E22]">
          <div className={`relative w-full bg-[#F3EFE8] dark:bg-[#18181B] ${aspectClassName}`}>
            <img
              src={imageUrl}
              alt={label || 'Uploaded preview'}
              className="h-full w-full object-contain bg-white"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DFD5] bg-[#F8F6F2] px-3.5 py-2.5 dark:border-[#323238] dark:bg-[#252529]">
            <span className="text-xs font-medium text-[#666666] dark:text-[#A1A1AA]">
              Image ready
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFitterOpen(true)}
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Fit / White BG
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Replace
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClear}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </Button>
            </div>
          </div>
        </div>
      ) : (
        /* Empty drag-and-drop / click-to-browse target */
        <div
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-colors ${
            isDragging
              ? 'border-[#8570B5] bg-[#EEE9F6]/60 dark:border-[#9D88CE] dark:bg-[#2E293D]/60'
              : 'border-[#D6CEC0] bg-white hover:border-[#8570B5] hover:bg-[#F8F6F2] dark:border-[#3A3A42] dark:bg-[#1E1E22] dark:hover:border-[#9D88CE]'
          }`}
        >
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#EEE9F6] text-[#8570B5] dark:bg-[#2E293D] dark:text-[#C5B6E8]">
            {isDragging ? (
              <UploadCloud className="h-5 w-5" />
            ) : (
              <ImagePlus className="h-5 w-5" />
            )}
          </div>
          <p className="text-sm font-medium text-[#252525] dark:text-[#F5F3EF]">
            Drag & drop an image here, or{' '}
            <span className="text-[#8570B5] underline underline-offset-2 dark:text-[#C5B6E8]">
              {buttonLabel.toLowerCase()}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#858585] dark:text-[#A1A1AA]">
            {helperText}
          </p>
        </div>
      )}

      {error && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      {fitterOpen && imageUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4">
          <div className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 shadow-xl dark:bg-[#252529]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-[#F5F3EF]">
                Fit Image & White Background
              </h3>
              <button
                type="button"
                onClick={() => setFitterOpen(false)}
                className="text-sm font-bold text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-[#A1A1AA]">
              Zoom out to shrink oversized images onto a clean white background, or drag to center.
            </p>
            <SmartImageFitter
              imageSrc={imageUrl}
              targetWidth={768}
              targetHeight={1024}
              onCancel={() => setFitterOpen(false)}
              onApply={(fittedFile, previewUrl) => {
                revokeIfBlobUrl(imageUrl);
                onImageChange(previewUrl, fittedFile);
                setFitterOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
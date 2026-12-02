"use client";

import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { ProductThumb } from "@/components/shared/product-thumb";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getDemoImages, getProductImagesForDisplay } from "@/lib/product-images";
import { cn } from "@/lib/utils";

interface ProductImageProps {
  /** Saved images are shown first; demo images are used only when none are saved. */
  imageUrls: readonly string[] | undefined;
  name: string;
  seed: string;
  productId: string;
}

interface PreviewProps extends Omit<ProductImageProps, "imageUrls" | "productId"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  images: string[];
  fallbackImages: string[];
  index: number;
  onIndexChange: (index: number) => void;
}

function ProductImagePreviewDialog({
  open,
  onOpenChange,
  images,
  name,
  seed,
  fallbackImages,
  index,
  onIndexChange,
}: PreviewProps) {
  const current = images[index] ?? images[0];
  const step = (delta: number) =>
    onIndexChange((index + delta + images.length) % images.length);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" className="max-w-[min(94vw,72rem)]">
        <DialogHeader>
          <DialogTitle>
            {name} — image {index + 1} of {images.length}
          </DialogTitle>
          <DialogDescription>
            Product image shown at its original aspect ratio. Select a
            thumbnail to view another image.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="bg-muted/20">
          <div className="grid min-h-64 place-items-center rounded-lg border bg-white p-2 sm:p-4">
            <ProductThumb
              seed={seed}
              imageUrl={current}
              fallbackImageUrl={fallbackImages[index] ?? fallbackImages[0]}
              variant={index}
              alt={`${name}, image ${index + 1}`}
              className="mx-auto aspect-[4/3] max-h-[62dvh] w-full max-w-4xl rounded-md object-contain"
            />
          </div>
          {images.length > 1 ? (
            <div className="mt-3 flex items-center justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Previous image"
                onClick={() => step(-1)}
              >
                <ChevronLeftIcon />
              </Button>
              <div className="scrollbar-thin flex max-w-full flex-wrap justify-center gap-2 overflow-x-auto">
                {images.map((src, i) => (
                  <button
                    key={`${i}-${src}`}
                    type="button"
                    aria-label={`Show image ${i + 1}`}
                    aria-current={i === index}
                    onClick={() => onIndexChange(i)}
                    className={cn(
                      "size-14 shrink-0 overflow-hidden rounded-md border-2 transition hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      i === index ? "border-primary" : "border-transparent",
                    )}
                  >
                    <ProductThumb
                      seed={seed}
                      imageUrl={src}
                      fallbackImageUrl={fallbackImages[i] ?? fallbackImages[0]}
                      variant={i}
                      alt={`${name}, image ${i + 1} thumbnail`}
                      className="size-full object-contain"
                    />
                  </button>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Next image"
                onClick={() => step(1)}
              >
                <ChevronRightIcon />
              </Button>
            </div>
          ) : null}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

/** Compact clickable thumbnail for the product listing table. */
export function ProductImageCell({ imageUrls, name, seed, productId }: ProductImageProps) {
  const images = getProductImagesForDisplay(productId, imageUrls);
  const fallbackImages = getDemoImages(productId);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  if (images.length === 0) {
    return (
      <ProductThumb
        seed={seed}
        alt={`${name} has no image`}
        className="bg-muted/30 size-11 shrink-0 rounded-md border"
      />
    );
  }

  return (
    <>
      <button
        type="button"
        title="View product image"
        aria-label={`View ${name} image`}
        onClick={(event) => {
          event.stopPropagation();
          setPreviewIndex(0);
        }}
        className="relative block size-11 shrink-0 overflow-hidden rounded-md border border-border bg-white transition hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <ProductThumb
          seed={seed}
          imageUrl={images[0]}
          fallbackImageUrl={fallbackImages[0]}
          alt={`${name} image`}
          className="size-full object-contain"
        />
        {images.length > 1 ? (
          <span className="bg-foreground/75 absolute right-0 bottom-0 rounded-tl px-1 text-[10px] leading-4 text-white">
            +{images.length - 1}
          </span>
        ) : null}
      </button>
      {previewIndex !== null ? (
        <ProductImagePreviewDialog
          open
          onOpenChange={(open) => !open && setPreviewIndex(null)}
          images={images}
          fallbackImages={fallbackImages}
          name={name}
          seed={seed}
          index={previewIndex}
          onIndexChange={setPreviewIndex}
        />
      ) : null}
    </>
  );
}

/** Larger gallery used in the View Product popup, with a click-to-zoom preview. */
export function ProductImageGallery({
  imageUrls,
  name,
  seed,
  productId,
}: ProductImageProps) {
  const images = getProductImagesForDisplay(productId, imageUrls);
  const fallbackImages = getDemoImages(productId);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  return (
    <section aria-label="Product images" className="space-y-2">
      <p className="text-muted-foreground text-xs font-medium">
        Product images
      </p>
      {images.length === 0 ? (
        <div className="bg-muted/30 flex items-center gap-3 rounded-lg border p-3 text-sm">
          <ProductThumb
            seed={seed}
            alt="No product image"
            className="size-16 shrink-0 rounded-md border"
          />
          <span className="text-muted-foreground">
            No image has been uploaded for this product.
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {images.map((src, i) => (
            <button
              key={`${i}-${src}`}
              type="button"
              title="View full-size image"
              aria-label={`View ${name} image ${i + 1} of ${images.length}`}
              onClick={() => setPreviewIndex(i)}
              className="aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-md border border-border bg-white transition hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <ProductThumb
                seed={seed}
                imageUrl={src}
                fallbackImageUrl={fallbackImages[i] ?? fallbackImages[0]}
                variant={i}
                alt={`${name}, image ${i + 1}`}
                className="size-full object-contain"
              />
            </button>
          ))}
        </div>
      )}
      {previewIndex !== null && images.length > 0 ? (
        <ProductImagePreviewDialog
          open
          onOpenChange={(open) => !open && setPreviewIndex(null)}
          images={images}
          fallbackImages={fallbackImages}
          name={name}
          seed={seed}
          index={previewIndex}
          onIndexChange={setPreviewIndex}
        />
      ) : null}
    </section>
  );
}

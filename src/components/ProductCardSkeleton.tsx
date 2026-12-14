// src/components/ProductCardSkeleton.tsx
import React from "react";

export const ProductCardSkeleton = () => {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-black/5 bg-white">
      <div className="relative aspect-[3/4] w-full animate-pulse bg-muted"></div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-muted"></div>
        <div className="h-3 w-1/2 animate-pulse rounded bg-muted"></div>
        <div className="mt-1 h-4 w-1/3 animate-pulse rounded bg-muted"></div>
        <div className="mt-2 flex gap-1.5">
          <div className="h-7 flex-1 animate-pulse rounded-full bg-muted"></div>
          <div className="h-7 flex-1 animate-pulse rounded-full bg-muted"></div>
        </div>
        <div className="mt-1 h-9 w-full animate-pulse rounded-full bg-muted"></div>
      </div>
    </div>
  );
};

export default ProductCardSkeleton;

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { Product } from "@/lib/types";
import { CloseIcon } from "./icons";

export default function Preview3DModal({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const hasRealModel = !!product.modelUrl;

  return (
    <div className="preview3d fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-black/80" onClick={onClose} />
      <div className="relative max-w-2xl mx-auto mt-10 md:mt-16 mb-10 bg-panel border border-line overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div>
            <p className="text-xs uppercase tracking-widest text-cream/60">
              3D Preview
            </p>
            <h3 className="font-display text-xl uppercase leading-tight">
              {product.name}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center bg-black/50 hover:bg-black/70 transition-colors"
          >
            <CloseIcon />
          </button>
        </div>

        {hasRealModel ? (
          <RealModelViewer modelUrl={product.modelUrl!} name={product.name} />
        ) : (
          <FlatImageSpin product={product} />
        )}
      </div>
    </div>
  );
}

function RealModelViewer({
  modelUrl,
  name,
}: {
  modelUrl: string;
  name: string;
}) {
  const viewerRef = useRef<HTMLElement & Record<string, unknown>>(null);
  const DEFAULT_ORBIT = "0deg 75deg 105%";

  const resetView = useCallback(() => {
    const el = viewerRef.current;
    if (el) {
      el.cameraOrbit = DEFAULT_ORBIT;
    }
  }, []);

  return (
    <>
      <div className="relative h-[420px] md:h-[480px] bg-black/20">
        <model-viewer
          ref={viewerRef}
          src={modelUrl}
          alt={`3D preview of ${name}`}
          camera-controls
          auto-rotate
          shadow-intensity="1"
          exposure="1"
          camera-orbit="0deg 75deg 105%"
          style={{ width: "100%", height: "100%" }}
        />
      </div>
      <div className="flex items-center justify-between px-5 py-4 border-t border-line">
        <p className="text-cream/50 text-xs">
          Drag to rotate · scroll or pinch to zoom
        </p>
        <button
          onClick={resetView}
          className="btn-outline text-xs px-3 py-2 transition-colors"
        >
          Reset view
        </button>
      </div>
    </>
  );
}

function FlatImageSpin({ product }: { product: Product }) {
  const [rotateY, setRotateY] = useState(0);
  const [rotateX, setRotateX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const lastPos = useRef({ x: 0, y: 0 });
  const autoSpin = useRef(true);

  // Gentle idle spin until the user takes control
  useEffect(() => {
    let raf: number;
    const tick = () => {
      if (autoSpin.current && !dragging) {
        setRotateY((r) => r + 0.25);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dragging]);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    setDragging(true);
    autoSpin.current = false;
    lastPos.current = { x: e.clientX, y: e.clientY };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastPos.current.x;
      const dy = e.clientY - lastPos.current.y;
      lastPos.current = { x: e.clientX, y: e.clientY };
      setRotateY((r) => r + dx * 0.5);
      setRotateX((r) => Math.max(-25, Math.min(25, r - dy * 0.3)));
    },
    [dragging]
  );

  const handlePointerUp = useCallback(() => {
    setDragging(false);
  }, []);

  const resetView = useCallback(() => {
    setRotateY(0);
    setRotateX(0);
    autoSpin.current = true;
  }, []);

  return (
    <>
      <div
        className="relative h-[420px] md:h-[480px] flex items-center justify-center bg-black/20 cursor-grab active:cursor-grabbing touch-none select-none"
        style={{ perspective: "1200px" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div
          className="relative w-[260px] h-[340px] md:w-[300px] md:h-[390px]"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
            transition: dragging ? "none" : "transform 0.15s linear",
          }}
        >
          {/* Front face — the actual hand-painted shirt */}
          <div
            className="absolute inset-0 overflow-hidden shadow-2xl"
            style={{ backfaceVisibility: "hidden" }}
          >
            <Image
              src={product.img}
              alt={product.name}
              width={600}
              height={780}
              className="w-full h-full object-cover"
              draggable={false}
            />
          </div>
          {/* Back face — no back photography exists yet, so this is a
              stylized placeholder rather than a real back view */}
          <div
            className="absolute inset-0 overflow-hidden shadow-2xl bg-bgDeep flex flex-col items-center justify-center gap-3"
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
          >
            <Image
              src="/images/logo.png"
              alt="Draev"
              width={64}
              height={64}
              className="opacity-70"
            />
            <p className="text-cream/50 text-xs uppercase tracking-widest px-6 text-center">
              Back view not photographed yet
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between px-5 py-4 border-t border-line">
        <p className="text-cream/50 text-xs">
          Drag to rotate — release to keep exploring
        </p>
        <button
          onClick={resetView}
          className="btn-outline text-xs px-3 py-2 transition-colors"
        >
          Reset view
        </button>
      </div>
    </>
  );
}

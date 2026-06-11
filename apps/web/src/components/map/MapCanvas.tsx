'use client';

import { forwardRef, useImperativeHandle, useRef, type ReactNode } from 'react';
import {
  TransformComponent,
  TransformWrapper,
  type ReactZoomPanPinchRef,
} from 'react-zoom-pan-pinch';

import { cn } from '@/lib/cn';

export type MapCanvasHandle = {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
  zoomToElement: (element: Element, scale?: number) => void;
  /**
   * Whether the underlying transform has finished measuring its wrapper/content.
   * `zoomToElement` is a no-op until this is true, which happens a few frames
   * after a fresh mount (e.g. right after a floor change remounts the canvas).
   */
  isReady: () => boolean;
};

type MapCanvasProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Pan/zoom container for the floor plan.
 * The transform state lives inside react-zoom-pan-pinch — we expose
 * imperative controls (zoom in/out/reset) to the chrome via a ref.
 */
export const MapCanvas = forwardRef<MapCanvasHandle, MapCanvasProps>(function MapCanvas(
  { children, className },
  ref,
) {
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => transformRef.current?.zoomIn(0.2),
      zoomOut: () => transformRef.current?.zoomOut(0.2),
      reset: () => transformRef.current?.resetTransform(),
      zoomToElement: (element, scale = 2) =>
        transformRef.current?.zoomToElement(element as HTMLElement, scale, 400),
      isReady: () => {
        const instance = transformRef.current?.instance;
        const wrapper = instance?.wrapperComponent;
        return Boolean(wrapper && instance?.contentComponent && wrapper.offsetWidth > 0);
      },
    }),
    [],
  );

  return (
    <TransformWrapper
      ref={transformRef}
      minScale={0.4}
      maxScale={6}
      initialScale={1}
      wheel={{ step: 0.1 }}
      doubleClick={{ mode: 'reset' }}
      smooth
      limitToBounds={false}
    >
      <TransformComponent
        wrapperClass={cn('!h-full !w-full', className)}
        contentClass="!h-full !w-full flex items-center justify-center"
      >
        {children}
      </TransformComponent>
    </TransformWrapper>
  );
});

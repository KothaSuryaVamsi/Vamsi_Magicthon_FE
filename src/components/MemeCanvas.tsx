import { useEffect, useRef, useImperativeHandle, forwardRef, useCallback, useState } from "react";
import { fabric } from "fabric";
import templates from "../constants/meme-templates.json";

const CANVAS_SIZE = 600;
const TEXT_PADDING = 30;
const MAX_TEXT_WIDTH = CANVAS_SIZE - TEXT_PADDING * 2;

interface Props {
  imageUrl: string;
  captionTop: string;
  captionBottom: string;
  templateId: string;
}

export interface MemeCanvasHandle {
  exportPNG: () => string;
  exportFrames: () => string[];
  getCanvasJSON: () => object;
  setFont: (font: string) => void;
  setFontSize: (size: number) => void;
  setColor: (color: string) => void;
  addSticker: (emoji: string) => void;
}

export const MemeCanvas = forwardRef<MemeCanvasHandle, Props>(
  ({ imageUrl, captionTop, captionBottom, templateId }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const fabricRef = useRef<fabric.Canvas | null>(null);
    const historyRef = useRef<string[]>([]);
    const historyIndexRef = useRef(-1);
    const [canvasScale, setCanvasScale] = useState(1);

    // Responsive scaling — measure wrapper width and scale canvas down
    useEffect(() => {
      const updateScale = () => {
        if (!wrapperRef.current) return;
        const wrapperWidth = wrapperRef.current.clientWidth;
        setCanvasScale(Math.min(1, wrapperWidth / CANVAS_SIZE));
      };
      updateScale();
      window.addEventListener("resize", updateScale);
      return () => window.removeEventListener("resize", updateScale);
    }, []);

    const saveHistory = useCallback(() => {
      if (!fabricRef.current) return;
      const json = JSON.stringify(fabricRef.current.toJSON());
      historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
      historyRef.current.push(json);
      historyIndexRef.current = historyRef.current.length - 1;
    }, []);

    const applyToText = useCallback((fn: (obj: fabric.IText) => void) => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const active = canvas.getActiveObject();
      if (active && (active.type === "i-text" || active.type === "textbox")) {
        fn(active as fabric.IText);
        canvas.renderAll();
        saveHistory();
      } else {
        canvas.getObjects().forEach((obj) => {
          if (obj.type === "i-text" || obj.type === "textbox") fn(obj as fabric.IText);
        });
        canvas.renderAll();
        saveHistory();
      }
    }, [saveHistory]);

    useImperativeHandle(ref, () => ({
      exportPNG: () => fabricRef.current?.toDataURL({ format: "png", quality: 1 }) ?? "",
      exportFrames: () => {
        const canvas = fabricRef.current;
        if (!canvas) return [];
        const textObjects = canvas.getObjects().filter((o) => o.type === "i-text" || o.type === "textbox");
        const frames: string[] = [];
        // Frame 1: image only
        textObjects.forEach((o) => o.set("opacity", 0));
        canvas.renderAll();
        frames.push(canvas.toDataURL({ format: "png" }));
        // Frame 2: top text
        if (textObjects[0]) textObjects[0].set("opacity", 1);
        canvas.renderAll();
        frames.push(canvas.toDataURL({ format: "png" }));
        // Frame 3: all text
        textObjects.forEach((o) => o.set("opacity", 1));
        canvas.renderAll();
        frames.push(canvas.toDataURL({ format: "png" }));
        // Frame 4: hold
        frames.push(canvas.toDataURL({ format: "png" }));
        return frames;
      },
      getCanvasJSON: () => ({ ...fabricRef.current?.toJSON(), template_id: templateId }),
      setFont: (font: string) => applyToText((obj) => obj.set("fontFamily", font)),
      setFontSize: (size: number) => applyToText((obj) => obj.set("fontSize", size)),
      setColor: (color: string) => applyToText((obj) => obj.set("fill", color)),
      addSticker: (emoji: string) => {
        const canvas = fabricRef.current;
        if (!canvas) return;
        const text = new fabric.IText(emoji, {
          left: CANVAS_SIZE / 2,
          top: CANVAS_SIZE / 2,
          fontSize: 60,
          originX: "center",
          originY: "center",
        });
        canvas.add(text);
        canvas.setActiveObject(text);
        canvas.renderAll();
        saveHistory();
      },
    }));

    useEffect(() => {
      if (!canvasRef.current) return;

      const canvas = new fabric.Canvas(canvasRef.current, {
        width: CANVAS_SIZE,
        height: CANVAS_SIZE,
        selection: true,
        backgroundColor: "#000",
      });
      fabricRef.current = canvas;

      const template = templates.find((t) => t.id === templateId) ?? templates[0];

      fabric.Image.fromURL(imageUrl, (img) => {
        // CONTAIN: fit entire image within canvas without cropping
        const scale = Math.min(CANVAS_SIZE / (img.width || 1), CANVAS_SIZE / (img.height || 1));
        img.set({
          scaleX: scale,
          scaleY: scale,
          left: CANVAS_SIZE / 2,
          top: CANVAS_SIZE / 2,
          originX: "center",
          originY: "center",
          selectable: false,
          evented: false,
        });
        canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas));

        // Add top text
        if (template.layout.text_top && captionTop) {
          const cfg = template.layout.text_top as any;
          const w = cfg.width ? (parseFloat(cfg.width) / 100) * CANVAS_SIZE : MAX_TEXT_WIDTH;
          canvas.add(createTextbox(captionTop, {
            left: (parseFloat(cfg.x) / 100) * CANVAS_SIZE,
            top: (parseFloat(cfg.y) / 100) * CANVAS_SIZE,
            width: w,
            originX: cfg.originX || "center",
            fontFamily: cfg.fontFamily,
            fontSize: Math.min(cfg.fontSize, 40),
            fill: cfg.fill,
            stroke: cfg.stroke || "",
            strokeWidth: cfg.strokeWidth || 0,
            textAlign: cfg.textAlign,
          }));
        }

        // Add bottom text
        if (template.layout.text_bottom && captionBottom) {
          const cfg = template.layout.text_bottom as any;
          const w = cfg.width ? (parseFloat(cfg.width) / 100) * CANVAS_SIZE : MAX_TEXT_WIDTH;
          canvas.add(createTextbox(captionBottom, {
            left: (parseFloat(cfg.x) / 100) * CANVAS_SIZE,
            top: (parseFloat(cfg.y) / 100) * CANVAS_SIZE,
            width: w,
            originX: cfg.originX || "center",
            fontFamily: cfg.fontFamily,
            fontSize: Math.min(cfg.fontSize, 40),
            fill: cfg.fill,
            stroke: cfg.stroke || "",
            strokeWidth: cfg.strokeWidth || 0,
            textAlign: cfg.textAlign,
          }));
        }

        canvas.renderAll();
        saveHistory();
      }, { crossOrigin: "anonymous" });

      // Undo/Redo
      const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "z") {
          e.preventDefault();
          if (historyIndexRef.current > 0) {
            historyIndexRef.current -= 1;
            canvas.loadFromJSON(historyRef.current[historyIndexRef.current], canvas.renderAll.bind(canvas));
          }
        }
        if ((e.ctrlKey || e.metaKey) && e.key === "y") {
          e.preventDefault();
          if (historyIndexRef.current < historyRef.current.length - 1) {
            historyIndexRef.current += 1;
            canvas.loadFromJSON(historyRef.current[historyIndexRef.current], canvas.renderAll.bind(canvas));
          }
        }
      };

      document.addEventListener("keydown", handleKeyDown);
      canvas.on("object:modified", saveHistory);

      return () => {
        document.removeEventListener("keydown", handleKeyDown);
        canvas.dispose();
      };
    }, [imageUrl, captionTop, captionBottom, templateId, saveHistory]);

    return (
      <div ref={wrapperRef} className="w-full">
        <div className="mx-auto" style={{ width: CANVAS_SIZE * canvasScale, height: CANVAS_SIZE * canvasScale }}>
          <div
            className="rounded-lg overflow-hidden"
            style={{
              width: CANVAS_SIZE,
              height: CANVAS_SIZE,
              transform: `scale(${canvasScale})`,
              transformOrigin: "top left",
            }}
          >
            <canvas ref={canvasRef} />
          </div>
        </div>
      </div>
    );
  }
);

MemeCanvas.displayName = "MemeCanvas";

function createTextbox(text: string, opts: {
  left: number; top: number; width: number; originX: string;
  fontSize: number; fontFamily: string;
  fill: string; stroke: string; strokeWidth: number; textAlign: string;
}): fabric.Textbox {
  return new fabric.Textbox(text.toUpperCase(), {
    left: opts.left,
    top: opts.top,
    width: opts.width,
    originX: opts.originX as any,
    originY: "center",
    fontFamily: opts.fontFamily,
    fontSize: opts.fontSize,
    fill: opts.fill,
    stroke: opts.stroke || undefined,
    strokeWidth: opts.strokeWidth,
    textAlign: opts.textAlign,
    editable: true,
    splitByGrapheme: false,
    shadow: new fabric.Shadow({ color: "rgba(0,0,0,0.8)", blur: 4, offsetX: 1, offsetY: 1 }),
    paintFirst: "stroke",
  });
}

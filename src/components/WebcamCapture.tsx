import { useRef, useCallback, useState } from "react";
import Webcam from "react-webcam";

interface Props {
  onCapture: (file: File) => void;
  onClose: () => void;
}

export function WebcamCapture({ onCapture, onClose }: Props) {
  const webcamRef = useRef<Webcam>(null);
  const [error, setError] = useState<string | null>(null);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (!imageSrc) return;
    fetch(imageSrc)
      .then((res) => res.blob())
      .then((blob) => {
        const file = new File([blob], "webcam-capture.jpg", { type: "image/jpeg" });
        onCapture(file);
      });
  }, [onCapture]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label="Webcam capture">
      <div className="bg-surface-elevated rounded-xl p-4 max-w-lg w-full">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Take a Photo</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl" aria-label="Close webcam">×</button>
        </div>
        {error ? (
          <p className="text-red-400 text-center py-8">{error}</p>
        ) : (
          <Webcam
            ref={webcamRef}
            audio={false}
            screenshotFormat="image/jpeg"
            className="w-full rounded-lg"
            onUserMediaError={() => setError("Camera access denied.")}
          />
        )}
        <button
          onClick={capture}
          disabled={!!error}
          className="w-full mt-4 py-3 bg-brand rounded-lg font-semibold hover:bg-brand-dark transition disabled:opacity-50"
          aria-label="Snap photo"
        >
          📷 Snap
        </button>
      </div>
    </div>
  );
}

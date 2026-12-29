import { useEffect, useState } from 'react';

interface WaterlineLoaderProps {
  sceneReady: boolean;
  onFinished: () => void;
}

export function WaterlineLoader({ sceneReady, onFinished }: WaterlineLoaderProps) {
  const [progress, setProgress] = useState(18);
  const [parting, setParting] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (sceneReady) {
          return Math.min(100, prev + 20);
        }
        return Math.min(82, prev + 8);
      });
    }, 70);
    return () => window.clearInterval(timer);
  }, [sceneReady]);

  useEffect(() => {
    if (progress >= 100 && sceneReady && !parting) {
      const t = window.setTimeout(() => setParting(true), 150);
      return () => window.clearTimeout(t);
    }
  }, [progress, sceneReady, parting]);

  useEffect(() => {
    if (!parting) return;
    const t = window.setTimeout(() => onFinished(), 820);
    return () => window.clearTimeout(t);
  }, [parting, onFinished]);

  return (
    <div className={`waterline-loader ${parting ? 'parting' : ''}`} aria-hidden={parting}>
      <div className="loader-half loader-top">
        <div className="loader-brand-wrap">
          <h1 className="loader-brand">HALCYON</h1>
          <p className="loader-tagline">COASTAL FERRY LINE · PORT AURELIA TO ISLE OF MARIS</p>
        </div>
      </div>

      <div className="loader-line-track">
        <div className="loader-line-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="loader-half loader-bottom">
        <div className="loader-reflection" aria-hidden="true">
          HALCYON
        </div>
      </div>
    </div>
  );
}

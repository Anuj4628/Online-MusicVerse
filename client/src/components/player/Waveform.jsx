import { useEffect, useRef } from 'react';

const Waveform = ({ analyser, isPlaying }) => {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const barCount = 32;

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / barCount) * 0.6;
      const gap = (canvas.width / barCount) * 0.4;

      for (let i = 0; i < barCount; i++) {
        // Create a lively animated waveform using sine waves
        let barHeight;
        if (isPlaying) {
          const t = Date.now() / 1000;
          barHeight = (Math.sin(t * 3 + i * 0.5) * 0.3 + 0.5 + Math.sin(t * 7 + i * 1.2) * 0.2) * canvas.height * 0.8;
        } else {
          barHeight = 2;
        }

        const gradient = ctx.createLinearGradient(0, canvas.height, 0, 0);
        gradient.addColorStop(0, '#b026ff');
        gradient.addColorStop(1, '#00f0ff');

        ctx.fillStyle = gradient;
        ctx.fillRect(i * (barWidth + gap), canvas.height - barHeight, barWidth, barHeight);
      }
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying]);

  return <canvas ref={canvasRef} width={150} height={40} className="hidden md:block opacity-80" />;
};

export default Waveform;

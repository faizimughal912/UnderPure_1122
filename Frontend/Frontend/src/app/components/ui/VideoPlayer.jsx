import { useState, useRef, useEffect } from "react";
import { Play, Pause, Volume2, VolumeX, Maximize } from "lucide-react";

export function VideoPlayer({ src, className = "", poster = "", autoplayOnHover = true }) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handlePlayStatus = () => setIsPlaying(!video.paused);
    const handleTimeUpdate = () => {
      if (video.duration) {
        setProgress((video.currentTime / video.duration) * 100);
      }
    };

    video.addEventListener("play", handlePlayStatus);
    video.addEventListener("pause", handlePlayStatus);
    video.addEventListener("timeupdate", handleTimeUpdate);

    return () => {
      video.removeEventListener("play", handlePlayStatus);
      video.removeEventListener("pause", handlePlayStatus);
      video.removeEventListener("timeupdate", handleTimeUpdate);
    };
  }, []);

  const togglePlay = (e) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(err => console.log("Play failed:", err));
    } else {
      video.pause();
    }
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const handleProgressChange = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const percentage = clickX / width;
    const video = videoRef.current;
    if (video && video.duration) {
      video.currentTime = percentage * video.duration;
      setProgress(percentage * 100);
    }
  };

  const handleMouseEnter = () => {
    if (autoplayOnHover && videoRef.current) {
      videoRef.current.play().catch(err => console.log("Autoplay on hover failed:", err));
    }
  };

  const handleMouseLeave = () => {
    if (autoplayOnHover && videoRef.current) {
      videoRef.current.pause();
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative group overflow-hidden bg-black rounded-sm flex items-center justify-center ${className}`}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        muted={isMuted}
        playsInline
        className="w-full h-full object-cover cursor-pointer"
        onClick={togglePlay}
        preload="metadata"
      />

      {/* Play/Pause Center Overlay Button */}
      <div 
        onClick={togglePlay}
        className={`absolute inset-0 flex items-center justify-center bg-black/20 transition-opacity duration-300 cursor-pointer ${
          isPlaying ? "opacity-0 group-hover:opacity-100" : "opacity-100 bg-black/40"
        }`}
      >
        <button
          type="button"
          className="bg-brand/90 hover:bg-brand-hover text-surface-base rounded-full p-3 shadow-lg active:scale-95 transition-all duration-300 cursor-pointer"
        >
          {isPlaying ? <Pause size={16} fill="var(--surface-base)" strokeWidth={1} /> : <Play size={16} fill="var(--surface-base)" strokeWidth={1} />}
        </button>
      </div>

      {/* Bottom Controls Bar (Beige Theme) */}
      <div
        className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/95 via-black/75 to-transparent border-t border-brand/5 flex flex-col gap-2 transition-all duration-300 transform translate-y-1 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 z-10"
      >
        {/* Progress Bar */}
        <div 
          onClick={handleProgressChange}
          className="w-full h-1 hover:h-1.5 bg-ivory/20 hover:bg-ivory/30 rounded-full cursor-pointer transition-all relative overflow-hidden"
        >
          <div 
            style={{ width: `${progress}%` }} 
            className="h-full bg-brand rounded-full"
          />
        </div>

        {/* Control Buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              className="text-ivory hover:text-brand transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            </button>
            
            <button
              type="button"
              onClick={toggleMute}
              className="text-ivory hover:text-brand transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              <span className="text-[9px] uppercase font-bold tracking-widest text-warm-gray hidden sm:inline">
                {isMuted ? "Muted" : "Sound On"}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (videoRef.current) {
                if (videoRef.current.requestFullscreen) {
                  videoRef.current.requestFullscreen();
                } else if (videoRef.current.webkitRequestFullscreen) {
                  videoRef.current.webkitRequestFullscreen();
                }
              }
            }}
            className="text-ivory hover:text-brand transition-colors cursor-pointer"
            title="Fullscreen"
          >
            <Maximize size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

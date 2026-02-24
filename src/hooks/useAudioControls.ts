import { useState, useRef, useEffect, useCallback } from 'react';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function useAudioControls() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(2); // default 1x
  const [volume, setVolume] = useState(1);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [skipSeconds, setSkipSeconds] = useState(5);

  const playbackRate = SPEEDS[speedIndex];

  // Sync playback rate
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Audio element event listeners
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMetadata = () => {
      setDuration(audio.duration);
      audio.playbackRate = playbackRate;
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);

    // If the audio already loaded metadata before this effect ran
    // (can happen when src changes), sync duration now
    if (audio.readyState >= 1 && audio.duration) {
      setDuration(audio.duration);
      audio.playbackRate = playbackRate;
    }

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioSrc]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !audioSrc) return;
    if (audio.paused) {
      audio.play().catch(console.error);
    } else {
      audio.pause();
    }
  }, [audioSrc]);

  const skip = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + seconds));
  }, []);

  const cycleSpeed = useCallback(() => {
    setSpeedIndex(i => (i + 1) % SPEEDS.length);
  }, []);

  const seek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = time;
  }, []);

  const setVolumeLevel = useCallback((v: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Math.min(1, v));
    audio.volume = clamped;
    setVolume(clamped);
  }, []);

  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('audio/')) return;
    if (audioSrc) URL.revokeObjectURL(audioSrc);
    const url = URL.createObjectURL(file);
    setAudioSrc(url);
    setFileName(file.name);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
  }, [audioSrc]);

  // Global keyboard shortcuts — F-keys work even while typing
  // F4 = play/pause, F5 = cycle speed, F2 = rewind, F3 = forward
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'F4':
          e.preventDefault();
          togglePlay();
          break;
        case 'F2':
          e.preventDefault();
          skip(-skipSeconds);
          break;
        case 'F3':
          e.preventDefault();
          skip(skipSeconds);
          break;
        case 'F5':
          e.preventDefault();
          cycleSpeed();
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, skip, cycleSpeed, skipSeconds]);

  return {
    audioRef,
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    volume,
    audioSrc,
    fileName,
    skipSeconds,
    setSkipSeconds,
    togglePlay,
    skip,
    cycleSpeed,
    seek,
    setVolumeLevel,
    loadFile,
  };
}

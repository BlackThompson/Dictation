import React, { useRef, useState } from 'react';
import styled from 'styled-components';

interface AudioPlayerProps {
  audioRef: React.RefObject<HTMLAudioElement | null>;
  audioSrc: string | null;
  fileName: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  volume: number;
  skipSeconds: number;
  onTogglePlay: () => void;
  onSkip: (seconds: number) => void;
  onCycleSpeed: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (v: number) => void;
  onLoadFile: (file: File) => void;
  onSkipSecondsChange: (v: number) => void;
}

// --- Styled Components ---

const Container = styled.div`
  background: #ffffff;
  border-bottom: 1px solid #e5e7eb;
`;

const UploadZone = styled.div<{ $dragOver: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 24px;
  cursor: pointer;
  transition: background 0.15s;
  background: ${p => p.$dragOver ? '#eef2ff' : 'transparent'};

  &:hover {
    background: #f9fafb;
  }
`;

const UploadContent = styled.div`
  text-align: center;
`;

const UploadTitle = styled.div`
  font-size: 15px;
  font-weight: 500;
  color: #374151;
  margin-bottom: 4px;
`;

const UploadHint = styled.div`
  font-size: 13px;
  color: #9ca3af;
`;

const PlayerBody = styled.div`
  padding: 16px 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const TopRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const PlayBtn = styled.button`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: none;
  background: #4f46e5;
  color: white;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background 0.15s;

  &:hover { background: #4338ca; }
  &:active { background: #3730a3; }
  &:focus { outline: 2px solid #818cf8; outline-offset: 2px; }
`;

const SkipBtn = styled.button`
  width: 32px;
  height: 32px;
  border-radius: 6px;
  border: 1px solid #e5e7eb;
  background: #ffffff;
  color: #6b7280;
  font-size: 13px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 0.15s;

  &:hover { background: #f3f4f6; color: #374151; }
  &:focus { outline: 2px solid #818cf8; outline-offset: 2px; }
`;

const FileName = styled.div`
  flex: 1;
  font-size: 14px;
  font-weight: 500;
  color: #374151;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const SpeedBadge = styled.button`
  border: 1px solid #e5e7eb;
  background: #f9fafb;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 13px;
  font-weight: 600;
  color: #4f46e5;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.15s;
  font-variant-numeric: tabular-nums;

  &:hover { background: #eef2ff; border-color: #c7d2fe; }
  &:focus { outline: 2px solid #818cf8; outline-offset: 2px; }
`;

const VolumeGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
`;

const VolumeIcon = styled.span`
  font-size: 14px;
  color: #9ca3af;
  width: 18px;
  text-align: center;
`;

const VolumeSlider = styled.input`
  width: 72px;
  height: 4px;
  -webkit-appearance: none;
  appearance: none;
  background: #e5e7eb;
  border-radius: 2px;
  outline: none;
  cursor: pointer;

  &::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #4f46e5;
    cursor: pointer;
    border: 2px solid #fff;
    box-shadow: 0 1px 3px rgba(0,0,0,0.15);
  }
`;

const ProgressRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const TimeLabel = styled.span`
  font-size: 12px;
  color: #9ca3af;
  font-variant-numeric: tabular-nums;
  min-width: 42px;
  font-weight: 500;
`;

const ProgressBarTrack = styled.div`
  flex: 1;
  height: 6px;
  background: #e5e7eb;
  border-radius: 3px;
  cursor: pointer;
  position: relative;
  overflow: hidden;

  &:hover {
    height: 8px;
  }
  transition: height 0.1s;
`;

const ProgressBarFill = styled.div<{ $pct: number }>`
  height: 100%;
  width: ${p => p.$pct}%;
  background: #4f46e5;
  border-radius: 3px;
  transition: width 0.1s linear;
`;

const HiddenAudio = styled.audio`
  display: none;
`;

const HiddenInput = styled.input`
  display: none;
`;

const ChangeFileBtn = styled.button`
  border: none;
  background: none;
  color: #9ca3af;
  font-size: 13px;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 4px;
  flex-shrink: 0;

  &:hover { color: #6b7280; background: #f3f4f6; }
`;

const SkipSelect = styled.select`
  border: 1px solid #e5e7eb;
  background: #f9fafb;
  border-radius: 6px;
  padding: 3px 6px;
  font-size: 12px;
  font-weight: 500;
  color: #6b7280;
  cursor: pointer;
  flex-shrink: 0;
  outline: none;

  &:hover { border-color: #c7d2fe; }
  &:focus { outline: 2px solid #818cf8; outline-offset: 2px; }
`;

// --- Component ---

function formatTime(t: number): string {
  if (!t || isNaN(t)) return '0:00';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({
  audioRef, audioSrc, fileName, isPlaying, currentTime, duration,
  playbackRate, volume, skipSeconds, onTogglePlay, onSkip, onCycleSpeed,
  onSeek, onVolumeChange, onLoadFile, onSkipSecondsChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) onLoadFile(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onLoadFile(file);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    onSeek(pct * duration);
  };

  const pct = duration > 0 ? (currentTime / duration) * 100 : 0;

  const volumeIcon = volume === 0 ? '\u{1F507}' : volume < 0.5 ? '\u{1F509}' : '\u{1F50A}';

  return (
    <Container>
      <HiddenAudio ref={audioRef} src={audioSrc || undefined} preload="metadata" />
      <HiddenInput
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleFileChange}
      />

      {!audioSrc ? (
        <UploadZone
          $dragOver={dragOver}
          onClick={() => fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
        >
          <UploadContent>
            <UploadTitle>
              {dragOver ? '松开以上传文件' : '点击或拖拽上传音频文件'}
            </UploadTitle>
            <UploadHint>MP3, WAV, M4A, OGG, FLAC</UploadHint>
          </UploadContent>
        </UploadZone>
      ) : (
        <PlayerBody>
          <TopRow>
            <PlayBtn onClick={onTogglePlay} title="F4 播放/暂停">
              {isPlaying ? '\u275A\u275A' : '\u25B6'}
            </PlayBtn>
            <SkipBtn onClick={() => onSkip(-skipSeconds)} title={`F2 后退${skipSeconds}秒`}>-{skipSeconds}</SkipBtn>
            <SkipBtn onClick={() => onSkip(skipSeconds)} title={`F3 前进${skipSeconds}秒`}>+{skipSeconds}</SkipBtn>
            <SkipSelect
              value={skipSeconds}
              onChange={e => onSkipSecondsChange(Number(e.target.value))}
              title="设置快进/倒退秒数"
            >
              {[1, 2, 3, 5, 10, 15, 30].map(v => (
                <option key={v} value={v}>{v}秒</option>
              ))}
            </SkipSelect>
            <FileName title={fileName}>{fileName}</FileName>
            <ChangeFileBtn onClick={() => fileInputRef.current?.click()} title="更换文件">
              更换
            </ChangeFileBtn>
            <SpeedBadge onClick={onCycleSpeed} title="F5 切换速度">
              {playbackRate}x
            </SpeedBadge>
            <VolumeGroup>
              <VolumeIcon>{volumeIcon}</VolumeIcon>
              <VolumeSlider
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={e => onVolumeChange(parseFloat(e.target.value))}
              />
            </VolumeGroup>
          </TopRow>

          <ProgressRow>
            <TimeLabel>{formatTime(currentTime)}</TimeLabel>
            <ProgressBarTrack onClick={handleProgressClick}>
              <ProgressBarFill $pct={pct} />
            </ProgressBarTrack>
            <TimeLabel style={{ textAlign: 'right' }}>{formatTime(duration)}</TimeLabel>
          </ProgressRow>
        </PlayerBody>
      )}
    </Container>
  );
};

export default AudioPlayer;

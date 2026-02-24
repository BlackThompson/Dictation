import React, { useState } from 'react';
import styled from 'styled-components';
import AudioPlayer from './components/AudioPlayer';
import Editor from './components/Editor';
import { useAudioControls } from './hooks/useAudioControls';

const Shell = styled.div`
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
`;

const Header = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 24px;
  background: #111827;
  color: #f9fafb;
  flex-shrink: 0;
`;

const Title = styled.h1`
  font-size: 15px;
  font-weight: 600;
  margin: 0;
  letter-spacing: -0.01em;
`;

const StatusChip = styled.div<{ $playing: boolean }>`
  font-size: 12px;
  font-weight: 500;
  padding: 3px 10px;
  border-radius: 12px;
  background: ${p => p.$playing ? '#059669' : '#374151'};
  color: ${p => p.$playing ? '#ecfdf5' : '#9ca3af'};
  transition: all 0.2s;
`;

const DEFAULT_CONTENT = `# 听写记录

在这里输入你的听写内容...

---

**快捷键提示：**
- F4 播放/暂停音频
- F2 后退
- F3 前进
- F5 切换播放速度
- Ctrl+B 加粗
- Ctrl+I 斜体
- Ctrl+L ==高亮==
- Ctrl+S 保存文件
`;

function App() {
  const audio = useAudioControls();
  const [content, setContent] = useState(() => {
    try {
      const saved = localStorage.getItem('dictation-content');
      if (saved !== null) return saved;
    } catch { /* ignore */ }
    return DEFAULT_CONTENT;
  });

  // Persist content to localStorage on change (debounced)
  React.useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('dictation-content', content);
      } catch { /* ignore */ }
    }, 500);
    return () => clearTimeout(timer);
  }, [content]);

  return (
    <Shell>
      <Header>
        <Title>听写助手</Title>
        <StatusChip $playing={audio.isPlaying}>
          {audio.isPlaying ? '播放中' : audio.audioSrc ? '已暂停' : '就绪'}
        </StatusChip>
      </Header>

      <AudioPlayer
        audioRef={audio.audioRef}
        audioSrc={audio.audioSrc}
        fileName={audio.fileName}
        isPlaying={audio.isPlaying}
        currentTime={audio.currentTime}
        duration={audio.duration}
        playbackRate={audio.playbackRate}
        volume={audio.volume}
        skipSeconds={audio.skipSeconds}
        onTogglePlay={audio.togglePlay}
        onSkip={audio.skip}
        onCycleSpeed={audio.cycleSpeed}
        onSeek={audio.seek}
        onVolumeChange={audio.setVolumeLevel}
        onLoadFile={audio.loadFile}
        onSkipSecondsChange={audio.setSkipSeconds}
      />

      <Editor content={content} onChange={setContent} />
    </Shell>
  );
}

export default App;

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import styled from 'styled-components';

interface EditorProps {
  content: string;
  onChange: (content: string) => void;
}

const Container = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
`;

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 24px;
  border-bottom: 1px solid #e5e7eb;
  background: #fafafa;
  flex-shrink: 0;
`;

const ModeSwitch = styled.div`
  display: flex;
  background: #f3f4f6;
  border-radius: 8px;
  padding: 2px;
`;

const ModeBtn = styled.button<{ $active: boolean }>`
  padding: 5px 14px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
  background: ${p => p.$active ? '#fff' : 'transparent'};
  color: ${p => p.$active ? '#374151' : '#9ca3af'};
  box-shadow: ${p => p.$active ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'};

  &:hover {
    color: ${p => p.$active ? '#374151' : '#6b7280'};
  }
`;

const Stats = styled.div`
  font-size: 12px;
  color: #9ca3af;
  font-variant-numeric: tabular-nums;
`;

const ContentArea = styled.div`
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden;
`;

const TextArea = styled.textarea`
  flex: 1;
  border: none;
  padding: 24px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  font-size: 16px;
  line-height: 1.8;
  resize: none;
  outline: none;
  background: #fff;
  color: #1f2937;

  &::placeholder {
    color: #d1d5db;
  }
`;

const PreviewArea = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 24px;
  background: #fff;
`;

const SplitDivider = styled.div`
  width: 1px;
  background: #e5e7eb;
  flex-shrink: 0;
`;

const MarkdownBody = styled.div`
  color: #1f2937;
  font-size: 16px;
  line-height: 1.8;

  h1, h2, h3, h4, h5, h6 {
    margin: 1.6em 0 0.6em;
    font-weight: 600;
    line-height: 1.3;
    color: #111827;
    &:first-child { margin-top: 0; }
  }
  h1 { font-size: 1.8em; border-bottom: 1px solid #e5e7eb; padding-bottom: 0.4em; }
  h2 { font-size: 1.5em; border-bottom: 1px solid #f3f4f6; padding-bottom: 0.3em; }
  h3 { font-size: 1.25em; }

  p { margin: 1em 0; &:first-child { margin-top: 0; } &:last-child { margin-bottom: 0; } }

  ul, ol { margin: 1em 0; padding-left: 1.6em; li { margin: 0.4em 0; } }

  blockquote {
    border-left: 3px solid #4f46e5;
    margin: 1.2em 0;
    padding: 0.6em 1em;
    background: #f5f3ff;
    border-radius: 0 6px 6px 0;
    color: #374151;
    p { margin: 0.4em 0; &:first-child { margin-top: 0; } &:last-child { margin-bottom: 0; } }
  }

  code {
    background: #f3f4f6;
    color: #dc2626;
    padding: 0.15em 0.35em;
    border-radius: 4px;
    font-family: 'Cascadia Code', 'SF Mono', Consolas, monospace;
    font-size: 0.88em;
  }

  pre {
    background: #1f2937;
    border-radius: 8px;
    padding: 1em;
    overflow-x: auto;
    margin: 1.2em 0;
    code { background: none; color: #e5e7eb; padding: 0; font-size: 14px; }
  }

  table {
    border-collapse: collapse;
    width: 100%;
    margin: 1.2em 0;
  }
  th, td { border: 1px solid #e5e7eb; padding: 0.6em 0.8em; text-align: left; }
  th { background: #f9fafb; font-weight: 600; }

  a { color: #4f46e5; text-decoration: none; &:hover { text-decoration: underline; } }
  hr { border: none; height: 1px; background: #e5e7eb; margin: 1.5em 0; }
  strong { font-weight: 600; }

  mark {
    background: #fef08a;
    color: #1f2937;
    padding: 0.1em 0.2em;
    border-radius: 3px;
  }
`;

const StatusBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 24px;
  border-top: 1px solid #e5e7eb;
  background: #fafafa;
  font-size: 12px;
  color: #9ca3af;
  flex-shrink: 0;
`;

const ShortcutHints = styled.div`
  display: flex;
  gap: 16px;
`;

const Kbd = styled.kbd`
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 3px;
  padding: 1px 5px;
  font-size: 11px;
  font-family: inherit;
  color: #6b7280;
`;

const SaveBtn = styled.button`
  padding: 5px 14px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  background: #fff;
  color: #374151;
  transition: all 0.15s;
  display: flex;
  align-items: center;
  gap: 4px;

  &:hover { background: #f3f4f6; border-color: #c7d2fe; color: #4f46e5; }
  &:focus { outline: 2px solid #818cf8; outline-offset: 2px; }
`;

const ToolbarRight = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

type ViewMode = 'source' | 'preview' | 'split';

/** Convert ==text== to <mark>text</mark> for preview rendering */
function processHighlight(text: string): string {
  return text.replace(/==(.*?)==/g, '<mark>$1</mark>');
}

const Editor: React.FC<EditorProps> = ({ content, onChange }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('source');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (viewMode === 'source' || viewMode === 'split') {
      textareaRef.current?.focus();
    }
  }, [viewMode]);

  /** Wrap the current selection with prefix/suffix (toggle if already wrapped) */
  const wrapSelection = useCallback((prefix: string, suffix: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = content.substring(start, end);

    // If already wrapped, unwrap
    const before = content.substring(start - prefix.length, start);
    const after = content.substring(end, end + suffix.length);
    if (before === prefix && after === suffix) {
      const newValue = content.substring(0, start - prefix.length) + selected + content.substring(end + suffix.length);
      onChange(newValue);
      requestAnimationFrame(() => {
        ta.selectionStart = start - prefix.length;
        ta.selectionEnd = end - prefix.length;
        ta.focus();
      });
      return;
    }

    const newValue = content.substring(0, start) + prefix + selected + suffix + content.substring(end);
    onChange(newValue);
    requestAnimationFrame(() => {
      ta.selectionStart = start + prefix.length;
      ta.selectionEnd = end + prefix.length;
      ta.focus();
    });
  }, [content, onChange]);

  /** Save content as .md file */
  const saveFile = useCallback(() => {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `听写_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }, [content]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const newValue = content.substring(0, start) + '    ' + content.substring(end);
      onChange(newValue);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 4;
      });
    }
    // Ctrl+B = bold
    if (e.ctrlKey && e.key === 'b') {
      e.preventDefault();
      wrapSelection('**', '**');
    }
    // Ctrl+I = italic
    if (e.ctrlKey && e.key === 'i') {
      e.preventDefault();
      wrapSelection('*', '*');
    }
    // Ctrl+L = highlight
    if (e.ctrlKey && e.key === 'l') {
      e.preventDefault();
      wrapSelection('==', '==');
    }
    // Ctrl+S = save
    if (e.ctrlKey && e.key === 's') {
      e.preventDefault();
      saveFile();
    }
  };

  // Also handle Ctrl+S globally (when not in textarea, e.g. preview mode)
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        saveFile();
      }
    };
    document.addEventListener('keydown', handleGlobalKey);
    return () => document.removeEventListener('keydown', handleGlobalKey);
  }, [saveFile]);

  const charCount = content.length;
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  // Pre-process ==highlight== to <mark> before passing to ReactMarkdown
  const processedContent = useMemo(() => processHighlight(content), [content]);

  return (
    <Container>
      <Toolbar>
        <ModeSwitch>
          <ModeBtn $active={viewMode === 'source'} onClick={() => setViewMode('source')}>
            编辑
          </ModeBtn>
          <ModeBtn $active={viewMode === 'preview'} onClick={() => setViewMode('preview')}>
            预览
          </ModeBtn>
          <ModeBtn $active={viewMode === 'split'} onClick={() => setViewMode('split')}>
            分屏
          </ModeBtn>
        </ModeSwitch>
        <ToolbarRight>
          <SaveBtn onClick={saveFile} title="Ctrl+S 保存">💾 保存</SaveBtn>
          <Stats>{wordCount} 词 / {charCount} 字符</Stats>
        </ToolbarRight>
      </Toolbar>

      <ContentArea>
        {(viewMode === 'source' || viewMode === 'split') && (
          <TextArea
            ref={textareaRef}
            value={content}
            onChange={e => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="开始听写..."
            spellCheck={false}
          />
        )}
        {viewMode === 'split' && <SplitDivider />}
        {(viewMode === 'preview' || viewMode === 'split') && (
          <PreviewArea>
            <MarkdownBody>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw]}
              >
                {processedContent}
              </ReactMarkdown>
            </MarkdownBody>
          </PreviewArea>
        )}
      </ContentArea>

      <StatusBar>
        <ShortcutHints>
          <span><Kbd>F4</Kbd> 播放/暂停</span>
          <span><Kbd>F2</Kbd> 后退</span>
          <span><Kbd>F3</Kbd> 前进</span>
          <span><Kbd>F5</Kbd> 变速</span>
          <span><Kbd>Ctrl+B</Kbd> 加粗</span>
          <span><Kbd>Ctrl+I</Kbd> 斜体</span>
          <span><Kbd>Ctrl+L</Kbd> 高亮</span>
          <span><Kbd>Ctrl+S</Kbd> 保存</span>
        </ShortcutHints>
        <span>Markdown</span>
      </StatusBar>
    </Container>
  );
};

export default Editor;

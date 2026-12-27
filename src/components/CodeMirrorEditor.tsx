import { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, drawSelection } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import { syntaxHighlighting, HighlightStyle } from '@codemirror/language';
import { tags } from '@lezer/highlight';

interface CodeMirrorEditorProps {
  value: string;
  onChange: (next: string) => void;
  readOnly?: boolean;
  isDark?: boolean;
  ariaLabel?: string;
  minHeight?: string;
}

const labLightHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: '#6D4AFF', fontWeight: '600' },
  { tag: [tags.string, tags.special(tags.string)], color: '#0E7A5F' },
  { tag: [tags.number, tags.bool], color: '#C25E00' },
  { tag: tags.comment, color: '#6B708E', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.definition(tags.variableName)], color: '#1F5EDB' },
  { tag: tags.operator, color: '#393C5A' },
]);

const labDarkHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: '#A58DFF', fontWeight: '600' },
  { tag: [tags.string, tags.special(tags.string)], color: '#6EE7B7' },
  { tag: [tags.number, tags.bool], color: '#F59E42' },
  { tag: tags.comment, color: '#8A90B2', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.definition(tags.variableName)], color: '#70A7FF' },
  { tag: tags.operator, color: '#CBD0EB' },
]);

export function CodeMirrorEditor({
  value,
  onChange,
  readOnly = false,
  isDark = false,
  ariaLabel = 'Editor kode Python',
  minHeight = '280px',
}: CodeMirrorEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!hostRef.current) return;

    const theme = EditorView.theme(
      {
        '&': {
          fontSize: '13px',
          fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
          backgroundColor: isDark ? '#121325' : '#FFFFFF',
          color: isDark ? '#ECEEF7' : '#1B1C32',
          minHeight,
        },
        '.cm-scroller': {
          overflow: 'auto',
          lineHeight: '1.6',
          padding: '12px 0',
        },
        '.cm-gutters': {
          backgroundColor: isDark ? '#121325' : '#F8F8FC',
          color: isDark ? '#6F7496' : '#7B7F9E',
          borderRight: isDark ? '1px solid #2B2E4A' : '1px solid #E2E4F0',
          paddingRight: '8px',
        },
        '.cm-activeLine': {
          backgroundColor: isDark ? 'rgba(109, 74, 255, 0.12)' : 'rgba(109, 74, 255, 0.05)',
        },
        '.cm-content': {
          padding: '0 14px',
        },
        '&.cm-focused': {
          outline: '2px solid #6D4AFF',
          outlineOffset: '-2px',
        },
      },
      { dark: isDark }
    );

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        drawSelection(),
        highlightActiveLine(),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        python(),
        syntaxHighlighting(isDark ? labDarkHighlight : labLightHighlight),
        theme,
        EditorState.readOnly.of(readOnly),
        EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [isDark, readOnly, ariaLabel, minHeight]);

  // Keep external preset/reset updates synchronized without resetting cursor while typing
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  return (
    <div
      ref={hostRef}
      className="w-full overflow-hidden rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-[#121325]"
    />
  );
}

// RTC Tool - Persistent Toolbar Plugin
// Author: Paresh Kondeti
// Date: January 2025
// Toolbar with persistent undo/redo that survives page refreshes

import {
  $isListNode,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  ListNode,
  REMOVE_LIST_COMMAND,
} from '@lexical/list';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $isHeadingNode,
  $createHeadingNode,
  $createQuoteNode,
  HeadingNode,
  QuoteNode,
} from '@lexical/rich-text';
import {
  $setBlocksType,
} from '@lexical/selection';
import { $findMatchingParent } from '@lexical/utils';
import React, { useRef, useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { createCustomPersistentUndoRedo } from '@/lib/custom-persistent-undo-redo';
import { 
  $getSelection, 
  $isRangeSelection, 
  $createParagraphNode,
  FORMAT_TEXT_COMMAND,
  FORMAT_ELEMENT_COMMAND,
  $isRootOrShadowRoot
} from 'lexical';

async function saveVersion(editor: any) {
  try {
    const editorStateJSON = editor.getEditorState().toJSON();
    const content = JSON.stringify(editorStateJSON);

    const response = await fetch('/api/versions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        roomId: window.location.pathname.split('/').pop(),
        authorEmail: 'user@example.com', // You can get this from your auth system
        content: content,
        title: 'Manual Save',
      }),
    });

    if (response.ok) {
      console.log('✅ Version saved successfully');
    } else {
      console.error('❌ Failed to save version:', response.statusText);
    }
  } catch (error) {
    console.error('❌ Save version error:', error);
  }
}

function Divider() {
  return <div className="divider" />;
}

function useActiveBlock() {
  const [editor] = useLexicalComposerContext();

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      return editor.registerUpdateListener(onStoreChange);
    },
    [editor],
  );

  const getSnapshot = useCallback(() => {
    return editor.getEditorState().read(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return null;

      const anchor = selection.anchor.getNode();
      let element =
        anchor.getKey() === 'root'
          ? anchor
          : $findMatchingParent(anchor, (e) => {
              const parent = e.getParent();
              return parent !== null && $isRootOrShadowRoot(parent);
            });

      if (element === null) {
        element = anchor.getTopLevelElementOrThrow();
      }

      if ($isHeadingNode(element)) {
        return element.getTag();
      }

      return element.getType();
    });
  }, [editor]);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export default function PersistentToolbarPlugin({ showExportActions = true }: { showExportActions?: boolean }) {
  const [editor] = useLexicalComposerContext();
  const roomId = window.location.pathname.split('/').pop() || 'default';
  
  // Create custom persistent undo/redo system
  const {
    handleUndo,
    handleRedo,
    canUndo,
    canRedo,
    setupAutoSave
  } = createCustomPersistentUndoRedo(editor, roomId);
  
  const toolbarRef = useRef(null);
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [isStrikethrough, setIsStrikethrough] = useState(false);
  const activeBlock = useActiveBlock();

  // Setup auto-save on mount
  useEffect(() => {
    const unsubscribe = setupAutoSave();
    return unsubscribe;
  }, [setupAutoSave]);

  const formatParagraph = () => {
    if (activeBlock === 'paragraph') {
      editor.update(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          $setBlocksType(selection, () => $createParagraphNode());
        }
      });
    }
  };

  const formatHeading = (headingSize: 'h1' | 'h2' | 'h3') => {
    if (activeBlock === headingSize) {
      editor.update(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          $setBlocksType(selection, () => $createParagraphNode());
        }
      });
    } else {
      editor.update(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          $setBlocksType(selection, () => $createHeadingNode(headingSize));
        }
      });
    }
  };

  const formatBulletList = () => {
    if (activeBlock !== 'bullet') {
      editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined);
    } else {
      editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
    }
  };

  const formatNumberedList = () => {
    if (activeBlock !== 'number') {
      editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined);
    } else {
      editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
    }
  };

  const formatQuote = () => {
    if (activeBlock !== 'quote') {
      editor.update(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          $setBlocksType(selection, () => $createQuoteNode());
        }
      });
    }
  };

  const formatBold = () => {
    editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold');
  };

  const formatItalic = () => {
    editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic');
  };

  const formatUnderline = () => {
    editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'underline');
  };

  const formatStrikethrough = () => {
    editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'strikethrough');
  };

  const formatAlignLeft = () => {
    editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'left');
  };

  const formatAlignCenter = () => {
    editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'center');
  };

  const formatAlignRight = () => {
    editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'right');
  };

  const formatAlignJustify = () => {
    editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'justify');
  };

  return (
    <div className="toolbar" ref={toolbarRef}>
      <button
        onClick={handleUndo}
        className="toolbar-item spaced"
        aria-label="Undo"
        title={`Undo (${canUndo() ? 'enabled' : 'disabled'})`}
        disabled={!canUndo()}
      >
        <i className="format undo" />
      </button>
      <button
        onClick={handleRedo}
        className="toolbar-item"
        aria-label="Redo"
        title={`Redo (${canRedo() ? 'enabled' : 'disabled'})`}
        disabled={!canRedo()}
      >
        <i className="format redo" />
      </button>
      {showExportActions && (
        <>
          <Divider />
          <button
            onClick={() => {
              try {
                const json = JSON.stringify(editor.getEditorState().toJSON(), null, 2);
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'document.json';
                a.click();
                URL.revokeObjectURL(url);
              } catch (e) {
                console.error('Export JSON failed', e);
              }
            }}
            className="toolbar-item spaced badge"
            aria-label="Export JSON"
            title="Export JSON"
          >
            <span className="badge-text">JS</span>
          </button>
          <button
            onClick={() => {
              try {
                const plain = editor.getEditorState().read(() => {
                  const root = (window as any).document.querySelector('.editor-input');
                  return root ? (root as HTMLElement).innerText : '';
                });
                const blob = new Blob([plain || ''], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'document.txt';
                a.click();
                URL.revokeObjectURL(url);
              } catch (e) {
                console.error('Export TXT failed', e);
              }
            }}
            className="toolbar-item badge"
            aria-label="Export TXT"
            title="Export TXT"
          >
            <span className="badge-text">TX</span>
          </button>
          <button
            onClick={() => {
              try {
                const html = editor.getEditorState().read(() => {
                  const root = (window as any).document.querySelector('.editor-input');
                  const body = root ? (root as HTMLElement).innerHTML : '';
                  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Document</title></head><body>${body}</body></html>`;
                });
                const blob = new Blob([html], { type: 'application/msword' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'document.doc';
                a.click();
                URL.revokeObjectURL(url);
              } catch (e) {
                console.error('Export Word failed', e);
              }
            }}
            className="toolbar-item badge"
            aria-label="Export Word"
            title="Export Word"
          >
            <span className="badge-text">DOC</span>
          </button>
          <button
            onClick={() => saveVersion(editor)}
            className="toolbar-item spaced badge"
            aria-label="Save version"
            title="Save version"
          >
            <span className="badge-text">SV</span>
          </button>
        </>
      )}
      <button
        onClick={() => formatHeading('h1')}
        className={'toolbar-item spaced ' + (activeBlock === 'h1' ? 'active' : '')}
        aria-label="Heading 1"
        title="Heading 1"
      >
        <i className="format h1" />
      </button>
      <button
        onClick={() => formatHeading('h2')}
        className={'toolbar-item spaced ' + (activeBlock === 'h2' ? 'active' : '')}
        aria-label="Heading 2"
        title="Heading 2"
      >
        <i className="format h2" />
      </button>
      <button
        onClick={() => formatHeading('h3')}
        className={'toolbar-item spaced ' + (activeBlock === 'h3' ? 'active' : '')}
        aria-label="Heading 3"
        title="Heading 3"
      >
        <i className="format h3" />
      </button>
      <Divider />
      <button
        onClick={formatBold}
        className={'toolbar-item spaced ' + (isBold ? 'active' : '')}
        aria-label="Format Bold"
      >
        <i className="format bold" />
      </button>
      <button
        onClick={formatItalic}
        className={'toolbar-item spaced ' + (isItalic ? 'active' : '')}
        aria-label="Format Italics"
      >
        <i className="format italic" />
      </button>
      <button
        onClick={formatUnderline}
        className={'toolbar-item spaced ' + (isUnderline ? 'active' : '')}
        aria-label="Format Underline"
      >
        <i className="format underline" />
      </button>
      <button
        onClick={formatStrikethrough}
        className={'toolbar-item spaced ' + (isStrikethrough ? 'active' : '')}
        aria-label="Format Strikethrough"
      >
        <i className="format strikethrough" />
      </button>
      <Divider />
      <button
        onClick={formatAlignLeft}
        className="toolbar-item"
        aria-label="Left Align"
      >
        <i className="format left-align" />
      </button>
      <button
        onClick={formatAlignCenter}
        className="toolbar-item"
        aria-label="Center Align"
      >
        <i className="format center-align" />
      </button>
      <button
        onClick={formatAlignRight}
        className="toolbar-item"
        aria-label="Right Align"
      >
        <i className="format right-align" />
      </button>
      <button
        onClick={formatAlignJustify}
        className="toolbar-item"
        aria-label="Justify Align"
      >
        <i className="format justify-align" />
      </button>
    </div>
  );
}

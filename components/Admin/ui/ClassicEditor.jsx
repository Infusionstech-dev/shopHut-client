'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
    AlignCenterOutlined,
    AlignLeftOutlined,
    AlignRightOutlined,
    BoldOutlined,
    DisconnectOutlined,
    ItalicOutlined,
    LinkOutlined,
    LineOutlined,
    OrderedListOutlined,
    RedoOutlined,
    StrikethroughOutlined,
    UndoOutlined,
    UnorderedListOutlined,
} from '@ant-design/icons';
import { cx } from './core';

const BLOCKS = [
    { value: 'p', label: 'Paragraph' },
    { value: 'h2', label: 'Heading 2' },
    { value: 'h3', label: 'Heading 3' },
    { value: 'h4', label: 'Heading 4' },
    { value: 'blockquote', label: 'Blockquote' },
    { value: 'pre', label: 'Preformatted' },
];

const BUTTONS = [
    { command: 'bold', icon: BoldOutlined, label: 'Bold' },
    { command: 'italic', icon: ItalicOutlined, label: 'Italic' },
    { command: 'strikeThrough', icon: StrikethroughOutlined, label: 'Strikethrough' },
    { command: 'insertUnorderedList', icon: UnorderedListOutlined, label: 'Bulleted list' },
    { command: 'insertOrderedList', icon: OrderedListOutlined, label: 'Numbered list' },
    { command: 'justifyLeft', icon: AlignLeftOutlined, label: 'Align left' },
    { command: 'justifyCenter', icon: AlignCenterOutlined, label: 'Align center' },
    { command: 'justifyRight', icon: AlignRightOutlined, label: 'Align right' },
    { command: 'createLink', icon: LinkOutlined, label: 'Insert/edit link' },
    { command: 'unlink', icon: DisconnectOutlined, label: 'Remove link' },
    { command: 'insertHorizontalRule', icon: LineOutlined, label: 'Horizontal line' },
    { command: 'undo', icon: UndoOutlined, label: 'Undo' },
    { command: 'redo', icon: RedoOutlined, label: 'Redo' },
];

/**
 * WordPress's classic editor: a Visual tab (formatting toolbar) and a Text tab
 * (the HTML). The backend sanitises the HTML when the product is saved.
 */
export default function ClassicEditor({ id, value, onChange, height = 260, label }) {
    const [mode, setMode] = useState('visual');
    const editor = useRef(null);

    // Fill the editable area when switching to Visual or when the value changes from outside.
    useEffect(() => {
        if (mode === 'visual' && editor.current && editor.current.innerHTML !== (value || '')) {
            editor.current.innerHTML = value || '';
        }
    }, [mode, value]);

    const emit = () => onChange(editor.current.innerHTML === '<br>' ? '' : editor.current.innerHTML);

    const run = (command, argument = null) => {
        editor.current?.focus();
        if (command === 'createLink') {
            const url = window.prompt('Link URL', 'https://');
            if (!url || url === 'https://') return;
            argument = url;
        }
        document.execCommand(command, false, argument);
        emit();
    };

    return (
        <div id={`wp-${id}-wrap`} className={cx('wp-core-ui wp-editor-wrap', mode === 'visual' ? 'tmce-active' : 'html-active')}>
            <div className="wp-editor-tools">
                {label && <span className="wp-editor-label">{label}</span>}
                <div className="wp-editor-tabs">
                    <button type="button" className="wp-switch-editor switch-tmce" aria-pressed={mode === 'visual'} onClick={() => setMode('visual')}>
                        Visual
                    </button>
                    <button type="button" className="wp-switch-editor switch-html" aria-pressed={mode === 'text'} onClick={() => setMode('text')}>
                        Text
                    </button>
                </div>
            </div>
            <div className="wp-editor-container">
                {mode === 'visual' ? (
                    <>
                        <div className="mce-toolbar" role="toolbar" aria-label="Formatting">
                            <select
                                aria-label="Paragraph format"
                                className="mce-formatselect"
                                defaultValue=""
                                onChange={(event) => {
                                    run('formatBlock', event.target.value);
                                    event.target.value = '';
                                }}
                            >
                                <option value="" disabled>Format</option>
                                {BLOCKS.map((block) => (
                                    <option key={block.value} value={block.value}>{block.label}</option>
                                ))}
                            </select>
                            {BUTTONS.map(({ command, icon: Icon, label: title }) => (
                                <button
                                    key={command}
                                    type="button"
                                    className="mce-btn"
                                    title={title}
                                    aria-label={title}
                                    onMouseDown={(event) => event.preventDefault()}
                                    onClick={() => run(command)}
                                >
                                    <Icon />
                                </button>
                            ))}
                        </div>
                        <div
                            id={id}
                            ref={editor}
                            className="wp-editor-area mce-content-body"
                            contentEditable
                            suppressContentEditableWarning
                            role="textbox"
                            aria-multiline="true"
                            aria-label={label || 'Editor'}
                            style={{ minHeight: height }}
                            onInput={emit}
                            onBlur={emit}
                        />
                    </>
                ) : (
                    <textarea
                        id={id}
                        className="wp-editor-area"
                        style={{ height }}
                        value={value || ''}
                        spellCheck={false}
                        onChange={(event) => onChange(event.target.value)}
                    />
                )}
            </div>
        </div>
    );
}

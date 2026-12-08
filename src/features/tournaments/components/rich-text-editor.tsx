'use client';

import { useState } from 'react';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Placeholder } from '@tiptap/extensions';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link2,
  Link2Off,
  Undo2,
  Redo2,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface RichTextEditorProps {
  /** Read once, when the editor is created. */
  initialContent?: string;
  onChange: (html: string, isEmpty: boolean) => void;
  placeholder?: string;
  disabled?: boolean;
}

/**
 * The email composer's editor.
 *
 * Offers only what an email can carry reliably and what the server's sanitiser
 * keeps: paragraphs, two heading sizes, bold/italic/underline/strike, lists,
 * quotes and links. No images, colours or fonts — those are where emails break
 * across clients.
 */
export function RichTextEditor({ initialContent = '', onChange, placeholder, disabled }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
      }),
      Placeholder.configure({ placeholder: placeholder ?? 'Write your message…' }),
    ],
    content: initialContent,
    editable: !disabled,
    // Next renders client components on the server too; the editor exists
    // only in the browser.
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'min-h-[280px] px-5 py-4 outline-none font-poppins text-[15px] leading-[1.6] text-[#374151]',
        'aria-label': 'Email message',
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.getHTML(), current.isEmpty),
  });

  return (
    <div
      className={cn(
        'rounded-[12px] border border-[#DADADA] bg-white focus-within:border-[#083F92] transition-colors',
        disabled && 'opacity-60',
        // The editor's own markup, styled like the email it becomes.
        '[&_.tiptap_p]:mb-3 [&_.tiptap_h2]:mb-3 [&_.tiptap_h2]:text-[20px] [&_.tiptap_h2]:font-bold [&_.tiptap_h2]:text-[#083F92]',
        '[&_.tiptap_h3]:mb-2.5 [&_.tiptap_h3]:text-[17px] [&_.tiptap_h3]:font-bold [&_.tiptap_h3]:text-[#083F92]',
        '[&_.tiptap_ul]:mb-3 [&_.tiptap_ul]:list-disc [&_.tiptap_ul]:pl-6 [&_.tiptap_ol]:mb-3 [&_.tiptap_ol]:list-decimal [&_.tiptap_ol]:pl-6',
        '[&_.tiptap_li_p]:mb-1 [&_.tiptap_a]:text-[#083F92] [&_.tiptap_a]:underline',
        '[&_.tiptap_blockquote]:mb-3 [&_.tiptap_blockquote]:border-l-[3px] [&_.tiptap_blockquote]:border-[#083F92] [&_.tiptap_blockquote]:pl-3.5 [&_.tiptap_blockquote]:text-[#4b5563]',
        '[&_.tiptap_hr]:my-4 [&_.tiptap_hr]:border-[#DADADA]',
        '[&_.is-editor-empty:first-child]:before:pointer-events-none [&_.is-editor-empty:first-child]:before:float-left [&_.is-editor-empty:first-child]:before:h-0 [&_.is-editor-empty:first-child]:before:text-[#9CA3AF] [&_.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]'
      )}
    >
      {editor ? <Toolbar editor={editor} disabled={disabled} /> : <div className="h-[49px] border-b border-[#DADADA]" />}
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor, disabled }: { editor: Editor; disabled?: boolean }) {
  const [linkDraft, setLinkDraft] = useState<string | null>(null);

  // Toolbar state is read through a selector, so typing re-renders the
  // buttons only when what they show actually changes.
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      h2: e.isActive('heading', { level: 2 }),
      h3: e.isActive('heading', { level: 3 }),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
      link: e.isActive('link'),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();

  const openLink = () => {
    setLinkDraft((editor.getAttributes('link').href as string | undefined) ?? 'https://');
  };

  const applyLink = () => {
    const href = (linkDraft ?? '').trim();
    if (!href || href === 'https://') {
      chain().extendMarkRange('link').unsetLink().run();
    } else {
      chain().extendMarkRange('link').setLink({ href }).run();
    }
    setLinkDraft(null);
  };

  const buttons: Array<{ label: string; icon: LucideIcon; active?: boolean; enabled?: boolean; run: () => void } | 'divider'> = [
    { label: 'Bold', icon: Bold, active: state.bold, run: () => chain().toggleBold().run() },
    { label: 'Italic', icon: Italic, active: state.italic, run: () => chain().toggleItalic().run() },
    { label: 'Underline', icon: Underline, active: state.underline, run: () => chain().toggleUnderline().run() },
    { label: 'Strikethrough', icon: Strikethrough, active: state.strike, run: () => chain().toggleStrike().run() },
    'divider',
    { label: 'Heading', icon: Heading2, active: state.h2, run: () => chain().toggleHeading({ level: 2 }).run() },
    { label: 'Subheading', icon: Heading3, active: state.h3, run: () => chain().toggleHeading({ level: 3 }).run() },
    'divider',
    { label: 'Bulleted list', icon: List, active: state.bullet, run: () => chain().toggleBulletList().run() },
    { label: 'Numbered list', icon: ListOrdered, active: state.ordered, run: () => chain().toggleOrderedList().run() },
    { label: 'Quote', icon: Quote, active: state.quote, run: () => chain().toggleBlockquote().run() },
    'divider',
    { label: state.link ? 'Edit link' : 'Add link', icon: Link2, active: state.link, run: openLink },
    { label: 'Remove link', icon: Link2Off, enabled: state.link, run: () => chain().extendMarkRange('link').unsetLink().run() },
    'divider',
    { label: 'Undo', icon: Undo2, enabled: state.canUndo, run: () => chain().undo().run() },
    { label: 'Redo', icon: Redo2, enabled: state.canRedo, run: () => chain().redo().run() },
  ];

  return (
    <div className="border-b border-[#DADADA]">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-1 px-2 py-2">
        {buttons.map((button, index) =>
          button === 'divider' ? (
            <span key={`divider-${index}`} aria-hidden className="mx-1 h-5 w-px bg-[#DADADA]" />
          ) : (
            <button
              key={button.label}
              type="button"
              title={button.label}
              aria-label={button.label}
              aria-pressed={button.active ?? undefined}
              disabled={disabled || button.enabled === false}
              onClick={button.run}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-[8px] text-[#181818] transition-colors hover:bg-[#083F92]/10 disabled:pointer-events-none disabled:opacity-35',
                button.active && 'bg-[#083F92] text-white hover:bg-[#083F92]/90'
              )}
            >
              <button.icon className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {linkDraft !== null && (
        <form
          className="flex flex-wrap items-center gap-2 border-t border-[#DADADA] px-3 py-2"
          onSubmit={(event) => {
            event.preventDefault();
            applyLink();
          }}
        >
          <input
            autoFocus
            type="url"
            value={linkDraft}
            onChange={(event) => setLinkDraft(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && setLinkDraft(null)}
            placeholder="https://example.org"
            aria-label="Link address"
            className="h-9 min-w-0 flex-1 rounded-[8px] border border-[#DADADA] px-3 font-poppins text-[14px] outline-none focus:border-[#083F92]"
          />
          <button type="submit" className="h-9 rounded-[20px] bg-[#083F92] px-4 font-poppins text-[13px] font-semibold text-white hover:bg-[#083F92]/90">
            Apply
          </button>
          <button
            type="button"
            onClick={() => setLinkDraft(null)}
            className="h-9 rounded-[20px] px-3 font-poppins text-[13px] font-medium text-[#565656] hover:bg-[#083F92]/5"
          >
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}

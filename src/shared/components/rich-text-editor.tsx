import { useMemo } from "react"
import { CKEditor } from "@ckeditor/ckeditor5-react"
import {
  Alignment,
  Bold,
  ClassicEditor,
  Essentials,
  Heading,
  Italic,
  Link,
  List,
  Paragraph,
  Underline,
  Undo,
} from "ckeditor5"
import "ckeditor5/ckeditor5.css"

type RichTextEditorProps = {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  disabled?: boolean
}

export function stripHtml(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function looksLikeHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value)
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Start writing…",
  disabled = false,
}: RichTextEditorProps) {
  const config = useMemo(
    () => ({
      licenseKey: "GPL" as const,
      placeholder,
      plugins: [
        Essentials,
        Paragraph,
        Heading,
        Bold,
        Italic,
        Underline,
        Alignment,
        Link,
        List,
        Undo,
      ],
      toolbar: [
        "undo",
        "redo",
        "|",
        "heading",
        "|",
        "bold",
        "italic",
        "underline",
        "|",
        "alignment",
        "|",
        "bulletedList",
        "numberedList",
        "|",
        "link",
      ],
      alignment: {
        options: ["left", "center", "right", "justify"] as Array<
          "left" | "center" | "right" | "justify"
        >,
      },
    }),
    [placeholder]
  )

  return (
    <div className="rich-text-editor overflow-hidden rounded-lg border bg-background [&_.ck-editor__editable]:min-h-40 [&_.ck-editor__editable]:text-sm [&_.ck-toolbar]:rounded-none [&_.ck-toolbar]:border-x-0 [&_.ck-toolbar]:border-t-0">
      <CKEditor
        editor={ClassicEditor}
        data={value}
        disabled={disabled}
        config={config}
        onChange={(_event, editor) => {
          onChange(editor.getData())
        }}
      />
    </div>
  )
}

export function RichTextHtml({
  html,
  className = "",
}: {
  html?: string | null
  className?: string
}) {
  if (!html?.trim()) return null

  if (!looksLikeHtml(html)) {
    return (
      <p
        className={`text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground ${className}`}
      >
        {html}
      </p>
    )
  }

  return (
    <div
      className={`rich-text-html text-sm leading-relaxed text-muted-foreground [&_a]:text-primary [&_a]:underline [&_h1]:mb-2 [&_h1]:text-xl [&_h1]:font-semibold [&_h1]:text-foreground [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mb-1.5 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-foreground [&_li]:my-0.5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_p:last-child]:mb-0 [&_p[style*='text-align:center']]:text-center [&_p[style*='text-align:right']]:text-right [&_p[style*='text-align:justify']]:text-justify [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

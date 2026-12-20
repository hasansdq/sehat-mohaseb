"use client";
import dynamic from "next/dynamic";

export type ArticleEditorProps = {
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  onBusy: (busy: boolean) => void;
};

const Client = dynamic(() => import("./article-editor-client"), {
  ssr: false,
  loading: () => <div className="p-8 bg-muted rounded-xl">در حال آماده‌سازی ویرایشگر…</div>,
});

export function RichTextEditor({editorKey,...props}: ArticleEditorProps & {editorKey:string}) {
  return <Client key={editorKey} {...props}/>;
}

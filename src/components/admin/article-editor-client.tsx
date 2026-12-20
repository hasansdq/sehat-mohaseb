"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  MDXEditor, type MDXEditorMethods,
  headingsPlugin, listsPlugin, quotePlugin, linkPlugin, linkDialogPlugin,
  imagePlugin, toolbarPlugin, UndoRedo, Separator, BoldItalicUnderlineToggles,
  BlockTypeSelect, ListsToggle, CreateLink, InsertTable, tablePlugin, thematicBreakPlugin, InsertThematicBreak,
} from "@mdxeditor/editor";
import "@mdxeditor/editor/style.css";
import type { ArticleEditorProps } from "./rich-text-editor";
import { useTheme } from "next-themes";
import { MarkdownRenderer } from "@/components/site/markdown-renderer";
import { ImagePlus, FileVideo, Eye, Pencil, Code2 } from "lucide-react";
import { toast } from "sonner";
import "./composer.css";

export default function ArticleEditorClient({value,onChange,onBusy,placeholder}:ArticleEditorProps) {
  const ref = useRef<MDXEditorMethods>(null);
  const picker = useRef<HTMLInputElement>(null);
  const pending = useRef(0);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("ویرایش");
  const [caption,setCaption] = useState("");
  const {resolvedTheme} = useTheme();
  const upload = useCallback(async (file:File) => {
    const media = /^(audio|video)\//.test(file.type);
    pending.current++;
    setBusy(true);
    onBusy(true);
    try {
      if (file.size > (media ? 20 : 5)*1024*1024) throw Error("حجم فایل بیش از حد مجاز است.");
      const body = new FormData();
      body.append("file",file);
      const response = await fetch("/api/admin/upload"+(media?"?type=media":""),{method:"POST",body});
      const result = await response.json().catch(()=>null);
      if (!result?.ok || !result.data?.url) throw Error(result?.error || "بارگذاری ناموفق بود.");
      return result.data.url as string;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "خطای بارگذاری");
      throw error;
    } finally {
      if (--pending.current === 0) { setBusy(false); onBusy(false); }
    }
  },[onBusy]);
  const plugins = useMemo(()=>[
    toolbarPlugin({toolbarClassName:"writer-tools", toolbarContents:()=> <>
      <UndoRedo/><Separator/><BlockTypeSelect/><BoldItalicUnderlineToggles options={["Bold","Italic"]}/>
      <ListsToggle/><CreateLink/><InsertTable/><InsertThematicBreak/>
    </>}),
    headingsPlugin({allowedHeadingLevels:[1,2,3,4]}),listsPlugin(),quotePlugin(),tablePlugin(),
    thematicBreakPlugin(),linkPlugin(),linkDialogPlugin(),
    imagePlugin({imageUploadHandler:upload,disableImageResize:true})
  ],[upload]);
  async function insert(file:File) {
    try {
      const url = await upload(file);
      const title = (caption.trim() || file.name).replace(/[\[\]\\*_<>!\r\n]/g," ");
      const md = (file.type.startsWith("image/") ? "!" : "") + "["+title+"]("+url+")";
      ref.current?.focus(()=>ref.current?.insertMarkdown(md),{defaultSelection:"rootEnd"});
      setCaption("");
    } catch { /* upload reports the error */ }
  }
  const words = value.trim().split(/\s+/).filter(Boolean).length;
  return <section className="composer" dir="rtl">
    <div className="writer-tabs">
      {([["ویرایش",Pencil],["متن خام",Code2],["پیش‌نمایش",Eye]] as const).map(([label,Icon])=>
        <button key={label} type="button" disabled={busy} aria-pressed={mode===label} onClick={()=>setMode(label)}>
          <Icon size={16}/>{label}
        </button>)}
    </div>
    {mode==="ویرایش" && <div className="writer-media">
      <input placeholder="توضیح تصویر یا عنوان رسانه" aria-label="توضیح رسانه" value={caption} onChange={e=>setCaption(e.target.value)}/>
      <input hidden ref={picker} type="file" onChange={e=>{
        const file=e.target.files?.[0]; e.target.value="";
        if(file) void insert(file);
      }}/>
      <button type="button" disabled={busy} onClick={()=>{picker.current!.accept="image/jpeg,image/png,image/webp,image/gif";picker.current!.click();}}><ImagePlus size={18}/>تصویر</button>
      <button type="button" disabled={busy} onClick={()=>{picker.current!.accept="video/mp4,audio/mpeg";picker.current!.click();}}><FileVideo size={18}/>صوت و ویدیو</button>
      <small className="w-full">{busy?"در حال بارگذاری…":"تصویر تا ۵ مگابایت • MP3 و MP4 تا ۲۰ مگابایت • پخش رسانه در پیش‌نمایش"}</small>
    </div>}
    {mode==="متن خام" ? <textarea aria-label="متن خام مقاله" className="writer-source" value={value}
      onChange={e=>onChange(e.target.value)} /> : mode==="پیش‌نمایش" ?
      <div className="p-5 min-h-64 overflow-auto"><MarkdownRenderer content={value || "هنوز متنی نوشته نشده است."}/></div> :
      <MDXEditor ref={ref} markdown={value} plugins={plugins} placeholder={placeholder}
        contentEditableClassName="writer-page" className={resolvedTheme==="dark"?"dark-theme dark-editor":""}
        onChange={(text,initial)=>{if(!initial) onChange(text);}}
        onError={()=>{setMode("متن خام");toast.error("این قالب در ویرایش دیداری پشتیبانی نمی‌شود. متن اصلی حفظ شد.");}}/>}
    <footer>{words.toLocaleString("fa-IR")} واژه · حدود {Math.ceil(words/200).toLocaleString("fa-IR")} دقیقه مطالعه</footer>
  </section>;
}

import { useEffect, useMemo, useRef, useState } from "react";
import type { EmailBlock, EmailColumn, EmailContent, EmailRow, BoxStyle, SocialLink } from "@/lib/email-blocks";
import { newBlock, newColumn, newRow, normalizeContent, parseHtmlToRows, renderEmail, renderBlock } from "@/lib/email-blocks";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getSettings } from "@/lib/settings.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Heading1, Type as TypeIcon, Image as ImageIcon, MousePointerClick, Minus,
  StretchVertical, ChevronUp, ChevronDown, Trash2, Plus, Code2, Columns3, Rows3,
  Share2, UsersRound, Bold, Italic, Underline as UnderlineIcon, Strikethrough,
} from "lucide-react";
import { toast } from "sonner";

type Sel =
  | { kind: "row"; rowId: string }
  | { kind: "column"; rowId: string; colId: string }
  | { kind: "block"; rowId: string; colId: string; blockId: string }
  | null;

const BLOCK_TYPES = ["heading","text","image","button","divider","spacer","social-follow","social-share","html"] as const;
const ICON: Record<EmailBlock["type"], any> = {
  heading: Heading1, text: TypeIcon, image: ImageIcon, button: MousePointerClick,
  divider: Minus, spacer: StretchVertical, html: Code2,
  "social-follow": UsersRound, "social-share": Share2,
};

export function EmailBlockEditor({
  value, onChange, showSubject = true,
}: { value: EmailContent; onChange: (v: EmailContent) => void; showSubject?: boolean }) {
  const content = useMemo(() => normalizeContent(value), [value]);
  const rows = content.rows ?? [];
  const [sel, setSel] = useState<Sel>(null);
  const [tab, setTab] = useState<"design" | "html" | "preview">("design");
  const [htmlDraft, setHtmlDraft] = useState("");

  const settingsFn = useServerFn(getSettings);
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: () => settingsFn() });
  const defaultSocialLinks: SocialLink[] = ((settings as any)?.social_links ?? []) as SocialLink[];

  const preview = useMemo(() => renderEmail(content).html, [content]);
  useEffect(() => { if (tab === "html") setHtmlDraft(content.rawHtml ?? preview); }, [tab]);

  const update = (patch: Partial<EmailContent>) => onChange({ ...content, ...patch });
  const setRows = (rs: EmailRow[]) => update({ rows: rs, rawHtml: undefined });

  /* ----- row / column / block mutations ----- */
  const addRow = (n: number) => { const r = newRow(n); setRows([...rows, r]); setSel({ kind: "row", rowId: r.id }); };
  const removeRow = (id: string) => { setRows(rows.filter((r) => r.id !== id)); if (sel && "rowId" in sel && sel.rowId === id) setSel(null); };
  const moveRow = (id: string, dir: -1 | 1) => {
    const i = rows.findIndex((r) => r.id === id); const j = i + dir;
    if (i < 0 || j < 0 || j >= rows.length) return;
    const next = [...rows]; [next[i], next[j]] = [next[j], next[i]]; setRows(next);
  };
  const patchRow = (id: string, patch: Partial<EmailRow>) =>
    setRows(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const setRowColumns = (id: string, count: number) => {
    const r = rows.find((r) => r.id === id); if (!r) return;
    const cur = r.columns;
    let next = cur.slice(0, count);
    while (next.length < count) next.push(newColumn());
    patchRow(id, { columns: next });
  };

  const patchColumn = (rowId: string, colId: string, patch: Partial<EmailColumn>) =>
    setRows(rows.map((r) => r.id !== rowId ? r : { ...r, columns: r.columns.map((c) => c.id === colId ? { ...c, ...patch } : c) }));

  const addBlock = (rowId: string, colId: string, type: EmailBlock["type"]) => {
    const b = newBlock(type);
    if (b.type === "social-follow" && defaultSocialLinks.length > 0) {
      (b as any).links = defaultSocialLinks;
    }
    setRows(rows.map((r) => r.id !== rowId ? r : {
      ...r, columns: r.columns.map((c) => c.id !== colId ? c : { ...c, blocks: [...c.blocks, b] }),
    }));
    setSel({ kind: "block", rowId, colId, blockId: b.id });
  };
  const patchBlock = (rowId: string, colId: string, blockId: string, patch: Partial<EmailBlock>) =>
    setRows(rows.map((r) => r.id !== rowId ? r : {
      ...r, columns: r.columns.map((c) => c.id !== colId ? c : {
        ...c, blocks: c.blocks.map((b) => b.id !== blockId ? b : ({ ...b, ...patch } as EmailBlock)),
      }),
    }));
  const removeBlock = (rowId: string, colId: string, blockId: string) => {
    setRows(rows.map((r) => r.id !== rowId ? r : {
      ...r, columns: r.columns.map((c) => c.id !== colId ? c : { ...c, blocks: c.blocks.filter((b) => b.id !== blockId) }),
    }));
    if (sel?.kind === "block" && sel.blockId === blockId) setSel(null);
  };
  const moveBlock = (rowId: string, colId: string, blockId: string, dir: -1 | 1) => {
    setRows(rows.map((r) => {
      if (r.id !== rowId) return r;
      return {
        ...r, columns: r.columns.map((c) => {
          if (c.id !== colId) return c;
          const i = c.blocks.findIndex((b) => b.id === blockId); const j = i + dir;
          if (i < 0 || j < 0 || j >= c.blocks.length) return c;
          const bs = [...c.blocks]; [bs[i], bs[j]] = [bs[j], bs[i]]; return { ...c, blocks: bs };
        }),
      };
    }));
  };

  const applyHtml = () => {
    const parsed = parseHtmlToRows(htmlDraft);
    if (!parsed) { toast.error("Couldn't parse HTML"); return; }
    update({ rows: parsed, rawHtml: undefined });
    setTab("design");
    toast.success("HTML imported into editor");
  };

  return (
    <div className="flex flex-col h-full min-h-[560px] gap-3">
      {showSubject && (
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Subject</Label><Input value={content.subject ?? ""} onChange={(e) => update({ subject: e.target.value })} placeholder="Email subject"/></div>
          <div><Label>Preheader</Label><Input value={content.preheader ?? ""} onChange={(e) => update({ preheader: e.target.value })} placeholder="Short preview text"/></div>
        </div>
      )}

      <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="flex-1">
        <TabsList>
          <TabsTrigger value="design">Design</TabsTrigger>
          <TabsTrigger value="html">HTML</TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
        </TabsList>

        <TabsContent value="design" className="m-0">
          <div className="grid grid-cols-12 gap-3">
            {/* Canvas */}
            <div className="col-span-9 space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-muted-foreground">Add row:</span>
                {[1,2,3].map((n) => (
                  <Button key={n} size="sm" variant="outline" onClick={() => addRow(n)}>
                    <Rows3 className="w-3.5 h-3.5 mr-1"/>{n} col
                  </Button>
                ))}
              </div>
              <div className="border rounded-md p-3 bg-muted/30 space-y-3">
                {rows.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-8">Add a row to begin.</p>
                )}
                {rows.map((r, ri) => (
                  <RowCanvas
                    key={r.id} row={r} index={ri} total={rows.length}
                    selected={sel} onSelect={setSel}
                    onAddBlock={addBlock} onRemoveBlock={removeBlock} onMoveBlock={moveBlock}
                    onMoveRow={moveRow} onRemoveRow={removeRow}
                    onSetColumns={(n) => setRowColumns(r.id, n)}
                  />
                ))}
              </div>
            </div>

            {/* Inspector */}
            <div className="col-span-3 border rounded-md p-3 space-y-3 max-h-[640px] overflow-auto">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Inspector</p>
              {!sel && (
                <>
                  <div className="space-y-2">
                    <Label>Page background</Label>
                    <Input type="color" value={content.bgColor ?? "#f3f4f6"} onChange={(e) => update({ bgColor: e.target.value })}/>
                    <Label>Content background</Label>
                    <Input type="color" value={content.contentBgColor ?? "#ffffff"} onChange={(e) => update({ contentBgColor: e.target.value })}/>
                  </div>
                  <Separator/>
                  <p className="text-xs text-muted-foreground">Select a row, column, or block to edit.</p>
                </>
              )}
              {sel?.kind === "row" && (() => {
                const row = rows.find((r) => r.id === sel.rowId); if (!row) return null;
                return (
                  <>
                    <p className="text-xs">Row · {row.columns.length} column(s)</p>
                    <Label>Columns</Label>
                    <Select value={String(row.columns.length)} onValueChange={(v) => setRowColumns(row.id, Number(v))}>
                      <SelectTrigger><SelectValue/></SelectTrigger>
                      <SelectContent>{[1,2,3,4].map((n)=><SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
                    </Select>
                    <BoxStyleEditor value={row.style ?? {}} onChange={(s) => patchRow(row.id, { style: s })}/>
                  </>
                );
              })()}
              {sel?.kind === "column" && (() => {
                const row = rows.find((r) => r.id === sel.rowId); const col = row?.columns.find((c) => c.id === sel.colId);
                if (!row || !col) return null;
                return (
                  <>
                    <p className="text-xs">Column</p>
                    <BoxStyleEditor value={col.style ?? {}} onChange={(s) => patchColumn(row.id, col.id, { style: s })}/>
                  </>
                );
              })()}
              {sel?.kind === "block" && (() => {
                const row = rows.find((r) => r.id === sel.rowId); const col = row?.columns.find((c) => c.id === sel.colId);
                const block = col?.blocks.find((b) => b.id === sel.blockId);
                if (!row || !col || !block) return null;
                return (
                  <BlockInspector block={block} onChange={(p) => patchBlock(row.id, col.id, block.id, p)} defaultSocialLinks={defaultSocialLinks}/>
                );
              })()}
              <Separator/>
              <div className="text-xs text-muted-foreground">
                Merge tags: <code>{"{{first_name}}"}</code>, <code>{"{{full_name}}"}</code>, <code>{"{{title}}"}</code>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="html" className="m-0 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Edit raw HTML, then Apply to import it back into the designer.</p>
            <Button size="sm" onClick={applyHtml}>Apply HTML to designer</Button>
          </div>
          <Textarea value={htmlDraft} onChange={(e) => setHtmlDraft(e.target.value)} rows={24} className="font-mono text-xs"/>
        </TabsContent>

        <TabsContent value="preview" className="m-0">
          <iframe title="preview" className="w-full h-[640px] bg-white rounded-md border" srcDoc={preview}/>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ---------- subcomponents ---------- */

function RowCanvas({
  row, index, total, selected, onSelect,
  onAddBlock, onRemoveBlock, onMoveBlock,
  onMoveRow, onRemoveRow, onSetColumns,
}: {
  row: EmailRow; index: number; total: number; selected: Sel; onSelect: (s: Sel) => void;
  onAddBlock: (rowId: string, colId: string, type: EmailBlock["type"]) => void;
  onRemoveBlock: (rowId: string, colId: string, blockId: string) => void;
  onMoveBlock: (rowId: string, colId: string, blockId: string, dir: -1 | 1) => void;
  onMoveRow: (id: string, dir: -1 | 1) => void;
  onRemoveRow: (id: string) => void;
  onSetColumns: (n: number) => void;
}) {
  const rowActive = selected?.kind === "row" && selected.rowId === row.id;
  const style: React.CSSProperties = {
    background: row.style?.bgColor, padding: row.style?.padding,
    border: row.style?.borderWidth ? `${row.style.borderWidth}px solid ${row.style.borderColor ?? "#000"}` : undefined,
    borderRadius: row.style?.borderRadius,
  };
  return (
    <div className={`relative border rounded-md ${rowActive ? "ring-2 ring-primary" : "border-transparent"}`}>
      <div className="absolute -top-3 left-2 flex gap-1 z-10">
        <button title="Select row" onClick={() => onSelect({ kind: "row", rowId: row.id })} className="bg-background border rounded px-1.5 py-0.5 text-[10px] flex items-center gap-1">
          <Rows3 className="w-3 h-3"/>Row
        </button>
        <button onClick={() => onMoveRow(row.id, -1)} disabled={index === 0} className="bg-background border rounded p-0.5 disabled:opacity-40"><ChevronUp className="w-3 h-3"/></button>
        <button onClick={() => onMoveRow(row.id, 1)} disabled={index === total - 1} className="bg-background border rounded p-0.5 disabled:opacity-40"><ChevronDown className="w-3 h-3"/></button>
        <button onClick={() => onRemoveRow(row.id)} className="bg-background border rounded p-0.5"><Trash2 className="w-3 h-3 text-destructive"/></button>
        <select value={row.columns.length} onChange={(e) => onSetColumns(Number(e.target.value))} className="bg-background border rounded text-[10px] px-1">
          {[1,2,3,4].map((n)=><option key={n} value={n}>{n} col</option>)}
        </select>
      </div>
      <div className="bg-white rounded-sm" style={style}>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${row.columns.length}, minmax(0,1fr))` }}>
          {row.columns.map((c) => (
            <ColumnCanvas key={c.id} row={row} col={c} selected={selected} onSelect={onSelect}
              onAddBlock={onAddBlock} onRemoveBlock={onRemoveBlock} onMoveBlock={onMoveBlock}/>
          ))}
        </div>
      </div>
    </div>
  );
}

function ColumnCanvas({
  row, col, selected, onSelect,
  onAddBlock, onRemoveBlock, onMoveBlock,
}: {
  row: EmailRow; col: EmailColumn; selected: Sel; onSelect: (s: Sel) => void;
  onAddBlock: (rowId: string, colId: string, type: EmailBlock["type"]) => void;
  onRemoveBlock: (rowId: string, colId: string, blockId: string) => void;
  onMoveBlock: (rowId: string, colId: string, blockId: string, dir: -1 | 1) => void;
}) {
  const active = selected?.kind === "column" && selected.colId === col.id;
  const style: React.CSSProperties = {
    background: col.style?.bgColor, padding: col.style?.padding ?? 8,
    margin: col.style?.margin,
    border: col.style?.borderWidth ? `${col.style.borderWidth}px solid ${col.style.borderColor ?? "#000"}` : undefined,
    borderRadius: col.style?.borderRadius,
  };
  return (
    <div className={`rounded-sm ${active ? "ring-2 ring-primary" : "ring-1 ring-dashed ring-border"}`} style={style}
         onClick={(e) => { e.stopPropagation(); onSelect({ kind: "column", rowId: row.id, colId: col.id }); }}>
      <div className="space-y-2">
        {col.blocks.length === 0 && <p className="text-[11px] text-muted-foreground text-center py-2">Empty column</p>}
        {col.blocks.map((b, i) => {
          const Icon = ICON[b.type];
          const isActive = selected?.kind === "block" && selected.blockId === b.id;
          return (
            <div key={b.id}
              className={`group relative rounded border ${isActive ? "ring-2 ring-primary border-primary" : "border-transparent hover:border-border"} cursor-pointer`}
              onClick={(e) => { e.stopPropagation(); onSelect({ kind: "block", rowId: row.id, colId: col.id, blockId: b.id }); }}>
              <div className="absolute -top-2 right-1 z-10 hidden group-hover:flex gap-0.5 bg-background border rounded shadow-sm">
                <span className="px-1 py-0.5 text-[9px] text-muted-foreground flex items-center gap-1"><Icon className="w-2.5 h-2.5"/>{b.type}</span>
                <button onClick={(e) => { e.stopPropagation(); onMoveBlock(row.id, col.id, b.id, -1); }} disabled={i === 0} className="p-0.5 disabled:opacity-30"><ChevronUp className="w-3 h-3"/></button>
                <button onClick={(e) => { e.stopPropagation(); onMoveBlock(row.id, col.id, b.id, 1); }} disabled={i === col.blocks.length - 1} className="p-0.5 disabled:opacity-30"><ChevronDown className="w-3 h-3"/></button>
                <button onClick={(e) => { e.stopPropagation(); onRemoveBlock(row.id, col.id, b.id); }} className="p-0.5"><Trash2 className="w-3 h-3 text-destructive"/></button>
              </div>
              <div dangerouslySetInnerHTML={{ __html: renderBlock(b) }} />
            </div>
          );
        })}
        <AddBlockMenu onAdd={(t) => onAddBlock(row.id, col.id, t)}/>
      </div>
    </div>
  );
}

function AddBlockMenu({ onAdd }: { onAdd: (t: EmailBlock["type"]) => void }) {
  return (
    <div className="flex flex-wrap gap-1 pt-1">
      {BLOCK_TYPES.map((t) => {
        const Icon = ICON[t];
        return (
          <button key={t} className="text-[10px] border rounded px-1.5 py-0.5 flex items-center gap-1 hover:bg-accent" onClick={(e) => { e.stopPropagation(); onAdd(t); }}>
            <Plus className="w-2.5 h-2.5"/><Icon className="w-3 h-3"/>{t}
          </button>
        );
      })}
    </div>
  );
}

function blockLabel(b: EmailBlock): string {
  if (b.type === "heading" || b.type === "text") return `${b.type}: ${b.text.slice(0, 28)}`;
  if (b.type === "button") return `Button: ${b.text}`;
  if (b.type === "image") return `Image: ${b.alt || b.src.slice(0, 22)}`;
  if (b.type === "html") return `HTML snippet`;
  return b.type;
}

function BoxStyleEditor({ value, onChange }: { value: BoxStyle; onChange: (s: BoxStyle) => void }) {
  const set = (p: Partial<BoxStyle>) => onChange({ ...value, ...p });
  return (
    <div className="space-y-2">
      <Label>Background</Label>
      <Input type="color" value={value.bgColor ?? "#ffffff"} onChange={(e) => set({ bgColor: e.target.value })}/>
      <Label>Padding (px)</Label>
      <Input type="number" value={value.padding ?? 8} onChange={(e) => set({ padding: Number(e.target.value) })}/>
      <Label>Margin (px)</Label>
      <Input type="number" value={value.margin ?? 0} onChange={(e) => set({ margin: Number(e.target.value) })}/>
      <Label>Border width (px)</Label>
      <Input type="number" value={value.borderWidth ?? 0} onChange={(e) => set({ borderWidth: Number(e.target.value) })}/>
      <Label>Border color</Label>
      <Input type="color" value={value.borderColor ?? "#e5e7eb"} onChange={(e) => set({ borderColor: e.target.value })}/>
      <Label>Border radius (px)</Label>
      <Input type="number" value={value.borderRadius ?? 0} onChange={(e) => set({ borderRadius: Number(e.target.value) })}/>
    </div>
  );
}

function RichTextEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const lastSet = useRef<string>("");
  useEffect(() => {
    if (ref.current && lastSet.current !== value && document.activeElement !== ref.current) {
      ref.current.innerHTML = value || "";
      lastSet.current = value || "";
    }
  }, [value]);
  const cmd = (c: string, val?: string) => {
    ref.current?.focus();
    document.execCommand(c, false, val);
    const html = ref.current?.innerHTML ?? "";
    lastSet.current = html;
    onChange(html);
  };
  const btn = "border rounded px-1.5 py-0.5 hover:bg-accent text-xs";
  return (
    <div className="space-y-1">
      <div className="flex gap-1 flex-wrap items-center">
        <button type="button" className={btn} onMouseDown={(e) => { e.preventDefault(); cmd("bold"); }}><Bold className="w-3 h-3"/></button>
        <button type="button" className={btn} onMouseDown={(e) => { e.preventDefault(); cmd("italic"); }}><Italic className="w-3 h-3"/></button>
        <button type="button" className={btn} onMouseDown={(e) => { e.preventDefault(); cmd("underline"); }}><UnderlineIcon className="w-3 h-3"/></button>
        <button type="button" className={btn} onMouseDown={(e) => { e.preventDefault(); cmd("strikeThrough"); }}><Strikethrough className="w-3 h-3"/></button>
        <input type="color" title="Text color" className="h-6 w-7 border rounded cursor-pointer"
          onMouseDown={(e) => e.preventDefault()}
          onChange={(e) => cmd("foreColor", e.target.value)} />
        <button type="button" className={btn} title="Clear formatting"
          onMouseDown={(e) => { e.preventDefault(); cmd("removeFormat"); }}>Clear</button>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        className="border rounded-md p-2 min-h-[80px] text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
        onInput={(e) => { const h = (e.currentTarget as HTMLDivElement).innerHTML; lastSet.current = h; onChange(h); }}
      />
      <p className="text-[10px] text-muted-foreground">Highlight text to bold, italicize, underline, strike through, or color it.</p>
    </div>
  );
}

function SocialLinksEditor({ links, onChange }: { links: SocialLink[]; onChange: (l: SocialLink[]) => void }) {
  const update = (i: number, patch: Partial<SocialLink>) => onChange(links.map((l, idx) => idx === i ? { ...l, ...patch } : l));
  const remove = (i: number) => onChange(links.filter((_, idx) => idx !== i));
  const add = () => onChange([...links, { name: "", url: "", icon_url: "" }]);
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir; if (j < 0 || j >= links.length) return;
    const next = [...links]; [next[i], next[j]] = [next[j], next[i]]; onChange(next);
  };
  return (
    <div className="space-y-2">
      {links.length === 0 && <p className="text-xs text-muted-foreground">No links yet.</p>}
      {links.map((l, i) => (
        <div key={i} className="border rounded-md p-2 space-y-1.5">
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-muted-foreground flex-1">#{i + 1}</span>
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="p-0.5 disabled:opacity-30"><ChevronUp className="w-3 h-3"/></button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === links.length - 1} className="p-0.5 disabled:opacity-30"><ChevronDown className="w-3 h-3"/></button>
            <button type="button" onClick={() => remove(i)} className="p-0.5"><Trash2 className="w-3 h-3 text-destructive"/></button>
          </div>
          <Input placeholder="Name (Facebook)" value={l.name} onChange={(e) => update(i, { name: e.target.value })}/>
          <Input placeholder="Link URL" value={l.url} onChange={(e) => update(i, { url: e.target.value })}/>
          <Input placeholder="Icon image URL" value={l.icon_url} onChange={(e) => update(i, { icon_url: e.target.value })}/>
        </div>
      ))}
      <Button type="button" size="sm" variant="outline" onClick={add}><Plus className="w-3 h-3 mr-1"/>Add link</Button>
    </div>
  );
}

function BlockInspector({ block, onChange, defaultSocialLinks = [] }: { block: EmailBlock; onChange: (p: Partial<EmailBlock>) => void; defaultSocialLinks?: SocialLink[] }) {
  const t = block.type;
  const bs = (block as any).style ?? {};
  const setStyle = (p: Partial<NonNullable<(typeof block)["style"]>>) => onChange({ style: { ...bs, ...p } } as any);
  return (
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{t}</p>
      {(t === "heading" || t === "text") && (
        <>
          <Label>Text</Label>
          <RichTextEditor value={(block as any).text} onChange={(v) => onChange({ text: v } as any)}/>
          <Label>Align</Label>
          <Select value={(block as any).align ?? "left"} onValueChange={(v) => onChange({ align: v as any } as any)}>
            <SelectTrigger><SelectValue/></SelectTrigger>
            <SelectContent><SelectItem value="left">Left</SelectItem><SelectItem value="center">Center</SelectItem><SelectItem value="right">Right</SelectItem></SelectContent>
          </Select>
          <Label>Default color</Label>
          <Input type="color" value={(block as any).color ?? "#111111"} onChange={(e) => onChange({ color: e.target.value } as any)}/>
          {t === "heading" && (
            <>
              <Label>Level</Label>
              <Select value={String((block as any).level ?? 1)} onValueChange={(v) => onChange({ level: Number(v) as 1|2|3 } as any)}>
                <SelectTrigger><SelectValue/></SelectTrigger>
                <SelectContent><SelectItem value="1">H1</SelectItem><SelectItem value="2">H2</SelectItem><SelectItem value="3">H3</SelectItem></SelectContent>
              </Select>
            </>
          )}
        </>
      )}
      {t === "image" && (
        <>
          <Label>Image URL</Label><Input value={(block as any).src} onChange={(e) => onChange({ src: e.target.value } as any)}/>
          <Label>Alt text</Label><Input value={(block as any).alt ?? ""} onChange={(e) => onChange({ alt: e.target.value } as any)}/>
          <Label>Link URL (optional)</Label><Input value={(block as any).href ?? ""} onChange={(e) => onChange({ href: e.target.value } as any)}/>
          <Label>Width (px)</Label><Input type="number" value={(block as any).width ?? 560} onChange={(e) => onChange({ width: Number(e.target.value) } as any)}/>
        </>
      )}
      {t === "button" && (
        <>
          <Label>Label</Label>
          <RichTextEditor value={(block as any).text} onChange={(v) => onChange({ text: v } as any)}/>
          <Label>URL</Label><Input value={(block as any).href} onChange={(e) => onChange({ href: e.target.value } as any)}/>
          <Label>Background</Label><Input type="color" value={(block as any).bgColor ?? "#2563eb"} onChange={(e) => onChange({ bgColor: e.target.value } as any)}/>
          <Label>Text color</Label><Input type="color" value={(block as any).color ?? "#ffffff"} onChange={(e) => onChange({ color: e.target.value } as any)}/>
          <Label>Align</Label>
          <Select value={(block as any).align ?? "left"} onValueChange={(v) => onChange({ align: v as any } as any)}>
            <SelectTrigger><SelectValue/></SelectTrigger>
            <SelectContent><SelectItem value="left">Left</SelectItem><SelectItem value="center">Center</SelectItem><SelectItem value="right">Right</SelectItem></SelectContent>
          </Select>
        </>
      )}
      {t === "spacer" && (
        <><Label>Height (px)</Label><Input type="number" value={(block as any).height ?? 24} onChange={(e) => onChange({ height: Number(e.target.value) } as any)}/></>
      )}
      {t === "divider" && (
        <><Label>Color</Label><Input type="color" value={(block as any).color ?? "#e5e7eb"} onChange={(e) => onChange({ color: e.target.value } as any)}/></>
      )}
      {t === "social-follow" && (
        <>
          <Label>Align</Label>
          <Select value={(block as any).align ?? "center"} onValueChange={(v) => onChange({ align: v as any } as any)}>
            <SelectTrigger><SelectValue/></SelectTrigger>
            <SelectContent><SelectItem value="left">Left</SelectItem><SelectItem value="center">Center</SelectItem><SelectItem value="right">Right</SelectItem></SelectContent>
          </Select>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Icon size</Label><Input type="number" value={(block as any).iconSize ?? 28} onChange={(e) => onChange({ iconSize: Number(e.target.value) } as any)}/></div>
            <div><Label>Gap</Label><Input type="number" value={(block as any).gap ?? 10} onChange={(e) => onChange({ gap: Number(e.target.value) } as any)}/></div>
          </div>
          <div className="flex items-center justify-between">
            <Label>Links</Label>
            <Button type="button" size="sm" variant="ghost" disabled={defaultSocialLinks.length === 0}
              onClick={() => onChange({ links: defaultSocialLinks } as any)}>Load from Settings</Button>
          </div>
          <SocialLinksEditor links={(block as any).links ?? []} onChange={(l) => onChange({ links: l } as any)}/>
        </>
      )}
      {t === "social-share" && (
        <>
          <Label>URL to share</Label>
          <Input placeholder="https://example.com/post" value={(block as any).url ?? ""} onChange={(e) => onChange({ url: e.target.value } as any)}/>
          <Label>Align</Label>
          <Select value={(block as any).align ?? "center"} onValueChange={(v) => onChange({ align: v as any } as any)}>
            <SelectTrigger><SelectValue/></SelectTrigger>
            <SelectContent><SelectItem value="left">Left</SelectItem><SelectItem value="center">Center</SelectItem><SelectItem value="right">Right</SelectItem></SelectContent>
          </Select>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Icon size</Label><Input type="number" value={(block as any).iconSize ?? 28} onChange={(e) => onChange({ iconSize: Number(e.target.value) } as any)}/></div>
            <div><Label>Gap</Label><Input type="number" value={(block as any).gap ?? 10} onChange={(e) => onChange({ gap: Number(e.target.value) } as any)}/></div>
          </div>
          <Label>Networks</Label>
          <div className="grid grid-cols-2 gap-1 text-xs">
            {(["facebook","twitter","linkedin","whatsapp","telegram","email"] as const).map((n) => {
              const checked = ((block as any).networks ?? []).includes(n);
              return (
                <label key={n} className="flex items-center gap-1.5 border rounded px-2 py-1 cursor-pointer">
                  <input type="checkbox" checked={checked} onChange={(e) => {
                    const cur: string[] = (block as any).networks ?? [];
                    const next = e.target.checked ? [...cur, n] : cur.filter((x) => x !== n);
                    onChange({ networks: next } as any);
                  }}/>
                  <span className="capitalize">{n}</span>
                </label>
              );
            })}
          </div>
        </>
      )}
      {t === "html" && (
        <><Label>HTML</Label><Textarea rows={8} className="font-mono text-xs" value={(block as any).html} onChange={(e) => onChange({ html: e.target.value } as any)}/></>
      )}
      {(t === "heading" || t === "text" || t === "button" || t === "image") && (
        <>
          <Separator/>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Typography</p>
          <Label>Font size (px)</Label>
          <Input type="number" value={bs.fontSize ?? ""} placeholder="auto" onChange={(e) => setStyle({ fontSize: e.target.value ? Number(e.target.value) : undefined })}/>
          <Label>Font family</Label>
          <Select value={bs.fontFamily ?? "inherit"} onValueChange={(v) => setStyle({ fontFamily: v === "inherit" ? undefined : v })}>
            <SelectTrigger><SelectValue/></SelectTrigger>
            <SelectContent>
              <SelectItem value="inherit">Default</SelectItem>
              <SelectItem value="Arial, sans-serif">Arial</SelectItem>
              <SelectItem value="Helvetica, Arial, sans-serif">Helvetica</SelectItem>
              <SelectItem value="Georgia, serif">Georgia</SelectItem>
              <SelectItem value="'Times New Roman', Times, serif">Times New Roman</SelectItem>
              <SelectItem value="'Courier New', monospace">Courier New</SelectItem>
              <SelectItem value="Verdana, Geneva, sans-serif">Verdana</SelectItem>
              <SelectItem value="Tahoma, Geneva, sans-serif">Tahoma</SelectItem>
              <SelectItem value="'Trebuchet MS', sans-serif">Trebuchet MS</SelectItem>
            </SelectContent>
          </Select>
          <Label>Font weight</Label>
          <Select value={String(bs.fontWeight ?? "")} onValueChange={(v) => setStyle({ fontWeight: v ? Number(v) : undefined })}>
            <SelectTrigger><SelectValue placeholder="default"/></SelectTrigger>
            <SelectContent>
              <SelectItem value="300">Light (300)</SelectItem>
              <SelectItem value="400">Regular (400)</SelectItem>
              <SelectItem value="500">Medium (500)</SelectItem>
              <SelectItem value="600">Semibold (600)</SelectItem>
              <SelectItem value="700">Bold (700)</SelectItem>
              <SelectItem value="800">Extra-bold (800)</SelectItem>
            </SelectContent>
          </Select>
        </>
      )}
      <Separator/>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">Spacing</p>
      <Label>Margin top (px)</Label>
      <Input type="number" value={bs.marginTop ?? ""} placeholder="0" onChange={(e) => setStyle({ marginTop: e.target.value ? Number(e.target.value) : undefined })}/>
      <Label>Margin bottom (px)</Label>
      <Input type="number" value={bs.marginBottom ?? ""} placeholder="0" onChange={(e) => setStyle({ marginBottom: e.target.value ? Number(e.target.value) : undefined })}/>
    </div>
  );
}
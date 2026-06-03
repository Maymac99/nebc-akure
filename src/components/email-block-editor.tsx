import { useMemo, useState } from "react";
import type { EmailBlock, EmailContent } from "@/lib/email-blocks";
import { newBlock, renderEmail } from "@/lib/email-blocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Heading1, Type as TypeIcon, Image as ImageIcon, MousePointerClick, Minus,
  StretchVertical, ChevronUp, ChevronDown, Trash2, Plus,
} from "lucide-react";

const ICON: Record<EmailBlock["type"], any> = {
  heading: Heading1, text: TypeIcon, image: ImageIcon, button: MousePointerClick, divider: Minus, spacer: StretchVertical,
};

export function EmailBlockEditor({
  value, onChange, showSubject = true,
}: { value: EmailContent; onChange: (v: EmailContent) => void; showSubject?: boolean }) {
  const blocks = value.blocks ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(blocks[0]?.id ?? null);
  const selected = useMemo(() => blocks.find((b) => b.id === selectedId) ?? null, [blocks, selectedId]);
  const preview = useMemo(() => renderEmail(value).html, [value]);

  const update = (patch: Partial<EmailContent>) => onChange({ ...value, ...patch });
  const setBlocks = (bs: EmailBlock[]) => update({ blocks: bs });

  const add = (t: EmailBlock["type"]) => {
    const b = newBlock(t);
    setBlocks([...blocks, b]);
    setSelectedId(b.id);
  };
  const move = (id: string, dir: -1 | 1) => {
    const i = blocks.findIndex((b) => b.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    setBlocks(next);
  };
  const remove = (id: string) => {
    setBlocks(blocks.filter((b) => b.id !== id));
    if (selectedId === id) setSelectedId(null);
  };
  const patchBlock = (id: string, patch: Partial<EmailBlock>) => {
    setBlocks(blocks.map((b) => (b.id === id ? ({ ...b, ...patch } as EmailBlock) : b)));
  };

  return (
    <div className="grid grid-cols-12 gap-3 h-full min-h-[500px]">
      {/* Blocks list / add */}
      <div className="col-span-3 space-y-3 border-r pr-3">
        {showSubject && (
          <div className="space-y-2">
            <Label>Subject</Label>
            <Input value={value.subject ?? ""} onChange={(e) => update({ subject: e.target.value })} placeholder="Email subject"/>
            <Label>Preheader</Label>
            <Input value={value.preheader ?? ""} onChange={(e) => update({ preheader: e.target.value })} placeholder="Short preview text"/>
          </div>
        )}
        <div>
          <Label>Add block</Label>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {(["heading","text","image","button","divider","spacer"] as const).map((t) => {
              const Icon = ICON[t];
              return (
                <Button key={t} size="sm" variant="outline" onClick={() => add(t)} className="justify-start">
                  <Icon className="w-4 h-4 mr-1"/>{t}
                </Button>
              );
            })}
          </div>
        </div>
        <div>
          <Label>Layout</Label>
          <Card className="mt-2 divide-y">
            {blocks.length === 0 && <div className="p-3 text-xs text-muted-foreground">No blocks yet.</div>}
            {blocks.map((b, i) => {
              const Icon = ICON[b.type];
              const active = b.id === selectedId;
              return (
                <div key={b.id} className={`p-2 flex items-center gap-1 cursor-pointer ${active ? "bg-accent" : ""}`} onClick={() => setSelectedId(b.id)}>
                  <Icon className="w-3.5 h-3.5 text-muted-foreground"/>
                  <span className="text-xs flex-1 truncate">{labelFor(b)}</span>
                  <button onClick={(e) => { e.stopPropagation(); move(b.id, -1); }} disabled={i === 0} className="disabled:opacity-30"><ChevronUp className="w-3 h-3"/></button>
                  <button onClick={(e) => { e.stopPropagation(); move(b.id, 1); }} disabled={i === blocks.length - 1} className="disabled:opacity-30"><ChevronDown className="w-3 h-3"/></button>
                  <button onClick={(e) => { e.stopPropagation(); remove(b.id); }}><Trash2 className="w-3 h-3 text-destructive"/></button>
                </div>
              );
            })}
          </Card>
        </div>
      </div>

      {/* Preview */}
      <div className="col-span-6 border rounded-md overflow-hidden bg-muted">
        <Tabs defaultValue="preview" className="h-full">
          <TabsList className="w-full rounded-none">
            <TabsTrigger value="preview" className="flex-1">Preview</TabsTrigger>
            <TabsTrigger value="html" className="flex-1">HTML</TabsTrigger>
          </TabsList>
          <TabsContent value="preview" className="m-0">
            <iframe title="preview" className="w-full h-[600px] bg-white" srcDoc={preview}/>
          </TabsContent>
          <TabsContent value="html" className="m-0">
            <pre className="text-xs p-3 overflow-auto h-[600px] bg-card">{preview}</pre>
          </TabsContent>
        </Tabs>
      </div>

      {/* Inspector */}
      <div className="col-span-3 pl-3 border-l space-y-3">
        {!selected && <p className="text-xs text-muted-foreground">Select a block to edit.</p>}
        {selected && <BlockInspector block={selected} onChange={(p) => patchBlock(selected.id, p)}/>}
        <div className="border-t pt-3 text-xs text-muted-foreground">
          Merge tags: <code>{"{{first_name}}"}</code>, <code>{"{{full_name}}"}</code>, <code>{"{{title}}"}</code>
        </div>
      </div>
    </div>
  );
}

function labelFor(b: EmailBlock): string {
  if (b.type === "heading" || b.type === "text") return `${b.type}: ${b.text.slice(0, 30)}`;
  if (b.type === "button") return `Button: ${b.text}`;
  if (b.type === "image") return `Image: ${b.alt || b.src.slice(0, 24)}`;
  return b.type;
}

function BlockInspector({ block, onChange }: { block: EmailBlock; onChange: (p: Partial<EmailBlock>) => void }) {
  const t = block.type;
  return (
    <div className="space-y-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{t}</p>
      {(t === "heading" || t === "text") && (
        <>
          <Label>Text</Label>
          <Textarea rows={t === "heading" ? 2 : 6} value={(block as any).text} onChange={(e) => onChange({ text: e.target.value } as any)}/>
          <Label>Align</Label>
          <Select value={(block as any).align ?? "left"} onValueChange={(v) => onChange({ align: v as any } as any)}>
            <SelectTrigger><SelectValue/></SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left</SelectItem><SelectItem value="center">Center</SelectItem><SelectItem value="right">Right</SelectItem>
            </SelectContent>
          </Select>
          <Label>Color</Label>
          <Input type="color" value={(block as any).color ?? "#111111"} onChange={(e) => onChange({ color: e.target.value } as any)}/>
          {t === "heading" && (
            <>
              <Label>Level</Label>
              <Select value={String((block as any).level ?? 1)} onValueChange={(v) => onChange({ level: Number(v) as 1|2|3 } as any)}>
                <SelectTrigger><SelectValue/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">H1</SelectItem><SelectItem value="2">H2</SelectItem><SelectItem value="3">H3</SelectItem>
                </SelectContent>
              </Select>
            </>
          )}
        </>
      )}
      {t === "image" && (
        <>
          <Label>Image URL</Label>
          <Input value={(block as any).src} onChange={(e) => onChange({ src: e.target.value } as any)}/>
          <Label>Alt text</Label>
          <Input value={(block as any).alt ?? ""} onChange={(e) => onChange({ alt: e.target.value } as any)}/>
          <Label>Link URL (optional)</Label>
          <Input value={(block as any).href ?? ""} onChange={(e) => onChange({ href: e.target.value } as any)}/>
          <Label>Width (px)</Label>
          <Input type="number" value={(block as any).width ?? 560} onChange={(e) => onChange({ width: Number(e.target.value) } as any)}/>
        </>
      )}
      {t === "button" && (
        <>
          <Label>Label</Label>
          <Input value={(block as any).text} onChange={(e) => onChange({ text: e.target.value } as any)}/>
          <Label>URL</Label>
          <Input value={(block as any).href} onChange={(e) => onChange({ href: e.target.value } as any)}/>
          <Label>Background</Label>
          <Input type="color" value={(block as any).bgColor ?? "#2563eb"} onChange={(e) => onChange({ bgColor: e.target.value } as any)}/>
          <Label>Text color</Label>
          <Input type="color" value={(block as any).color ?? "#ffffff"} onChange={(e) => onChange({ color: e.target.value } as any)}/>
        </>
      )}
      {t === "spacer" && (
        <>
          <Label>Height (px)</Label>
          <Input type="number" value={(block as any).height ?? 24} onChange={(e) => onChange({ height: Number(e.target.value) } as any)}/>
        </>
      )}
      {t === "divider" && (
        <>
          <Label>Color</Label>
          <Input type="color" value={(block as any).color ?? "#e5e7eb"} onChange={(e) => onChange({ color: e.target.value } as any)}/>
        </>
      )}
    </div>
  );
}
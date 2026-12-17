'use client';

import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { useApp } from '@/components/providers/AppProviders';
import { Badge, Button, Card, Input, Select } from '@/components/ui/primitives';
import {
  DEFAULT_CERTIFICATE_ELEMENTS,
  DESIGN_18_PRODUCTS,
  DESIGN_8_PAGE_SIZES,
  type DesignElement,
} from '@/modules/design/presets';
import {
  Copy,
  Download,
  Lock,
  Plus,
  QrCode,
  Redo2,
  Save,
  Square,
  Trash2,
  Type,
  Undo2,
  Unlock,
} from 'lucide-react';

interface SavedProject {
  id: string;
  title: string;
  productKind: string;
  pageSize: string;
  widthPx: number;
  heightPx: number;
  background: string;
  elementsJson: DesignElement[];
}

export function DesignStudioClient({
  isLoggedIn,
  initialProjects,
}: {
  isLoggedIn: boolean;
  initialProjects: SavedProject[];
}) {
  const { toast } = useApp();
  const [projects, setProjects] = useState(initialProjects);
  const [projectId, setProjectId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('Giấy khen học sinh tiêu biểu 2026');
  const [productKind, setProductKind] = useState<string>('Giấy khen');
  const [pageSize, setPageSize] = useState<string>('A4');
  const [background, setBackground] = useState('#FFFFFF');

  const [elements, setElements] = useState<DesignElement[]>(DEFAULT_CERTIFICATE_ELEMENTS);
  const [undoStack, setUndoStack] = useState<DesignElement[][]>([]);
  const [redoStack, setRedoStack] = useState<DesignElement[][]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(DEFAULT_CERTIFICATE_ELEMENTS[1].id);
  const [dragState, setDragState] = useState<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [saving, setSaving] = useState(false);

  const dims = DESIGN_8_PAGE_SIZES[pageSize] || DESIGN_8_PAGE_SIZES.A4;
  const selectedEl = elements.find((e) => e.id === selectedId) || null;

  const commitElements = (next: DesignElement[]) => {
    setUndoStack((prev) => [...prev.slice(-24), elements]);
    setRedoStack([]);
    setElements(next);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, elements]);
    setUndoStack((u) => u.slice(0, -1));
    setElements(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, elements]);
    setRedoStack((r) => r.slice(0, -1));
    setElements(next);
  };

  const addElement = (type: DesignElement['type']) => {
    const id = `${type}-${Date.now()}`;
    const el: DesignElement =
      type === 'text'
        ? { id, type: 'text', x: 80, y: 80, w: 320, h: 44, text: 'Nội dung mới', color: '#0F172A', fontSize: 22 }
        : type === 'rect'
        ? { id, type: 'rect', x: 100, y: 120, w: 220, h: 120, fill: '#E0E7FF', color: '#4F46E5' }
        : type === 'badge'
        ? { id, type: 'badge', x: 120, y: 180, w: 260, h: 44, text: 'NHÃN NỔI BẬT', fill: '#06B6D4', color: '#FFFFFF', fontSize: 15 }
        : type === 'math'
        ? { id, type: 'math', x: 120, y: 240, w: 280, h: 48, text: 'a² + b² = c²', fill: '#F8FAFC', color: '#4F46E5', fontSize: 20 }
        : { id, type: 'qr', x: 560, y: 360, w: 92, h: 92, text: 'vhhedu.tech', fill: '#0F172A', color: '#FFFFFF' };
    commitElements([...elements, el]);
    setSelectedId(id);
  };

  const updateSelected = (patch: Partial<DesignElement>) => {
    if (!selectedId) return;
    commitElements(elements.map((e) => (e.id === selectedId ? { ...e, ...patch } : e)));
  };

  const duplicateSelected = () => {
    if (!selectedEl) return;
    const copy: DesignElement = { ...selectedEl, id: `${selectedEl.type}-${Date.now()}`, x: selectedEl.x + 20, y: selectedEl.y + 20, locked: false };
    commitElements([...elements, copy]);
    setSelectedId(copy.id);
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    commitElements(elements.filter((e) => e.id !== selectedId));
    setSelectedId(null);
  };

  const renderToOffscreenCanvas = (): HTMLCanvasElement => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = dims.w * scale;
    canvas.height = dims.h * scale;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(scale, scale);

    ctx.fillStyle = background;
    ctx.fillRect(0, 0, dims.w, dims.h);

    for (const el of elements) {
      if (el.type === 'rect') {
        ctx.fillStyle = el.fill || '#E0E7FF';
        ctx.fillRect(el.x, el.y, el.w, el.h);
        ctx.strokeStyle = el.color || '#4F46E5';
        ctx.lineWidth = 3;
        ctx.strokeRect(el.x, el.y, el.w, el.h);
      } else if (el.type === 'badge' || el.type === 'math') {
        ctx.fillStyle = el.fill || '#4F46E5';
        ctx.fillRect(el.x, el.y, el.w, el.h);
        ctx.fillStyle = el.color || '#FFFFFF';
        ctx.font = `bold ${el.fontSize || 16}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.text || '', el.x + el.w / 2, el.y + el.h / 2);
      } else if (el.type === 'qr') {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(el.x, el.y, el.w, el.h);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('QR', el.x + el.w / 2, el.y + el.h / 2 - 8);
        ctx.font = '10px monospace';
        ctx.fillText(el.text || 'vhhedu.tech', el.x + el.w / 2, el.y + el.h / 2 + 12);
      } else {
        ctx.fillStyle = el.color || '#0F172A';
        ctx.font = `bold ${el.fontSize || 20}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.text || '', el.x + el.w / 2, el.y + el.h / 2);
      }
    }
    return canvas;
  };

  const exportImage = (format: 'png' | 'jpeg') => {
    const canvas = renderToOffscreenCanvas();
    const url = canvas.toDataURL(`image/${format}`, 0.95);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/\s+/g, '_')}.${format === 'jpeg' ? 'jpg' : 'png'}`;
    a.click();
    toast({ title: `Đã xuất file ${format.toUpperCase()} chất lượng cao (2x DPI)`, variant: 'success' });
  };

  const exportPdf = async () => {
    const canvas = renderToOffscreenCanvas();
    const pngDataUrl = canvas.toDataURL('image/png');
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([dims.w, dims.h]);
    const pngImage = await pdfDoc.embedPng(pngDataUrl);
    page.drawImage(pngImage, { x: 0, y: 0, width: dims.w, height: dims.h });
    const bytes = await pdfDoc.save();
    const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/\s+/g, '_')}_Print.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Đã xuất file PDF chất lượng in!', variant: 'success' });
  };

  const saveProject = async () => {
    if (!isLoggedIn) {
      toast({ title: 'Vui lòng đăng nhập để lưu thiết kế lên CSDL', variant: 'warning' });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/v1/designs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: projectId,
          title,
          productKind,
          pageSize,
          widthPx: dims.w,
          heightPx: dims.h,
          background,
          elements,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        toast({ title: 'Lỗi lưu thiết kế', description: json.error?.message, variant: 'error' });
        return;
      }
      setProjectId(json.data.id);
      setProjects((prev) => [
        { ...json.data, elementsJson: elements },
        ...prev.filter((p) => p.id !== json.data.id),
      ]);
      toast({ title: 'Đã lưu thiết kế vào PostgreSQL!', variant: 'success' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant="accent">Giai đoạn 6 • Education Design Studio (18 loại ấn phẩm · 8 khổ giấy)</Badge>
          <h1 className="mt-1.5 font-display text-2xl font-extrabold text-ink">
            Trình Thiết kế Học liệu Kéo-Thả
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" disabled={undoStack.length === 0} onClick={handleUndo}>
            <Undo2 className="h-4 w-4" /> Undo
          </Button>
          <Button variant="outline" size="sm" disabled={redoStack.length === 0} onClick={handleRedo}>
            <Redo2 className="h-4 w-4" /> Redo
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportImage('png')}>
            <Download className="h-3.5 w-3.5" /> PNG
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportImage('jpeg')}>
            JPG
          </Button>
          <Button variant="secondary" size="sm" onClick={exportPdf}>
            <Download className="h-3.5 w-3.5" /> Xuất PDF in
          </Button>
          <Button size="sm" loading={saving} onClick={saveProject}>
            <Save className="h-4 w-4" /> Lưu thiết kế
          </Button>
        </div>
      </div>

      {/* Editor Layout */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Add Elements + Project Settings */}
        <Card className="space-y-4 p-4 lg:col-span-3">
          <Input label="Tên thiết kế" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Select
            label="Loại ấn phẩm (18 mẫu)"
            value={productKind}
            onChange={(e) => setProductKind(e.target.value)}
            options={DESIGN_18_PRODUCTS.map((p) => ({ value: p, label: p }))}
          />
          <Select
            label="Kích thước trang (8 khổ)"
            value={pageSize}
            onChange={(e) => setPageSize(e.target.value)}
            options={Object.entries(DESIGN_8_PAGE_SIZES).map(([k, v]) => ({ value: k, label: v.label }))}
          />
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Màu nền trang</label>
            <input type="color" value={background} onChange={(e) => setBackground(e.target.value)} className="h-9 w-full rounded-lg border border-border" />
          </div>

          <div className="space-y-2 border-t border-border pt-3">
            <p className="text-xs font-bold uppercase text-muted">Thêm đối tượng</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={() => addElement('text')}><Type className="h-3.5 w-3.5" /> Văn bản</Button>
              <Button variant="outline" size="sm" onClick={() => addElement('rect')}><Square className="h-3.5 w-3.5" /> Khung</Button>
              <Button variant="outline" size="sm" onClick={() => addElement('badge')}><Plus className="h-3.5 w-3.5" /> Nhãn</Button>
              <Button variant="outline" size="sm" onClick={() => addElement('math')}>∑ Công thức</Button>
              <Button variant="outline" size="sm" onClick={() => addElement('qr')} className="col-span-2"><QrCode className="h-3.5 w-3.5" /> Mã QR</Button>
            </div>
          </div>

          {projects.length > 0 && (
            <div className="space-y-1.5 border-t border-border pt-3">
              <p className="text-xs font-bold uppercase text-muted">Thiết kế đã lưu ({projects.length})</p>
              {projects.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setProjectId(p.id);
                    setTitle(p.title);
                    setProductKind(p.productKind);
                    setPageSize(p.pageSize);
                    setBackground(p.background);
                    setElements(p.elementsJson || []);
                  }}
                  className="block w-full truncate rounded-lg bg-canvas px-2.5 py-1.5 text-left text-xs font-semibold text-ink hover:text-primary"
                >
                  {p.title}
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* Center: Interactive Drag-and-Drop Canvas */}
        <div className="overflow-x-auto rounded-2xl border border-border bg-slate-200/70 p-4 dark:bg-slate-900 lg:col-span-6">
          <div
            className="relative mx-auto select-none shadow-elevated"
            style={{ width: dims.w, height: dims.h, background }}
            onPointerMove={(e) => {
              if (!dragState) return;
              const dx = e.clientX - dragState.startX;
              const dy = e.clientY - dragState.startY;
              setElements((prev) =>
                prev.map((el) =>
                  el.id === dragState.id
                    ? { ...el, x: Math.round(dragState.origX + dx), y: Math.round(dragState.origY + dy) }
                    : el
                )
              );
            }}
            onPointerUp={() => setDragState(null)}
          >
            {elements.map((el) => {
              const isSel = el.id === selectedId;
              return (
                <div
                  key={el.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedId(el.id);
                    if (!el.locked) {
                      setDragState({
                        id: el.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: el.x,
                        origY: el.y,
                      });
                    }
                  }}
                  style={{
                    position: 'absolute',
                    left: el.x,
                    top: el.y,
                    width: el.w,
                    height: el.h,
                    background: el.type === 'text' ? 'transparent' : el.fill || '#E0E7FF',
                    color: el.color || '#0F172A',
                    border: el.type === 'rect' ? `3px solid ${el.color || '#4F46E5'}` : undefined,
                    fontSize: el.fontSize || 18,
                  }}
                  className={`flex items-center justify-center rounded-lg px-2 text-center font-bold ${
                    el.locked ? 'cursor-not-allowed' : 'cursor-move'
                  } ${isSel ? 'ring-2 ring-primary ring-offset-2' : ''}`}
                >
                  {el.type === 'qr' ? (
                    <div className="text-[11px] font-mono leading-tight">
                      <QrCode className="mx-auto mb-1 h-7 w-7" />
                      {el.text}
                    </div>
                  ) : (
                    el.text
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Inspector & Layers */}
        <Card className="space-y-4 p-4 lg:col-span-3">
          <h2 className="font-display text-sm font-bold text-ink">Thuộc tính đối tượng</h2>
          {selectedEl ? (
            <div className="space-y-3">
              {selectedEl.type !== 'rect' && (
                <Input
                  label="Nội dung chữ"
                  value={selectedEl.text || ''}
                  onChange={(e) => updateSelected({ text: e.target.value })}
                />
              )}
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Rộng (px)"
                  type="number"
                  value={selectedEl.w}
                  onChange={(e) => updateSelected({ w: Number(e.target.value) })}
                />
                <Input
                  label="Cao (px)"
                  type="number"
                  value={selectedEl.h}
                  onChange={(e) => updateSelected({ h: Number(e.target.value) })}
                />
              </div>
              <Input
                label="Cỡ chữ (px)"
                type="number"
                value={selectedEl.fontSize || 18}
                onChange={(e) => updateSelected({ fontSize: Number(e.target.value) })}
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold">Màu chữ/viền</label>
                  <input type="color" value={selectedEl.color || '#0F172A'} onChange={(e) => updateSelected({ color: e.target.value })} className="mt-1 h-8 w-full rounded" />
                </div>
                <div>
                  <label className="text-xs font-semibold">Màu nền</label>
                  <input type="color" value={selectedEl.fill || '#4F46E5'} onChange={(e) => updateSelected({ fill: e.target.value })} className="mt-1 h-8 w-full rounded" />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2">
                <Button size="sm" variant="outline" onClick={() => updateSelected({ locked: !selectedEl.locked })}>
                  {selectedEl.locked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  {selectedEl.locked ? 'Mở khóa' : 'Khóa'}
                </Button>
                <Button size="sm" variant="outline" onClick={duplicateSelected}>
                  <Copy className="h-3.5 w-3.5" /> Nhân bản
                </Button>
                <Button size="sm" variant="danger" onClick={deleteSelected}>
                  <Trash2 className="h-3.5 w-3.5" /> Xóa
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted">Chọn một đối tượng trên Canvas để chỉnh sửa.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

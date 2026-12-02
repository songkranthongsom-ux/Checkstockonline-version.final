import React, { useState, useMemo } from 'react';
import { Edit3, PackagePlus, Search, Trash2, ArrowUpDown, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../store/AuthContext';
import { useData } from '../store/DataContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { SearchInput } from '../components/ui/SearchInput';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Item, ItemCategory } from '../types';

const commonUnits = ['ชิ้น', 'กล่อง', 'ด้าม', 'แพ็ค', 'เล่ม', 'ม้วน', 'รีม', 'อัน', 'ชุด', 'PCS.', 'BOX', 'PACK', 'ROLL', 'SET', 'EA', 'BAG', 'BTL', 'CAN'];
const emptyForm = { id: '', name: '', category: '', unit: 'PCS.', imageUrl: '', currentStock: 0, price: undefined as number | undefined, remark: '' };

export const AdminItems = () => {
  const { user } = useAuth();
  const { items, categories: dynamicCategories, addItem, updateItem, deleteItem, addCategory, deleteCategory } = useData();
  const categoryNames = useMemo(() => dynamicCategories.map(c => c.name), [dynamicCategories]);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [itemToDelete, setItemToDelete] = useState<Item | null>(null);
  const [viewMode, setViewMode] = useState<'gallery' | 'list'>('list');
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | 'ทั้งหมด'>('ทั้งหมด');

  // Sorting State
  const [sortBy, setSortBy] = useState<'name' | 'category' | 'stock' | 'id'>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  if (!user || !user.role.includes('ADMIN')) return null;

  const startCreate = () => { 
    setEditingId('new'); 
    setIsCustomCategory(false);
    setCustomCategoryName('');
    setFormData({ ...emptyForm, category: categoryNames[0] || 'อุปกรณ์สำนักงาน' }); 
  };

  const startEdit = (item: Item) => { 
    setEditingId(item.id); 
    setIsCustomCategory(false);
    setCustomCategoryName('');
    setFormData({ 
      id: item.id, 
      name: item.name, 
      category: item.category || '', 
      unit: item.unit, 
      imageUrl: item.imageUrl || '', 
      currentStock: Number(item.currentStock) || 0, 
      price: item.price !== undefined ? Number(item.price) : undefined, 
      remark: item.remark || '' 
    }); 
  };

  const save = async () => {
    if (!formData.name.trim() || !formData.unit.trim() || !formData.id.trim()) {
      toast.error('กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน (รหัสสินค้า, ชื่อ, หน่วยนับ)');
      return;
    }

    setIsSaving(true);
    try {
      let finalCategory = (isCustomCategory ? customCategoryName : formData.category).trim();
      if (!finalCategory) {
        finalCategory = categoryNames[0] || 'ทั่วไป';
      }

      // If user typed a new category, save to categories database too
      if (finalCategory && !categoryNames.includes(finalCategory)) {
        await addCategory(finalCategory);
      }

      const dataToSave: Item = {
        ...formData,
        id: formData.id.trim(),
        name: formData.name.trim(),
        category: finalCategory,
        unit: formData.unit.trim().toUpperCase(),
        imageUrl: formData.imageUrl?.trim() || '',
        remark: formData.remark?.trim() || '',
        currentStock: Math.max(0, Number(formData.currentStock) || 0),
      };

      if (dataToSave.price === undefined || isNaN(Number(dataToSave.price))) {
        delete dataToSave.price;
      } else {
        dataToSave.price = Number(dataToSave.price);
      }
      
      if (editingId === 'new') {
        await addItem(dataToSave, user.name);
        toast.success('เพิ่มอุปกรณ์ใหม่เรียบร้อยแล้ว');
      } else if (editingId) {
        await updateItem(editingId, dataToSave, user.name);
        toast.success('แก้ไขข้อมูลอุปกรณ์เรียบร้อยแล้ว');
      }
      setEditingId(null);
      setIsCustomCategory(false);
      setCustomCategoryName('');
    } catch (err: any) {
      toast.error(err?.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDeleteItem = async () => {
    if (itemToDelete) {
      try {
        await deleteItem(itemToDelete.id, user.name);
        toast.success('ลบอุปกรณ์เรียบร้อยแล้ว');
      } catch (error) {
        toast.error('ไม่สามารถลบอุปกรณ์ได้');
      } finally {
        setItemToDelete(null);
      }
    }
  };

  const handleAddCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (trimmed) {
      try {
        await addCategory(trimmed);
        setNewCategoryName('');
        toast.success('เพิ่มหมวดหมู่เรียบร้อยแล้ว');
      } catch (err) {
        toast.error('ไม่สามารถเพิ่มหมวดหมู่ได้');
      }
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    if (confirm('คุณแน่ใจหรือไม่ว่าต้องการลบหมวดหมู่นี้?')) {
      try {
        await deleteCategory(catId);
        toast.success('ลบหมวดหมู่เรียบร้อยแล้ว');
      } catch (error) {
        toast.error('ไม่สามารถลบหมวดหมู่ได้');
      }
    }
  };
  
  const visibleItems = useMemo(() => {
    const filtered = items.filter(item => {
      const itemCat = String(item.category || '').trim();
      const matchesSearch = `${item.name} ${itemCat} ${item.unit} ${item.id}`.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = activeCategory === 'ทั้งหมด' || itemCat.toLowerCase() === activeCategory.trim().toLowerCase();
      return matchesSearch && matchesCategory;
    });

    return [...filtered].sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'name') {
        comparison = (a.name || '').localeCompare(b.name || '', 'th');
      } else if (sortBy === 'category') {
        comparison = (a.category || '').localeCompare(b.category || '', 'th');
        if (comparison === 0) comparison = (a.name || '').localeCompare(b.name || '', 'th');
      } else if (sortBy === 'stock') {
        comparison = Number(a.currentStock || 0) - Number(b.currentStock || 0);
        if (comparison === 0) comparison = (a.name || '').localeCompare(b.name || '', 'th');
      } else if (sortBy === 'id') {
        comparison = (a.id || '').localeCompare(b.id || '', 'th', { numeric: true });
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [items, search, activeCategory, sortBy, sortDirection]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1 text-sm font-semibold text-primary">Master data</p>
          <h1 className="text-3xl font-bold text-text-primary">จัดการอุปกรณ์</h1>
          <p className="mt-2 text-text-secondary">เพิ่ม แก้ไข และดูข้อมูลอุปกรณ์ที่เปิดให้เบิก</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button variant="secondary" onClick={() => setIsCategoryModalOpen(true)}>
            จัดการหมวดหมู่
          </Button>
          <Button onClick={startCreate}>
            <PackagePlus size={18} className="mr-2" />เพิ่มอุปกรณ์ใหม่
          </Button>
        </div>
      </div>

      {editingId && (
        <Card className="border-primary/30 p-5 sm:p-6 shadow-md animate-in fade-in duration-200">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold">{editingId === 'new' ? 'เพิ่มอุปกรณ์ใหม่' : 'แก้ไขข้อมูลอุปกรณ์'}</h2>
            <Button variant="ghost" size="sm" onClick={() => setEditingId(null)}>ปิด</Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Field label="รหัสสินค้า" className="xl:col-span-1">
              <Input autoFocus={editingId === 'new'} disabled={editingId !== 'new'} value={formData.id} onChange={event => setFormData({ ...formData, id: event.target.value })} placeholder="เช่น 100000374" />
            </Field>
            <Field label="ชื่อรายการ" className="xl:col-span-1 md:col-span-2">
              <Input autoFocus={editingId !== 'new'} value={formData.name} onChange={event => setFormData({ ...formData, name: event.target.value })} placeholder="เช่น กระดาษถ่ายเอกสาร A4" />
            </Field>
            
            <Field label="หมวดหมู่">
              {!isCustomCategory ? (
                <div className="flex gap-2">
                  <select 
                    className="select-control flex-1" 
                    value={formData.category} 
                    onChange={event => {
                      if (event.target.value === '__NEW__') {
                        setIsCustomCategory(true);
                        setCustomCategoryName('');
                      } else {
                        setFormData({ ...formData, category: event.target.value });
                      }
                    }}
                  >
                    {categoryNames.length === 0 && <option value="">ไม่มีหมวดหมู่</option>}
                    {formData.category && !categoryNames.includes(formData.category) && (
                      <option value={formData.category}>{formData.category}</option>
                    )}
                    {categoryNames.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                    <option value="__NEW__">+ สร้างหมวดหมู่ใหม่...</option>
                  </select>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    className="shrink-0 text-xs px-2.5" 
                    onClick={() => { setIsCustomCategory(true); setCustomCategoryName(''); }}
                    title="พิมพ์ชื่อหมวดใหม่ทันที"
                  >
                    <Plus size={14} className="mr-1" /> หมวดใหม่
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input 
                    autoFocus 
                    placeholder="พิมพ์ชื่อหมวดใหม่..." 
                    value={customCategoryName} 
                    onChange={e => {
                      setCustomCategoryName(e.target.value);
                      setFormData({ ...formData, category: e.target.value });
                    }} 
                    className="flex-1"
                  />
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="sm" 
                    className="text-xs shrink-0" 
                    onClick={() => {
                      setIsCustomCategory(false);
                      setFormData({ ...formData, category: categoryNames[0] || '' });
                    }}
                  >
                    เลือกหมวดเดิม
                  </Button>
                </div>
              )}
            </Field>

            <Field label="หน่วยนับ">
              <input className="select-control" list="common-units" value={formData.unit} onChange={event => setFormData({ ...formData, unit: event.target.value.toUpperCase() })} placeholder="เลือกหรือพิมพ์หน่วย" />
              <datalist id="common-units">{commonUnits.map(unit => <option key={unit} value={unit} />)}</datalist>
            </Field>
            <Field label="ลิงก์รูปภาพ (ไม่บังคับ)" className="md:col-span-2">
              <Input value={formData.imageUrl} onChange={event => setFormData({ ...formData, imageUrl: event.target.value })} placeholder="https://example.com/image.jpg" />
            </Field>
            <Field label="สต็อกเริ่มต้น" className="xl:col-span-1">
              <Input type="number" value={formData.currentStock} onChange={event => setFormData({ ...formData, currentStock: Number(event.target.value) })} min="0" />
            </Field>
            <Field label="ราคาต่อหน่วย (ไม่บังคับ)" className="xl:col-span-1">
              <Input type="number" value={formData.price ?? ''} onChange={event => setFormData({ ...formData, price: event.target.value ? Number(event.target.value) : undefined })} min="0" step="0.01" placeholder="บาท" />
            </Field>
            <Field label="หมายเหตุ (ไม่บังคับ)" className="md:col-span-2">
              <Input value={formData.remark} onChange={event => setFormData({ ...formData, remark: event.target.value })} placeholder="เช่น รุ่น, สี, หรือข้อมูลเพิ่มเติม" />
            </Field>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditingId(null)} disabled={isSaving}>ยกเลิก</Button>
            <Button onClick={save} disabled={isSaving}>
              {isSaving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
            </Button>
          </div>
        </Card>
      )}

      {/* Filter and Sort Toolbar */}
      <div className="bg-surface rounded-2xl border border-border p-4 flex flex-col gap-3.5 shadow-sm shadow-slate-900/[0.02]">
        {/* Controls Bar: Search, Count, Sort, View Mode */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="ค้นหาชื่อสินค้า, รหัส, หมวดหมู่..."
            />
            <span className="inline-flex items-center rounded-full bg-surface-alt px-3 py-1 text-xs font-semibold text-text-secondary border border-border/60">
              {visibleItems.length} รายการ
            </span>
            {(search || activeCategory !== 'ทั้งหมด') && (
              <button
                type="button"
                onClick={() => { setSearch(''); setActiveCategory('ทั้งหมด'); }}
                className="text-xs font-semibold text-primary hover:underline px-1"
              >
                ล้างตัวกรอง
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Sorting Controls */}
            <div className="flex items-center gap-1.5 bg-surface-alt/70 h-10 px-3 rounded-xl border border-border">
              <span className="text-xs text-text-secondary whitespace-nowrap font-medium">เรียงตาม:</span>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as any)}
                className="bg-transparent text-sm font-semibold text-text-primary focus:outline-none cursor-pointer pr-1"
              >
                <option value="name">ชื่อสินค้า (ก-ฮ)</option>
                <option value="category">หมวดหมู่</option>
                <option value="stock">สต็อกคงเหลือ</option>
                <option value="id">รหัสสินค้า</option>
              </select>
              <button
                type="button"
                onClick={() => setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')}
                className="p-1 hover:bg-surface rounded-lg text-text-secondary hover:text-primary transition-colors flex items-center gap-1 text-xs"
                title={sortDirection === 'asc' ? 'สลับเป็น: มากไปน้อย / ฮ-ก' : 'สลับเป็น: น้อยไปมาก / ก-ฮ'}
              >
                <ArrowUpDown size={15} className={`transition-transform duration-200 ${sortDirection === 'desc' ? 'rotate-180 text-primary' : 'text-primary'}`} />
                <span className="text-[11px] font-medium hidden xl:inline">{sortDirection === 'asc' ? 'น้อยไปมาก' : 'มากไปน้อย'}</span>
              </button>
            </div>

            <div className="flex bg-surface-alt/70 p-1 rounded-xl border border-border h-10 items-center shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('gallery')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${viewMode === 'gallery' ? 'bg-surface shadow-sm text-text-primary' : 'text-text-secondary hover:text-text-primary'}`}
              >
                Gallery
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${viewMode === 'list' ? 'bg-surface shadow-sm text-text-primary' : 'text-text-secondary hover:text-text-primary'}`}
              >
                List
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pt-3 border-t border-border/60 pb-0.5 custom-scrollbar">
          <button
            type="button"
            onClick={() => setActiveCategory('ทั้งหมด')}
            className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all border ${activeCategory === 'ทั้งหมด' ? 'bg-primary text-white border-primary shadow-sm shadow-primary/20' : 'bg-surface border-border/80 text-text-secondary hover:border-primary/40 hover:text-primary hover:bg-primary/5'}`}
          >
            ทั้งหมด
          </button>
          {categoryNames.map(category => (
            <button
              type="button"
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all border ${activeCategory === category ? 'bg-primary text-white border-primary shadow-sm shadow-primary/20' : 'bg-surface border-border/80 text-text-secondary hover:border-primary/40 hover:text-primary hover:bg-primary/5'}`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className={viewMode === 'gallery' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" : "flex flex-col gap-3"}>
        {visibleItems.map(item => (
          viewMode === 'gallery' ? (
          <Card key={item.id} className="flex flex-col h-full overflow-hidden transition-all hover:shadow-md hover:-translate-y-1">
            <div className="relative pt-[70%] bg-surface-alt border-b border-border/50">
              <div className="absolute inset-0 flex items-center justify-center p-4">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.name} className="h-full w-full object-contain mix-blend-multiply" />
                ) : (
                  <PackagePlus size={48} className="text-text-secondary/20" />
                )}
              </div>
              <div className="absolute top-3 left-3">
                <span className="bg-surface/90 backdrop-blur-sm text-xs font-semibold px-2 py-1 rounded-md text-text-secondary shadow-sm">
                  {item.category}
                </span>
              </div>
            </div>
            
            <div className="p-5 flex flex-col flex-1">
              <h3 className="font-bold text-text-primary text-lg leading-tight line-clamp-2" title={item.name}>{item.name}</h3>
              {item.remark && (
                <p className="text-xs text-text-secondary mt-2 line-clamp-1 bg-surface-alt/80 px-2 py-1 rounded-md inline-block border border-border/50 self-start">{item.remark}</p>
              )}
              
              <div className="mt-auto pt-3">
                <p className="text-xs text-text-secondary font-mono">ID : {item.id}</p>
                {item.price !== undefined && (
                  <p className="text-sm font-semibold text-primary mt-1">฿{Number(item.price).toLocaleString()}</p>
                )}
              </div>
              
              <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-xs text-text-secondary">คงเหลือ</span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className={`text-lg font-bold ${Number(item.currentStock) > 0 ? 'text-success' : 'text-error'}`}>
                      {item.currentStock || 0}
                    </span>
                    <span className="text-xs font-medium text-text-secondary">{item.unit}</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-1.5">
                  <Button size="sm" variant="outline" className="h-8 w-8 p-0 shrink-0" onClick={() => startEdit(item)} title="แก้ไข">
                    <Edit3 size={14} />
                  </Button>
                  <Button size="sm" variant="ghost" className="h-8 w-8 p-0 shrink-0 text-error hover:bg-error/10 hover:text-error" onClick={() => setItemToDelete(item)} title="ลบ">
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            </div>
          </Card>
          ) : (
            <Card key={item.id} className="flex flex-col sm:flex-row items-center gap-4 p-4 transition-all hover:shadow-md border border-border/50">
              <div className="h-16 w-16 shrink-0 rounded-lg overflow-hidden bg-surface-alt border border-border/50 flex items-center justify-center">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                ) : (
                  <PackagePlus size={24} className="text-text-secondary/30" />
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h3 className="font-bold text-text-primary text-lg truncate">{item.name}</h3>
                  <span className="bg-surface-alt text-xs font-semibold px-2 py-0.5 rounded text-text-secondary border border-border/50">
                    {item.category}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm text-text-secondary">
                  <span className="font-mono">ID : {item.id}</span>
                  {item.price !== undefined && (
                    <span className="font-semibold text-primary">฿{Number(item.price).toLocaleString()}</span>
                  )}
                  {item.remark && (
                    <span className="truncate max-w-[200px] border-l border-border pl-3">{item.remark}</span>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-6 sm:pl-4 sm:border-l border-border w-full sm:w-auto mt-3 sm:mt-0 pt-3 sm:pt-0 border-t sm:border-t-0">
                <div className="flex flex-col flex-1 sm:flex-none">
                  <span className="text-xs text-text-secondary">คงเหลือ</span>
                  <div className="flex items-baseline gap-1">
                    <span className={`text-lg font-bold ${Number(item.currentStock) > 0 ? 'text-success' : 'text-error'}`}>
                      {item.currentStock || 0}
                    </span>
                    <span className="text-xs font-medium text-text-secondary">{item.unit}</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" className="h-9 w-9 p-0 shrink-0" onClick={() => startEdit(item)} title="แก้ไข">
                    <Edit3 size={16} />
                  </Button>
                  <Button size="sm" variant="ghost" className="h-9 w-9 p-0 shrink-0 text-error hover:bg-error/10 hover:text-error" onClick={() => setItemToDelete(item)} title="ลบ">
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            </Card>
          )
        ))}
        {visibleItems.length === 0 && (
          <div className="col-span-full py-16 text-center border-2 border-dashed border-border rounded-2xl bg-surface-alt/30">
            <PackagePlus size={48} className="mx-auto mb-4 text-text-secondary/30" />
            <p className="text-lg font-bold text-text-primary">ไม่พบรายการอุปกรณ์</p>
            <p className="text-sm text-text-secondary mt-1">ลองเปลี่ยนคำค้นหา หรือหมวดหมู่ที่เลือก</p>
          </div>
        )}
      </div>

      {itemToDelete && (
        <ConfirmDialog
          isOpen={!!itemToDelete}
          title="ยืนยันการลบอุปกรณ์"
          description={`คุณแน่ใจหรือไม่ว่าต้องการลบ "${itemToDelete.name}"? การกระทำนี้ไม่สามารถย้อนกลับได้`}
          confirmText="ลบอุปกรณ์"
          cancelText="ยกเลิก"
          onConfirm={confirmDeleteItem}
          onCancel={() => setItemToDelete(null)}
          isDestructive
        />
      )}
      
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <Card className="w-full max-w-md p-6 shadow-xl animate-in zoom-in-95 duration-200">
            <h2 className="text-xl font-bold mb-4">จัดการหมวดหมู่</h2>
            
            <div className="flex gap-2 mb-6">
              <Input 
                value={newCategoryName} 
                onChange={e => setNewCategoryName(e.target.value)} 
                placeholder="ชื่อหมวดหมู่ใหม่..." 
                className="flex-1"
                onKeyDown={e => e.key === 'Enter' && handleAddCategory()}
              />
              <Button onClick={handleAddCategory}>เพิ่ม</Button>
            </div>
            
            <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-2">
              {dynamicCategories.length === 0 ? (
                <p className="text-center text-text-secondary py-4 text-sm">ยังไม่มีหมวดหมู่</p>
              ) : (
                dynamicCategories.map(cat => (
                  <div key={cat.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-surface-alt">
                    <span className="font-medium text-sm">{cat.name}</span>
                    <button 
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="p-1.5 text-text-secondary hover:text-error hover:bg-error/10 rounded-md transition-colors"
                      title="ลบหมวดหมู่"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              )}
            </div>
            
            <div className="mt-6 flex justify-end">
              <Button variant="secondary" onClick={() => setIsCategoryModalOpen(false)}>ปิดหน้าต่าง</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

const Field = ({ label, className = '', children }: { label: string; className?: string; children: React.ReactNode }) => <label className={`block ${className}`}><span className="mb-2 block text-sm font-semibold text-text-primary">{label}</span>{children}</label>;

export default AdminItems;

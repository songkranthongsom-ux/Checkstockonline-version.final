import React, { useState, useEffect } from 'react';
import { useData } from '../store/DataContext';
import { Save, Settings } from 'lucide-react';
import { motion } from 'motion/react';

export const AdminSettings: React.FC = () => {
  const { settings, updateSetting } = useData();
  const [notificationEmail, setNotificationEmail] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (settings) {
      const emailSetting = settings.find(s => s.key === 'NOTIFICATION_EMAIL');
      if (emailSetting && emailSetting.value) {
        setNotificationEmail(emailSetting.value);
      }
    }
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveMessage({ type: '', text: '' });

    try {
      await updateSetting('NOTIFICATION_EMAIL', notificationEmail);
      setSaveMessage({ type: 'success', text: 'บันทึกการตั้งค่าสำเร็จ' });
      setTimeout(() => setSaveMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      setSaveMessage({ type: 'error', text: 'เกิดข้อผิดพลาดในการบันทึกการตั้งค่า' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-1 text-sm font-semibold text-primary">System settings</p>
        <h1 className="text-3xl font-bold text-text-primary flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-primary" />
          ตั้งค่าระบบ
        </h1>
        <p className="text-text-secondary mt-2">จัดการการตั้งค่าต่างๆ ของระบบ Checkstockonline</p>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-surface rounded-2xl shadow-sm border border-border overflow-hidden max-w-2xl"
      >
        <div className="p-6 border-b border-border bg-surface-alt/50">
          <h2 className="text-lg font-bold text-text-primary">การแจ้งเตือนทางอีเมล</h2>
          <p className="text-sm text-text-secondary mt-1">ตั้งค่าอีเมลที่ต้องการรับแจ้งเตือนเมื่อมีการขอเบิกอุปกรณ์ใหม่</p>
        </div>

        <form onSubmit={handleSave} className="p-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="notificationEmail" className="block text-sm font-semibold text-text-primary mb-2">
                อีเมลผู้รับการแจ้งเตือน (Notification Email)
              </label>
              <input
                type="text"
                id="notificationEmail"
                value={notificationEmail}
                onChange={(e) => setNotificationEmail(e.target.value)}
                placeholder="เช่น admin@example.com, manager@example.com"
                className="flex h-11 w-full rounded-xl border border-border bg-surface-alt/60 px-4 py-2 text-sm text-text-primary transition-all placeholder:text-text-secondary/65 hover:border-primary/40 hover:bg-surface focus:border-primary/60 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
              />
              <p className="text-xs text-text-secondary mt-2 leading-5">
                • สามารถใส่ได้หลายอีเมล โดยคั่นด้วยเครื่องหมายจุลภาค (,) <br/>
                • หากปล่อยว่างไว้ ระบบจะใช้ค่าเริ่มต้นจากเซิร์ฟเวอร์ (Vercel)
              </p>
            </div>
          </div>

          {saveMessage.text && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className={`mt-4 p-3 rounded-xl text-sm font-medium ${
                saveMessage.type === 'success' ? 'bg-success/10 text-success border border-success/20' : 'bg-error/10 text-error border border-error/20'
              }`}
            >
              {saveMessage.text}
            </motion.div>
          )}

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary-hover disabled:opacity-50 transition-colors shadow-sm shadow-primary/20"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

'use client';

import { Button } from '@/components/ui/button';
import { objektivkaHref } from '@/lib/kadrlar/objektivka-url';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { KadrlarDepartmentUser } from '@/lib/kadrlar/department-users';
import { generateStaffPassword } from '@/lib/staff-portal/generate-password';
import { Eye, EyeOff, ExternalLink, KeyRound, Loader2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: KadrlarDepartmentUser | null;
  onSaved: () => void;
};

export default function KadrlarEmployeeProfileDialog({
  open,
  onOpenChange,
  employee,
  onSaved,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [activityDirection, setActivityDirection] = useState('');
  const [address, setAddress] = useState('');
  const [objektivkaPath, setObjektivkaPath] = useState('');
  const [objektivkaFileName, setObjektivkaFileName] = useState('');
  const [login, setLogin] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!open || !employee) return;
    setFirstName(employee.firstName);
    setLastName(employee.lastName);
    setBirthDate(employee.birthDate || '');
    setActivityDirection(employee.activityDirection);
    setAddress(employee.address);
    setObjektivkaPath(employee.objektivkaPath);
    setObjektivkaFileName(employee.objektivkaFileName);
    setLogin(employee.login);
    setNewPassword('');
    setShowPassword(false);
  }, [open, employee]);

  async function handleSave() {
    if (!employee) return;
    if (!firstName.trim() || !lastName.trim()) {
      toast.error('Ism va familiya kiritilishi shart');
      return;
    }
    const nextLogin = login.trim().toLowerCase();
    const password = newPassword.trim();
    const currentLogin = employee.login.trim().toLowerCase();
    const credentialsChanged = nextLogin !== currentLogin || password.length > 0;
    if (!nextLogin) {
      toast.error('Login kiritilishi shart');
      return;
    }
    if (password && password.length < 8) {
      toast.error('Yangi parol kamida 8 belgidan iborat bo‘lsin');
      return;
    }

    setSaving(true);
    try {
      // 1) Login / parol — tekshiruvlar ko‘p, shuning uchun avval shu
      if (credentialsChanged) {
        const res = await fetch('/api/kadrlar/employee-credentials', {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            employeeId: employee.id,
            staffKind: employee.staffKind,
            roleKey: employee.roleKey,
            currentLogin,
            login: nextLogin,
            password: password || undefined,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          login?: string;
        };
        if (!res.ok) {
          toast.error(data.error || 'Login/parolni saqlashda xatolik');
          return;
        }
        if (typeof data.login === 'string') setLogin(data.login);
        setNewPassword('');
      }

      // 2) Shaxsiy ma’lumotlar
      const res = await fetch('/api/kadrlar/employee-profiles', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: employee.id,
          staffKind: employee.staffKind,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          birthDate: birthDate.trim(),
          activityDirection: activityDirection.trim(),
          address: address.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string; profile?: { birthDate?: string } };
      if (!res.ok) {
        if (credentialsChanged) onSaved();
        toast.error(data.error || 'Saqlashda xatolik');
        return;
      }
      if (data.profile?.birthDate) {
        setBirthDate(data.profile.birthDate);
      }
      toast.success(
        credentialsChanged ?
          password ?
            'Ma’lumotlar, login va parol saqlandi'
          : 'Ma’lumotlar va login saqlandi'
        : 'Ma’lumotlar saqlandi',
      );
      onSaved();
      onOpenChange(false);
    } catch {
      toast.error('Tarmoq xatoligi');
    } finally {
      setSaving(false);
    }
  }

  async function handleUpload(file: File) {
    if (!employee) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.set('file', file);
      formData.set('employeeId', employee.id);
      formData.set('staffKind', employee.staffKind);

      const res = await fetch('/api/kadrlar/objektivka', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      const data = (await res.json()) as {
        error?: string;
        objektivkaPath?: string;
        objektivkaFileName?: string;
      };
      if (!res.ok) {
        toast.error(data.error || 'Yuklashda xatolik');
        return;
      }
      setObjektivkaPath(data.objektivkaPath || '');
      setObjektivkaFileName(data.objektivkaFileName || file.name);
      toast.success('Obyektivka yuklandi');
      onSaved();
    } catch {
      toast.error('Tarmoq xatoligi');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Xodim ma’lumotlari</DialogTitle>
        </DialogHeader>

        {employee ?
          <div className="space-y-4 py-1">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="kadrlar-first-name">Ism</Label>
                <Input
                  id="kadrlar-first-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ism"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="kadrlar-last-name">Familiya</Label>
                <Input
                  id="kadrlar-last-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Familiya"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="kadrlar-birth-date">Tug‘ilgan sana</Label>
              <Input
                id="kadrlar-birth-date"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="kadrlar-address">Manzil</Label>
              <Textarea
                id="kadrlar-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Yashash manzili"
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="kadrlar-activity">Ish faoliyati yo‘nalishi</Label>
              <Textarea
                id="kadrlar-activity"
                value={activityDirection}
                onChange={(e) => setActivityDirection(e.target.value)}
                placeholder="Lavozim, mutaxassislik yoki faoliyat yo‘nalishi"
                rows={3}
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center gap-2">
                <KeyRound className="size-4 text-violet-600" />
                <p className="text-sm font-medium text-slate-800">Kirish ma’lumotlari</p>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Xodim tizimga shu login va parol bilan kiradi. Parolni
                o‘zgartirmasangiz maydonni bo‘sh qoldiring.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="kadrlar-login">Login</Label>
                  <Input
                    id="kadrlar-login"
                    className="font-mono"
                    autoComplete="off"
                    name="kadrlar-staff-login"
                    value={login}
                    onChange={(e) => setLogin(e.target.value)}
                    placeholder="login"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kadrlar-new-password">Yangi parol</Label>
                  <div className="flex gap-2">
                    <Input
                      id="kadrlar-new-password"
                      type={showPassword ? 'text' : 'password'}
                      className="font-mono"
                      autoComplete="new-password"
                      name="kadrlar-staff-new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="O‘zgartirmasangiz bo‘sh qoldiring"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="shrink-0"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}>
                      {showPassword ?
                        <EyeOff className="size-4" />
                      : <Eye className="size-4" />}
                    </Button>
                  </div>
                  <button
                    type="button"
                    className="text-xs font-medium text-violet-700 hover:underline"
                    onClick={() => {
                      setNewPassword(generateStaffPassword());
                      setShowPassword(true);
                    }}>
                    Tasodifiy parol yaratish
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-sm font-medium text-slate-800">Obyektivka</p>
              {objektivkaPath ?
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-600">
                    {objektivkaFileName || 'Yuklangan fayl'}
                  </span>
                  <Button asChild size="sm" variant="outline">
                    <a href={objektivkaHref(objektivkaPath)} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="mr-1.5 size-3.5" />
                      Ochish
                    </a>
                  </Button>
                </div>
              : <p className="mt-1 text-xs text-slate-500">
                  Hali obyektivka yuklanmagan
                </p>
              }

              <input
                ref={fileRef}
                type="file"
                accept=".pdf,image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUpload(file);
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="mt-3"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}>
                {uploading ?
                  <>
                    <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                    Yuklanmoqda…
                  </>
                : <>
                    <Upload className="mr-1.5 size-3.5" />
                    Obyektivka yuklash
                  </>
                }
              </Button>
            </div>
          </div>
        : null}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving || uploading}>
            Bekor qilish
          </Button>
          <Button type="button" onClick={() => void handleSave()} disabled={saving || uploading}>
            {saving ?
              <>
                <Loader2 className="mr-1.5 size-4 animate-spin" />
                Saqlanmoqda…
              </>
            : 'Saqlash'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

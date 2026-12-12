// =========================
// MENU ADMIN (Kode menu: Kode Aplikasi MYWUDINV + Running Number), sesuai BRD
// =========================
import { Camera, Gift, Heart, LayoutDashboard, MessageCircle, Palette, Printer, Send, Settings, Users } from 'lucide-react'

export const aMENU = [
  { sCode: 'MYWUDINV001', sPath: '/admin/overview', sLabel: 'Ringkasan', vIcon: LayoutDashboard },
  { sCode: 'MYWUDINV002', sPath: '/admin/guests', sLabel: 'Tamu & Kontak', vIcon: Users },
  { sCode: 'MYWUDINV003', sPath: '/admin/sending', sLabel: 'Kirim WhatsApp', vIcon: Send },
  { sCode: 'MYWUDINV009', sPath: '/admin/print', sLabel: 'Undangan Cetak', vIcon: Printer },
  { sCode: 'MYWUDINV004', sPath: '/admin/content', sLabel: 'Konten & Media', vIcon: Palette },
  { sCode: 'MYWUDINV005', sPath: '/admin/stories', sLabel: 'Kisah & Galeri', vIcon: Heart },
  { sCode: 'MYWUDINV006', sPath: '/admin/gifts', sLabel: 'Wedding Gift', vIcon: Gift },
  { sCode: 'MYWUDINV007', sPath: '/admin/wishes', sLabel: 'Ucapan', vIcon: MessageCircle },
  { sCode: 'MYWUDINV010', sPath: '/admin/album', sLabel: 'Album Tamu', vIcon: Camera },
  { sCode: 'MYWUDINV008', sPath: '/admin/settings', sLabel: 'Sistem', vIcon: Settings },
]

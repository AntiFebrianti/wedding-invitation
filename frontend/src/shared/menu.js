// =========================
// MENU ADMIN (Kode menu: Kode Aplikasi MYWUDINV + Running Number), sesuai BRD
// sGroup: judul kelompok di navigasi samping (urutan menu = urutan tampil)
// =========================
import { Camera, Gift, HandCoins, Heart, LayoutDashboard, MessageCircle, Palette, Printer, Send, Settings, Users } from 'lucide-react'

export const aMENU = [
  { sCode: 'MYWUDINV001', sPath: '/admin/overview', sLabel: 'Ringkasan', vIcon: LayoutDashboard, sGroup: 'Utama' },
  { sCode: 'MYWUDINV002', sPath: '/admin/guests', sLabel: 'Tamu & Kontak', sGroup: 'Tamu', vIcon: Users },
  { sCode: 'MYWUDINV003', sPath: '/admin/sending', sLabel: 'Kirim WhatsApp', sGroup: 'Tamu', vIcon: Send },
  { sCode: 'MYWUDINV009', sPath: '/admin/print', sLabel: 'Undangan Cetak', sGroup: 'Tamu', vIcon: Printer },
  { sCode: 'MYWUDINV004', sPath: '/admin/content', sLabel: 'Konten & Media', sGroup: 'Konten', vIcon: Palette },
  { sCode: 'MYWUDINV005', sPath: '/admin/stories', sLabel: 'Kisah & Galeri', sGroup: 'Konten', vIcon: Heart },
  { sCode: 'MYWUDINV006', sPath: '/admin/gifts', sLabel: 'Wedding Gift', sGroup: 'Konten', vIcon: Gift },
  { sCode: 'MYWUDINV007', sPath: '/admin/wishes', sLabel: 'Ucapan', sGroup: 'Interaksi Tamu', vIcon: MessageCircle },
  { sCode: 'MYWUDINV010', sPath: '/admin/album', sLabel: 'Album Tamu', sGroup: 'Interaksi Tamu', vIcon: Camera },
  { sCode: 'MYWUDINV011', sPath: '/admin/giftlog', sLabel: 'Kado & Amplop', sGroup: 'Interaksi Tamu', vIcon: HandCoins },
  { sCode: 'MYWUDINV008', sPath: '/admin/settings', sLabel: 'Sistem', sGroup: 'Lainnya', vIcon: Settings },
]

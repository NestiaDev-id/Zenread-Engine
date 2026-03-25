import { APP_NAME } from '../lib/config'

export function Footer({ isDark }: { isDark: boolean }) {
  return (
    <footer className={`py-12 px-4 md:px-12 border-t ${isDark ? 'border-white/10 text-gray-400' : 'border-black/10 text-gray-600'}`}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
        <div className="flex flex-col gap-3">
          <h5 className="font-bold text-sm uppercase tracking-widest text-red-600">Company</h5>
          <a href="#" className="text-sm hover:underline">About Us</a>
          <a href="#" className="text-sm hover:underline">Careers</a>
          <a href="#" className="text-sm hover:underline">Press</a>
        </div>
        <div className="flex flex-col gap-3">
          <h5 className="font-bold text-sm uppercase tracking-widest text-red-600">Support</h5>
          <a href="#" className="text-sm hover:underline">Help Center</a>
          <a href="#" className="text-sm hover:underline">Contact Us</a>
          <a href="#" className="text-sm hover:underline">Privacy Policy</a>
        </div>
        <div className="flex flex-col gap-3">
          <h5 className="font-bold text-sm uppercase tracking-widest text-red-600">Social</h5>
          <a href="#" className="text-sm hover:underline">Twitter</a>
          <a href="#" className="text-sm hover:underline">Instagram</a>
          <a href="#" className="text-sm hover:underline">Discord</a>
        </div>
        <div className="flex flex-col gap-3">
          <h1 className="text-xl font-black tracking-tighter text-red-600">{APP_NAME}</h1>
          <p className="text-xs">© 2026 {APP_NAME}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

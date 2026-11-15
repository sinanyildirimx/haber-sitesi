export default function Alt() {
  return (
    <footer className="border-t border-white/[0.08]">
      <div className="mx-auto max-w-2xl px-4 py-8">
        <p className="text-center text-xs leading-relaxed text-zinc-600">
          Polomp, otomatik içerik derleme sistemiyle çalışmaktadır. Yayınlanan özetler bilgilendirme amaçlıdır; tüm
          telif hakları bağlantı verilen orijinal haber kaynaklarına aittir.
        </p>
        <p className="mt-3 text-center text-xs text-zinc-600">© {new Date().getFullYear()} Polomp</p>
      </div>
    </footer>
  );
}

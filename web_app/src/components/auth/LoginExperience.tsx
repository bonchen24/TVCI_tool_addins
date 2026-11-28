import Image from 'next/image';
import { CheckCircle2, FileCheck2, ShieldCheck, Sparkles } from 'lucide-react';
import { LoginForm } from '@/components/auth/LoginForm';

function LoginLogos() {
  return (
    <div
      className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs"
      role="group"
      aria-label="Logo IEMM và TVCI"
    >
      <div className="flex h-12 min-w-0 flex-1 basis-0 items-center justify-center px-2">
        <Image
          src="/brand/iemm.jpg"
          alt="IEMM"
          width={400}
          height={389}
          unoptimized
          className="max-h-10 w-full object-contain"
        />
      </div>
      <div className="h-7 w-px shrink-0 bg-slate-200" aria-hidden="true" />
      <div className="flex h-12 min-w-0 flex-1 basis-0 items-center justify-center px-2">
        <Image
          src="/brand/tvci.png"
          alt="TVCI"
          width={247}
          height={144}
          unoptimized
          className="max-h-10 w-full object-contain"
        />
      </div>
    </div>
  );
}

const productValues = [
  {
    label: 'Biểu mẫu chuẩn hành chính',
    description: 'Kho biểu mẫu TVCI, IEMM, TKV và văn bản Đảng chuẩn khổ A4.',
    Icon: FileCheck2,
  },
  {
    label: 'Trợ lý AI có kiểm soát',
    description: 'Hỗ trợ soạn thảo, rà soát và so sánh thay đổi trước khi áp dụng.',
    Icon: Sparkles,
  },
  {
    label: 'Dữ liệu do bạn chủ động lưu',
    description: 'Dùng ngay không cần đăng nhập hoặc đồng bộ bộ nhớ theo tài khoản.',
    Icon: ShieldCheck,
  },
];

export function LoginExperience() {
  return (
    <main className="grid min-h-screen w-full grid-cols-1 overflow-x-hidden bg-slate-50 text-slate-900 lg:grid-cols-[46fr_54fr]">
      {/* Left Institutional Info Panel (Desktop) */}
      <aside
        aria-label="Thông tin sản phẩm TVCI"
        className="hidden min-h-screen flex-col justify-between border-r border-slate-200 bg-white px-10 py-10 lg:flex lg:py-8 xl:px-14"
      >
        <div className="max-w-xs">
          <LoginLogos />
        </div>

        <div className="my-auto max-w-md py-8">
          <h2 className="text-3xl font-bold tracking-tight text-primary-700 xl:text-4xl">
            TVCI DocMaster
          </h2>
          <p className="mt-2.5 text-base leading-relaxed text-slate-600">
            Soạn thảo, chuẩn hóa và xuất văn bản hành chính chuẩn Nghị định 30/2020/NĐ-CP.
          </p>

          <ul className="mt-8 space-y-4">
            {productValues.map(({ label, description, Icon }) => (
              <li key={label} className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary-100 bg-primary-50 text-primary-700">
                  <Icon aria-hidden="true" size={18} strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="text-sm font-semibold text-slate-900">{label}</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-slate-600">{description}</div>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <CheckCircle2 size={16} className="shrink-0 text-emerald-600" aria-hidden="true" />
              <span className="text-xs font-medium text-slate-700">
                Hỗ trợ rà soát thể thức văn bản theo Nghị định 30/2020/NĐ-CP
              </span>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
              HỖ TRỢ RÀ SOÁT
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Bản quyền © 2026 Viện IEMM &amp; TVCI.</span>
          <span>Bảo lưu mọi quyền.</span>
        </div>
      </aside>

      {/* Right Login Card Section */}
      <section
        aria-labelledby="login-heading"
        className="flex min-h-screen w-full min-w-0 items-center justify-center px-4 py-8 sm:px-8 sm:py-12 lg:px-12"
      >
        <div className="w-full max-w-[26rem]">
          {/* Mobile Brand Header */}
          <section
            aria-label="Thương hiệu TVCI trên thiết bị di động"
            className="mb-6 flex flex-col items-center text-center lg:hidden"
          >
            <div className="w-full max-w-xs">
              <LoginLogos />
            </div>
            <h2 className="mt-4 text-xl font-bold tracking-tight text-primary-700">
              TVCI DocMaster
            </h2>
          </section>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6">
              <h1 id="login-heading" className="text-2xl font-bold tracking-tight text-slate-900">
                Đăng nhập
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Đăng nhập để đồng bộ văn bản, mẫu riêng và tri thức cá nhân.
              </p>
            </div>

            <LoginForm />
          </div>

          <p className="mt-5 text-center text-xs text-slate-500">
            Hỗ trợ quản lý văn bản nghiệp vụ tại Viện IEMM &amp; TVCI
          </p>
        </div>
      </section>
    </main>
  );
}

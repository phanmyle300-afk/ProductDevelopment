"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  ShieldCheck,
  Kanban,
  ArrowRight,
  LogIn,
  UserPlus,
  CheckCircle2,
  Menu,
  X,
  Briefcase,
  FileSearch,
  MailCheck,
  Users,
  Lock,
  LogOut,
} from "lucide-react";
import { getUserSession, clearUserSession, UserSession, getRoleRedirectPath } from "@/lib/auth-storage";
import { createClient } from "@/utils/supabase/client";

const LIVE_STAGES = [
  {
    badge: "Bước 1 • Tiếp nhận CV",
    status: "Đọc PDF/DOCX & Lọc văn bản an toàn",
    score: "92%",
    note: "Đang đối chiếu kỹ năng từ CV với mô tả công việc...",
  },
  {
    badge: "Bước 2 • Chấm điểm có dẫn chứng",
    status: "Khớp React, TypeScript & Hệ thống ATS",
    score: "92%",
    note: "Trích dẫn CV: “Xây dựng kiến trúc Frontend cho 50.000+ người dùng”",
  },
  {
    badge: "Bước 3 • Con người duyệt & Mời PV",
    status: "Sẵn sàng chuyển vòng Phỏng vấn",
    score: "92%",
    note: "Bản nháp thư mời được lưu an toàn tại Hòm thư nháp",
  },
];

export default function LandingPage() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeStageIdx, setActiveStageIdx] = useState(0);

  useEffect(() => {
    let active = true;
    const verifyRealSession = async () => {
      try {
        const supabase = createClient();
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();
        if (!active) return;
        if (error || !user) {
          clearUserSession();
          setSession(null);
          return;
        }
        const cached = getUserSession();
        if (cached && cached.email === user.email) {
          setSession(cached);
        } else {
          setSession({
            id: user.id,
            email: user.email || "",
            fullName: user.user_metadata?.full_name || user.email?.split("@")[0] || "Người dùng",
            role: user.user_metadata?.role === "recruiter" ? "recruiter" : "candidate",
          });
        }
      } catch {
        if (active) setSession(null);
      }
    };

    verifyRealSession();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {}
    clearUserSession();
    setSession(null);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % LIVE_STAGES.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const currentStage = LIVE_STAGES[activeStageIdx];

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#1A1A1A] flex flex-col font-sans overflow-x-hidden relative">
      {/* Ambient Animated Background Orbs & Subtle Grid */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "radial-gradient(#D8D8D0 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="animate-pulse-glow absolute -top-28 -right-24 w-96 h-96 rounded-full bg-[#99F6E4]/35 blur-3xl" />
        <div
          className="animate-pulse-glow absolute top-1/3 -left-28 w-80 h-80 rounded-full bg-[#A7F3D0]/30 blur-3xl"
          style={{ animationDelay: "2.5s" }}
        />
      </div>

      {/* 1. Header Navigation */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#E5E5E0] animate-fade-in-down">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Left: TalentScout Brand */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-[#0F766E] group-hover:bg-[#115E59] flex items-center justify-center text-white font-bold text-sm shadow-xs transition-transform duration-200 group-hover:scale-105">
              TS
            </div>
            <div>
              <span className="font-bold text-base text-[#1A1A1A] tracking-tight block leading-none">
                TalentScout
              </span>
              <span className="text-[10px] font-semibold text-[#0F766E]">
                Hệ thống Tuyển dụng AI Thông minh
              </span>
            </div>
          </Link>

          {/* Center Nav Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-[#6B6B66]">
            <a href="#gioi-thieu" className="hover:text-[#0F766E] transition-colors">
              Tính năng nổi bật
            </a>
            <a href="#quy-trinh" className="hover:text-[#0F766E] transition-colors">
              Quy trình hoạt động
            </a>
            <Link href="/careers/jobs" className="hover:text-[#0F766E] transition-colors">
              Việc làm đang mở
            </Link>
          </nav>

          {/* Right: Auth Actions (Desktop) */}
          <div className="hidden sm:flex items-center gap-2.5">
            {session ? (
              <>
                <Link
                  href={getRoleRedirectPath(session.role)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#115E59] transition-all shadow-xs hover:shadow-sm"
                >
                  <span>Vào hệ thống ({session.fullName})</span>
                  <ArrowRight size={13} />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#6B6B66] hover:text-[#B91C1C] hover:bg-[#FEF2F2] border border-[#E5E5E0] rounded-xl transition-all"
                  title="Đăng xuất để chuyển tài khoản"
                >
                  <LogOut size={13} />
                  <span>Đăng xuất</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#1A1A1A] hover:text-[#0F766E] hover:bg-[#F7F7F5] border border-[#E5E5E0] rounded-xl transition-all"
                >
                  <LogIn size={13} />
                  <span>Đăng nhập</span>
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-xl shadow-xs hover:shadow-sm transition-all"
                >
                  <UserPlus size={13} />
                  <span>Đăng ký</span>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="sm:hidden flex items-center gap-2">
            <Link
              href={session ? getRoleRedirectPath(session.role) : "/login"}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-lg shadow-xs"
            >
              {session ? "Vào hệ thống" : "Đăng nhập"}
            </Link>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 text-[#6B6B66] hover:text-[#1A1A1A] rounded-md"
              aria-label="Mở menu điều hướng"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-[#E5E5E0] bg-white px-4 py-3 space-y-2 animate-fade-in">
            <Link
              href="/careers/jobs"
              className="block px-3 py-2 text-xs font-medium text-[#1A1A1A] hover:bg-[#FAFAF8] rounded-md"
            >
              Việc làm đang mở
            </Link>
            {!session ? (
              <div className="pt-2 border-t border-[#E5E5E0] flex flex-col gap-2">
                <Link
                  href="/login"
                  className="text-center py-2 text-xs font-semibold border border-[#E5E5E0] rounded-lg text-[#1A1A1A]"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  className="text-center py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg"
                >
                  Đăng ký tài khoản
                </Link>
              </div>
            ) : (
              <div className="pt-2 border-t border-[#E5E5E0] flex flex-col gap-2">
                <Link
                  href={getRoleRedirectPath(session.role)}
                  className="block text-center py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg"
                >
                  Vào hệ thống ({session.fullName})
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="text-center py-2 text-xs font-semibold border border-[#FECACA] text-[#B91C1C] bg-[#FEF2F2] rounded-lg"
                >
                  Đăng xuất
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* 2. Hero Section: Split Intro + Animated Live System Showcase */}
      <main className="relative z-10 flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Welcome Intro + 2 Primary Auth Buttons */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0F766E] text-xs font-semibold animate-fade-in-up">
                <span className="w-2 h-2 rounded-full bg-[#0F766E] animate-ping opacity-75" />
                <span>Chào mừng đến với TalentScout AI ATS</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#1A1A1A] tracking-tight leading-[1.18] animate-fade-in-up delay-100">
                Tuyển dụng thông minh,{" "}
                <span className="text-[#0F766E] relative inline-block">
                  minh bạch & công bằng
                </span>{" "}
                trong từng hồ sơ
              </h1>

              <p className="text-sm sm:text-base text-[#6B6B66] max-w-xl mx-auto lg:mx-0 leading-relaxed animate-fade-in-up delay-200">
                Nền tảng quản trị tuyển dụng thế hệ mới kết nối trực tiếp{" "}
                <strong className="text-[#1A1A1A]">Công ty</strong> và{" "}
                <strong className="text-[#1A1A1A]">Ứng viên</strong> — tự động đọc CV, chấm điểm khớp kỹ năng có dẫn chứng rõ ràng và điều phối phỏng vấn trực quan.
              </p>

              {/* 2 Main Buttons: Đăng nhập & Đăng ký */}
              <div className="pt-2 space-y-2.5 animate-fade-in-up delay-300">
                {session ? (
                  <>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#FFFBEB] border border-[#FEF3C7] text-[11px] font-medium text-[#92400E]">
                      <span>
                        Trình duyệt đang giữ phiên của <strong>{session.fullName}</strong> ({session.role === "candidate" ? "Ứng viên" : "Nhà tuyển dụng"})
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                      <Link
                        href={getRoleRedirectPath(session.role)}
                        className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 inline-flex items-center justify-center gap-2"
                      >
                        <span>Tiếp tục vào hệ thống</span>
                        <ArrowRight size={16} />
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white hover:bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-sm font-bold shadow-xs transition-all duration-200 inline-flex items-center justify-center gap-2"
                      >
                        <LogOut size={16} />
                        <span>Đăng xuất để Đăng nhập / Đăng ký mới</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                    <Link
                      href="/register"
                      className="group w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] active:bg-[#134E4A] text-white text-sm font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 inline-flex items-center justify-center gap-2"
                    >
                      <UserPlus size={16} />
                      <span>Đăng ký tài khoản</span>
                      <ArrowRight
                        size={15}
                        className="transition-transform duration-200 group-hover:translate-x-1"
                      />
                    </Link>

                    <Link
                      href="/login"
                      className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-white hover:bg-[#F7F7F5] text-[#1A1A1A] border border-[#E5E5E0] hover:border-[#0F766E]/40 text-sm font-bold shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 inline-flex items-center justify-center gap-2"
                    >
                      <LogIn size={16} className="text-[#0F766E]" />
                      <span>Đăng nhập</span>
                    </Link>
                  </div>
                )}
              </div>

              {/* Quick Sub-link to explore public jobs & recruiter registration */}
              <div className="pt-1 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs text-[#6B6B66] animate-fade-in-up delay-400">
                <Link
                  href="/careers/jobs"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#0F766E] hover:underline"
                >
                  <Briefcase size={14} />
                  <span>Xem việc làm đang tuyển (không cần đăng nhập)</span>
                  <ArrowRight size={13} />
                </Link>
                {!session && (
                  <Link
                    href="/register?role=recruiter"
                    className="inline-flex items-center gap-1 font-semibold text-[#1A1A1A] hover:text-[#0F766E] hover:underline"
                  >
                    <span>Công ty muốn đăng tin? Đăng ký tại đây</span>
                    <ArrowRight size={13} />
                  </Link>
                )}
              </div>
            </div>

            {/* Right Column: Animated Live System Preview */}
            <div className="lg:col-span-6 relative animate-fade-in-up delay-200">
              {/* Floating Top Badge */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#E5E5E0] shadow-md text-xs font-semibold text-[#1A1A1A] absolute -top-4 -left-3 z-20 animate-float-1">
                <div className="w-6 h-6 rounded-lg bg-[#F0FDF4] text-[#15803D] flex items-center justify-center">
                  <Lock size={13} />
                </div>
                <div>
                  <span className="block leading-tight">Ẩn danh ứng viên: BẬT</span>
                  <span className="text-[10px] font-mono text-[#6B6B66]">
                    Candidate #TSC-8421
                  </span>
                </div>
              </div>

              {/* Main Interactive Preview Card */}
              <div className="relative rounded-2xl bg-white border border-[#E5E5E0] shadow-xl p-5 sm:p-6 overflow-hidden">
                {/* Subtle animated scanner beam */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#0F766E]/5 to-transparent animate-scan-sweep" />

                {/* Card Header */}
                <div className="flex items-center justify-between pb-4 border-b border-[#EFEFEA]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0F766E] flex items-center justify-center">
                      <Sparkles size={17} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#1A1A1A]">
                        Mô phỏng Sàng lọc AI Minh bạch
                      </p>
                      <p className="text-[11px] text-[#6B6B66]">
                        Vị trí: Senior Frontend Developer
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-xs font-bold text-[#0F766E]">
                      Đạt {currentStage.score}
                    </span>
                  </div>
                </div>

                {/* Live Skill Bars */}
                <div className="py-4 space-y-3 text-xs">
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <span className="text-[#1A1A1A]">React / TypeScript / Next.js</span>
                      <span className="text-[#0F766E]">96%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F2F2EE] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0F766E] animate-bar-grow"
                        style={{ width: "96%" }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <span className="text-[#1A1A1A]">Kinh nghiệm triển khai thực tế</span>
                      <span className="text-[#0F766E]">90%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F2F2EE] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#14B8A6] animate-bar-grow delay-200"
                        style={{ width: "90%" }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <span className="text-[#1A1A1A]">Thiết kế giao diện & Tối ưu hiệu năng</span>
                      <span className="text-[#0F766E]">88%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F2F2EE] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#2DD4BF] animate-bar-grow delay-300"
                        style={{ width: "88%" }}
                      />
                    </div>
                  </div>
                </div>

                {/* Cycling Animated Stage Banner */}
                <div
                  key={activeStageIdx}
                  className="mt-2 p-3.5 rounded-xl bg-[#FAFAF8] border border-[#E5E5E0] space-y-1.5 animate-fade-in"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#0F766E]">
                      {currentStage.badge}
                    </span>
                    <div className="flex items-center gap-1">
                      {LIVE_STAGES.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveStageIdx(idx)}
                          aria-label={`Xem bước ${idx + 1}`}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            idx === activeStageIdx
                              ? "w-5 bg-[#0F766E]"
                              : "w-1.5 bg-[#D4D4CE]"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-[#1A1A1A]">
                    {currentStage.status}
                  </p>
                  <p className="text-[11px] text-[#6B6B66] italic">
                    {currentStage.note}
                  </p>
                </div>
              </div>

              {/* Floating Bottom Badge */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#E5E5E0] shadow-md text-xs font-semibold text-[#1A1A1A] absolute -bottom-4 -right-2 z-20 animate-float-2">
                <div className="w-6 h-6 rounded-lg bg-[#FFFBEB] text-[#B45309] flex items-center justify-center">
                  <CheckCircle2 size={14} />
                </div>
                <div>
                  <span className="block leading-tight">Con người duyệt cuối</span>
                  <span className="text-[10px] text-[#6B6B66]">
                    Không tự động loại ứng viên
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Feature Highlights Section */}
        <section
          id="gioi-thieu"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-12 border-t border-[#E5E5E0]/80"
        >
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2 animate-fade-in-up">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
              Tính năng cốt lõi
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1A] tracking-tight">
              Thiết kế trực quan cho cả Công ty và Ứng viên
            </h2>
            <p className="text-xs sm:text-sm text-[#6B6B66]">
              Mọi thao tác phức tạp được đơn giản hóa thành từng bước rõ ràng, dễ hiểu ngay từ lần sử dụng đầu tiên.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 rounded-2xl bg-white border border-[#E5E5E0] shadow-xs hover:shadow-md hover:border-[#0F766E]/40 hover:-translate-y-1 transition-all duration-300 space-y-3 animate-fade-in-up delay-100">
              <div className="w-10 h-10 rounded-xl bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center">
                <FileSearch size={20} />
              </div>
              <h3 className="text-base font-bold text-[#1A1A1A]">
                Đọc CV & Chấm Điểm Có Bằng Chứng
              </h3>
              <p className="text-xs text-[#6B6B66] leading-relaxed">
                Tự động trích xuất kỹ năng từ CV (.pdf, .docx), đối chiếu với yêu cầu công việc và hiển thị nguyên văn đoạn trích chứng minh.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-[#E5E5E0] shadow-xs hover:shadow-md hover:border-[#0F766E]/40 hover:-translate-y-1 transition-all duration-300 space-y-3 animate-fade-in-up delay-200">
              <div className="w-10 h-10 rounded-xl bg-[#F0FDF4] text-[#15803D] flex items-center justify-center">
                <ShieldCheck size={20} />
              </div>
              <h3 className="text-base font-bold text-[#1A1A1A]">
                Ẩn Danh Ứng Viên Để Đánh Giá Công Bằng
              </h3>
              <p className="text-xs text-[#6B6B66] leading-relaxed">
                Bật chế độ ẩn họ tên, số điện thoại và email thành mã #TSC-XXXX giúp hội đồng chuyên môn tập trung hoàn toàn vào năng lực.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-[#E5E5E0] shadow-xs hover:shadow-md hover:border-[#0F766E]/40 hover:-translate-y-1 transition-all duration-300 space-y-3 animate-fade-in-up delay-300">
              <div className="w-10 h-10 rounded-xl bg-[#FFFBEB] text-[#B45309] flex items-center justify-center">
                <Kanban size={20} />
              </div>
              <h3 className="text-base font-bold text-[#1A1A1A]">
                Quản Lý Kanban & Thư Nháp An Toàn
              </h3>
              <p className="text-xs text-[#6B6B66] leading-relaxed">
                Kéo-thả ứng viên qua 7 vòng tuyển dụng trực quan; thư mời phỏng vấn hoặc phản hồi được soạn sẵn để bạn duyệt trước khi gửi.
              </p>
            </div>
          </div>
        </section>

        {/* 4. 4-Step Workflow Intro + Dual Role CTA */}
        <section
          id="quy-trinh"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-12 pb-20 space-y-10"
        >
          <div className="rounded-2xl bg-white border border-[#E5E5E0] p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#EFEFEA] pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                  Cách hệ thống vận hành
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#1A1A1A] mt-1">
                  Quy trình khép kín chỉ trong 4 bước đơn giản
                </h2>
              </div>
              {!session && (
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href="/login"
                    className="px-4 py-2 rounded-lg border border-[#E5E5E0] text-xs font-semibold text-[#1A1A1A] hover:bg-[#F7F7F5] transition-colors"
                  >
                    Đăng nhập ngay
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-2 rounded-lg bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#115E59] transition-colors"
                  >
                    Tạo tài khoản miễn phí
                  </Link>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-[#FAFAF8] border border-[#E5E5E0] hover:border-[#0F766E]/40 transition-colors space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-[#0F766E]">01</span>
                  <Briefcase size={16} className="text-[#0F766E]" />
                </div>
                <h3 className="text-sm font-bold text-[#1A1A1A]">Đăng tin & Tiêu chí</h3>
                <p className="text-xs text-[#6B6B66] leading-relaxed">
                  Công ty đăng tin tuyển dụng, hệ thống tự tách các kỹ năng cần có từ mô tả công việc.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#FAFAF8] border border-[#E5E5E0] hover:border-[#0F766E]/40 transition-colors space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-[#0F766E]">02</span>
                  <Users size={16} className="text-[#0F766E]" />
                </div>
                <h3 className="text-sm font-bold text-[#1A1A1A]">Ứng viên nộp CV</h3>
                <p className="text-xs text-[#6B6B66] leading-relaxed">
                  Ứng viên xem việc làm, tải CV (.pdf/.docx) nhanh chóng và theo dõi trạng thái trực tuyến.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#FAFAF8] border border-[#E5E5E0] hover:border-[#0F766E]/40 transition-colors space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-[#0F766E]">03</span>
                  <Sparkles size={16} className="text-[#0F766E]" />
                </div>
                <h3 className="text-sm font-bold text-[#1A1A1A]">Phân tích & Chấm điểm</h3>
                <p className="text-xs text-[#6B6B66] leading-relaxed">
                  Hệ thống đối chiếu kỹ năng có dẫn chứng minh bạch, hỗ trợ ẩn danh khi chuyên môn chấm bài.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#FAFAF8] border border-[#E5E5E0] hover:border-[#0F766E]/40 transition-colors space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-[#0F766E]">04</span>
                  <MailCheck size={16} className="text-[#0F766E]" />
                </div>
                <h3 className="text-sm font-bold text-[#1A1A1A]">Phỏng vấn & Gửi thư</h3>
                <p className="text-xs text-[#6B6B66] leading-relaxed">
                  Kéo thả Kanban mời phỏng vấn hoặc đề xuất Offer kèm bản nháp email duyệt trước khi gửi.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 5. Clean Footer */}
      <footer className="relative z-10 border-t border-[#E5E5E0] bg-white py-6 text-xs text-[#6B6B66]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#1A1A1A]">TalentScout AI ATS</span>
            <span>—</span>
            <span>Nền tảng tuyển dụng thông minh, minh bạch & công bằng</span>
          </div>
          <div>© {new Date().getFullYear()} TalentScout. Bảo lưu mọi quyền.</div>
        </div>
      </footer>
    </div>
  );
}
